// Abre un Chrome, Edge o Chromium aparte, con un perfil vacío, y lo maneja por el protocolo DevTools. Sin dependencias.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const espera = ms => new Promise(r => setTimeout(r, ms));

function buscarNavegador() {
  const e = process.env, rutas = [
    e.CHROME_PATH,
    ...[e.PROGRAMFILES, e["PROGRAMFILES(X86)"], e.LOCALAPPDATA].filter(Boolean).flatMap(b => [join(b, "Google/Chrome/Application/chrome.exe"), join(b, "Microsoft/Edge/Application/msedge.exe")]),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/snap/bin/chromium",
  ];
  const r = rutas.find(p => p && existsSync(p));
  if (!r) throw new Error("No encontré Chrome, Edge ni Chromium. Indica dónde está con la variable CHROME_PATH.");
  return r;
}

export async function abrirNavegador() {
  const perfil = mkdtempSync(join(tmpdir(), "landing-page-inspector-"));
  const proc = spawn(buscarNavegador(), ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${perfil}`, "--no-first-run",
    "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--hide-scrollbars", "--mute-audio", "about:blank"], { stdio: "ignore", windowsHide: true });
  const archivo = join(perfil, "DevToolsActivePort");
  let puerto, ruta;
  for (let i = 0; i < 150 && !ruta; i++) { await espera(100); if (existsSync(archivo)) [puerto, ruta] = readFileSync(archivo, "utf8").trim().split(/\r?\n/); }
  if (!ruta) { proc.kill(); throw new Error("El navegador no abrió a tiempo."); }

  const ws = new WebSocket(`ws://127.0.0.1:${puerto}${ruta}`);
  await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = () => mal(new Error("No pude conectar con el navegador.")); });
  let id = 0; const pendientes = new Map(), oyentes = new Set();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { const p = pendientes.get(m.id); pendientes.delete(m.id); if (p) { clearTimeout(p.t); m.error ? p.mal(new Error(`${p.metodo}: ${m.error.message}`)) : p.ok(m.result); } }
    else for (const f of [...oyentes]) f(m);
  };
  const enviar = (metodo, params = {}, sessionId) => new Promise((ok, mal) => {
    const n = ++id, t = setTimeout(() => { pendientes.delete(n); mal(new Error(`${metodo}: sin respuesta`)); }, 45000);
    pendientes.set(n, { ok, mal, metodo, t }); ws.send(JSON.stringify({ id: n, method: metodo, params, sessionId }));
  });

  async function pestana({ ancho, alto, movil = false, idioma, lento = false, reducir = false, antes }) {
    const { browserContextId } = await enviar("Target.createBrowserContext");
    const { targetId } = await enviar("Target.createTarget", { url: "about:blank", browserContextId });
    const { sessionId } = await enviar("Target.attachToTarget", { targetId, flatten: true });
    const cdp = (m, p) => enviar(m, p, sessionId), eventos = [];
    const oir = m => { if (m.sessionId === sessionId) eventos.push(m); };
    oyentes.add(oir);
    await Promise.all(["Page", "Runtime", "Network", "Log"].map(d => cdp(d + ".enable")));
    await cdp("Emulation.setDeviceMetricsOverride", { width: ancho, height: alto, deviceScaleFactor: movil ? 2 : 1, mobile: movil });
    if (movil) await cdp("Emulation.setTouchEmulationEnabled", { enabled: true });
    const { userAgent } = await enviar("Browser.getVersion");
    const ua = userAgent.replace("Headless", "");
    await cdp("Emulation.setUserAgentOverride", { acceptLanguage: idioma, userAgent: movil ? ua.replace(/\([^)]*\)/, "(Linux; Android 10; K)").replace(/Safari/, "Mobile Safari") : ua });
    if (reducir) await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    if (lento) { // celular de gama media con 4G lento: los mismos valores que usa Lighthouse
      await cdp("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1638400 / 8, uploadThroughput: 750000 / 8 });
      await cdp("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    if (antes) await cdp("Page.addScriptToEvaluateOnNewDocument", { source: antes });
    const evaluar = async (f, ...args) => {
      const r = await cdp("Runtime.evaluate", { expression: typeof f === "string" ? f : `(${f})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    return {
      cdp, eventos, evaluar,
      async ir(url) {
        const r = await cdp("Page.navigate", { url });
        if (r.errorText) throw new Error(`No pude abrir ${url}: ${r.errorText}`);
        for (let i = 0; i < 300 && !eventos.some(e => e.method === "Page.loadEventFired"); i++) await espera(100);
        let callado = 0, antesN = -1; // red en calma: 0.8 s sin peticiones nuevas, 6 s como máximo
        for (let i = 0; i < 30 && callado < 4; i++) { await espera(200); const n = eventos.filter(e => /^Network\.(requestWillBeSent|loadingFinished|loadingFailed)$/.test(e.method)).length; callado = n === antesN ? callado + 1 : 0; antesN = n; }
      },
      async foto(clip, calidad = 72) {
        const { data } = await cdp("Page.captureScreenshot", { format: "jpeg", quality: calidad, captureBeyondViewport: !!clip, ...(clip ? { clip } : {}) });
        return Buffer.from(data, "base64");
      },
      async cerrar() { oyentes.delete(oir); await enviar("Target.disposeBrowserContext", { browserContextId }).catch(() => {}); },
    };
  }
  return {
    pestana,
    async cerrar() {
      await Promise.race([enviar("Browser.close").catch(() => {}), espera(2000)]);
      ws.close(); for (let i = 0; i < 20 && proc.exitCode === null; i++) await espera(100);
      if (proc.exitCode === null) proc.kill();
      try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Windows lo suelta después */ }
    },
  };
}
