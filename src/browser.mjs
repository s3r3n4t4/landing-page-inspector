// Opens a separate Chrome, Edge or Chromium with an empty profile and drives it through the DevTools protocol. No dependencies.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const wait = ms => new Promise(r => setTimeout(r, ms));

function findBrowser() {
  const e = process.env, paths = [
    e.CHROME_PATH,
    ...[e.PROGRAMFILES, e["PROGRAMFILES(X86)"], e.LOCALAPPDATA].filter(Boolean).flatMap(b => [join(b, "Google/Chrome/Application/chrome.exe"), join(b, "Microsoft/Edge/Application/msedge.exe")]),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/snap/bin/chromium",
  ];
  const r = paths.find(p => p && existsSync(p));
  if (!r) throw new Error("Chrome, Edge or Chromium was not found. Set its location in the CHROME_PATH variable.");
  return r;
}

export async function openBrowser() {
  const profile = mkdtempSync(join(tmpdir(), "landing-page-inspector-"));
  const proc = spawn(findBrowser(), ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run",
    "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--hide-scrollbars", "--mute-audio", "about:blank"], { stdio: "ignore", windowsHide: true });
  const portFile = join(profile, "DevToolsActivePort");
  let port, path;
  for (let i = 0; i < 150 && !path; i++) { await wait(100); if (existsSync(portFile)) [port, path] = readFileSync(portFile, "utf8").trim().split(/\r?\n/); }
  if (!path) { proc.kill(); throw new Error("The browser did not open in time."); }

  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error("Could not connect to the browser.")); });
  let id = 0; const pending = new Map(), listeners = new Set();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { const p = pending.get(m.id); pending.delete(m.id); if (p) { clearTimeout(p.t); m.error ? p.reject(new Error(`${p.method}: ${m.error.message}`)) : p.resolve(m.result); } }
    else for (const f of [...listeners]) f(m);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const n = ++id, t = setTimeout(() => { pending.delete(n); reject(new Error(`${method}: no answer`)); }, 45000);
    pending.set(n, { resolve, reject, method, t }); ws.send(JSON.stringify({ id: n, method, params, sessionId }));
  });

  async function newTab({ width, height, mobile = false, language, slow = false, reduceMotion = false, before }) {
    const { browserContextId } = await send("Target.createBrowserContext");
    const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const cdp = (m, p) => send(m, p, sessionId), events = [], onEvent = []; // a listener that returns true keeps the event out of the list
    const listen = m => { if (m.sessionId !== sessionId) return; if (onEvent.length) { for (const f of onEvent) if (f(m)) return; } events.push(m); };
    listeners.add(listen);
    await Promise.all(["Page", "Runtime", "Network", "Log"].map(d => cdp(d + ".enable")));
    await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
    if (mobile) await cdp("Emulation.setTouchEmulationEnabled", { enabled: true });
    const { userAgent } = await send("Browser.getVersion");
    const ua = userAgent.replace("Headless", "");
    await cdp("Emulation.setUserAgentOverride", { acceptLanguage: language, userAgent: mobile ? ua.replace(/\([^)]*\)/, "(Linux; Android 10; K)").replace(/Safari/, "Mobile Safari") : ua });
    if (reduceMotion) await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    if (slow) { // mid-range phone on slow 4G: the same values Lighthouse uses
      await cdp("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1638400 / 8, uploadThroughput: 750000 / 8 });
      await cdp("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    if (!slow) await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `(${freeBox})()` }); // not while the speed is measured
    if (before) await cdp("Page.addScriptToEvaluateOnNewDocument", { source: before });
    const evaluate = async (f, ...args) => {
      const r = await cdp("Runtime.evaluate", { expression: typeof f === "string" ? f : `(${f})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    return {
      cdp, events, evaluate, on(f) { onEvent.push(f); },
      async goTo(url) {
        const r = await cdp("Page.navigate", { url });
        if (r.errorText) throw new Error(`Could not open ${url}: ${r.errorText}`);
        for (let i = 0; i < 300 && !events.some(e => e.method === "Page.loadEventFired"); i++) await wait(100);
        let quiet = 0, previous = -1; // quiet network: 0.8 s with no new requests, 6 s at most
        for (let i = 0; i < 30 && quiet < 4; i++) { await wait(200); const n = events.filter(e => /^Network\.(requestWillBeSent|loadingFinished|loadingFailed)$/.test(e.method)).length; quiet = n === previous ? quiet + 1 : 0; previous = n; }
      },
      async screenshot(clip, quality = 72) {
        const { data } = await cdp("Page.captureScreenshot", { format: "jpeg", quality, captureBeyondViewport: !!clip, ...(clip ? { clip } : {}) });
        return Buffer.from(data, "base64");
      },
      async close() { listeners.delete(listen); await send("Target.disposeBrowserContext", { browserContextId }).catch(() => {}); },
    };
  }
  return {
    newTab,
    async close() {
      await Promise.race([send("Browser.close").catch(() => {}), wait(2000)]);
      ws.close(); for (let i = 0; i < 20 && proc.exitCode === null; i++) await wait(100);
      if (proc.exitCode === null) proc.kill();
      try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Windows releases it later */ }
    },
  };
}

// Some sites go down inside a box as tall as the screen, and the page itself never moves. Seen from outside it has one screen. This lets the box grow, so that the whole page is there; what was on top stays on top.
export function freeBox() {
  if (window.top !== window || !/^(https?|file):$/.test(location.protocol)) return; let tries = 0;
  const important = (e, o) => { for (const k in o) e.style.setProperty(k, o[k], "important"); };
  const free = () => {
    const root = document.documentElement, H = innerHeight, W = root.clientWidth; if (!document.body || document.querySelector("[data-motion]") || root.scrollHeight - H > 100) return false;
    let box = null; for (const e of document.body.querySelectorAll("*")) if (e.scrollHeight - e.clientHeight > 100 && e.clientHeight > H * .6 && e.clientWidth > W * .8 && /auto|scroll/.test(getComputedStyle(e).overflowY) && !e.closest("dialog,[role=dialog],[aria-modal=true]") && (!box || e.scrollHeight > box.scrollHeight)) box = e;
    if (!box) return false; const y = box.scrollTop;
    for (let e = box; e; e = e.parentElement) {
      // What the page keeps still around the box, such as its bar, goes on being there.
      for (const s of e.parentElement?.children || []) { if (s === e) continue; const c = getComputedStyle(s), r = s.getBoundingClientRect(); if (r.height > 8 && r.height < H * .35 && r.width > W * .8 && r.top < 4 && /static|relative/.test(c.position) && s.compareDocumentPosition(e) & 4) important(s, { position: "sticky", top: "0", "z-index": c.zIndex === "auto" ? "10" : c.zIndex }); }
      const c = getComputedStyle(e), out = /absolute|fixed/.test(c.position); important(e, { height: "auto", "max-height": "none", overflow: "visible", ...(e !== box && { contain: "none", transform: "none" }), ...(out && { position: "relative", inset: "auto" }) }); if (e === root) break;
    }
    root.setAttribute("data-freed", ""); if (y) scrollTo(0, y); return true;
  };
  const timer = setInterval(() => { if (free() || ++tries > 80) clearInterval(timer); }, 150);
}
