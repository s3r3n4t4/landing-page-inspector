// Abre la página en varias condiciones y junta los datos crudos. No decide nada: eso lo hace evaluar.mjs.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { abrirNavegador, espera } from "./navegador.mjs";
import * as P from "./enpagina.mjs";
import { pedir, pedirTexto, duenio, archivo, permitido, buscarClaves, archivosPrivados, revisarEnlaces } from "./red.mjs";

const mediana = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const ANALITICA = /google-analytics|googletagmanager|plausible\.io|umami|matomo|usefathom|clarity\.ms|hotjar|posthog|segment\.(io|com)|mixpanel|amplitude|cloudflareinsights|_vercel\/insights|simpleanalytics|goatcounter/i;
const ROBOTS = ["Googlebot", "Bingbot", "OAI-SearchBot", "GPTBot", "ClaudeBot", "Claude-SearchBot", "PerplexityBot"];

function red(eventos) {
  const pet = new Map();
  for (const { method, params: p } of eventos) {
    if (method === "Network.requestWillBeSent") pet.set(p.requestId, { id: p.requestId, url: p.request.url, tipo: p.type });
    const x = pet.get(p?.requestId); if (!x) continue;
    if (method === "Network.responseReceived") Object.assign(x, { estado: p.response.status, cab: Object.fromEntries(Object.entries(p.response.headers).map(([k, v]) => [k.toLowerCase(), v])), mime: p.response.mimeType });
    if (method === "Network.loadingFinished") { x.bytes = p.encodedDataLength; x.fin = true; }
    if (method === "Network.loadingFailed" && !p.canceled) x.fallo = p.blockedReason || p.errorText;
  }
  return [...pet.values()].filter(x => /^https?:/.test(x.url));
}
const errores = ev => ev.flatMap(({ method: m, params: p }) =>
  m === "Runtime.exceptionThrown" ? [p.exceptionDetails.exception?.description?.split("\n")[0] || p.exceptionDetails.text] :
  m === "Runtime.consoleAPICalled" && p.type === "error" ? [p.args.map(a => a.value ?? a.description ?? "").join(" ")] :
  m === "Log.entryAdded" && p.entry.level === "error" && p.entry.source !== "network" ? [p.entry.text] : []).map(t => String(t).slice(0, 200));

async function fotos(t, dir, nombre, max) {
  const { alto, H } = await t.evaluar(() => ({ alto: document.documentElement.scrollHeight, H: innerHeight })), lista = [];
  for (let i = 0, y = 0; y < alto && i < max; i++, y += H) { await t.evaluar(y => scrollTo(0, y), y); await espera(250); const f = `${nombre}-${String(i + 1).padStart(2, "0")}.jpg`; writeFileSync(join(dir, f), await t.foto()); lista.push(f); }
  await t.evaluar(() => scrollTo(0, 0)); return lista;
}

export async function medir(url, { idioma = "es-MX,es;q=0.9,en;q=0.4", cta = "", propio = false, corridas = 5, dir, avisar = () => {} }) {
  const capturas = join(dir, "capturas"); mkdirSync(capturas, { recursive: true });
  const nav = await abrirNavegador(), d = { capturas: {}, versiones: [], sinNombre: [] };
  try {
    avisar(`Velocidad en un celular con 4G lento (${corridas} veces)`);
    const v = [];
    for (let i = 0; i < corridas; i++) { const t = await nav.pestana({ ancho: 390, alto: 844, movil: true, idioma, lento: true, antes: P.OBSERVAR }); await t.ir(url); v.push(await t.evaluar(P.velocidad)); await t.cerrar(); }
    d.velocidad = { lcp: mediana(v.map(x => x.lcp)), cls: Math.max(...v.map(x => x.cls)), bloqueo: mediana(v.map(x => x.bloqueo)), lcpDe: v[0].lcpUrl ? archivo(v[0].lcpUrl) : v[0].lcpDe, bloqueantes: v[0].bloqueantes, corridas: v.map(x => Math.round(x.lcp)) };

    d.primeras = [];
    for (let i = 0; i < 3; i++) { const t = await nav.pestana({ ancho: 1440, alto: 900, idioma }); await t.ir(url); d.primeras.push(await t.evaluar(() => performance.getEntriesByType("navigation")[0].responseStart)); d.url = await t.evaluar(() => location.href); await t.cerrar(); }
    d.ttfb = mediana(d.primeras);

    // Desde aquí el tiempo ya no se mide: las partes corren a la vez.
    avisar("Celular, computadora, movimiento y servidor");
    await Promise.all([celular(), menu(), angosto(), computadora(), movimiento()]);
    await Promise.all([servidor(), compartir(), ...d.pc.hreflang.filter(([l, h]) => l !== "x-default" && new URL(h).host === new URL(d.url).host).slice(0, 6).map(version)]);
    d.versiones.sort((a, b) => a.lang.localeCompare(b.lang));
  } finally { await nav.cerrar(); }
  return d;

  async function celular() {
    const t = await nav.pestana({ ancho: 390, alto: 844, movil: true, idioma }); await t.ir(url);
    d.tapado = await t.evaluar(P.tapado); d.sinNombre.push(...await sinNombre(t));
    await t.evaluar(P.recorrer); d.movil = await t.evaluar(P.leer, cta);
    d.capturas.celular = await fotos(t, capturas, "celular", 20);
    await t.evaluar(() => { document.documentElement.style.fontSize = "200%"; }); await espera(400);
    d.letraGrande = await t.evaluar(P.leer, "").then(x => ({ sobra: x.sobra, desbordan: x.desbordan })); await t.cerrar();
  }
  // En su propia pestaña: un menú que se queda abierto taparía todo lo demás.
  async function menu() {
    const t = await nav.pestana({ ancho: 390, alto: 844, movil: true, idioma }); await t.ir(url); await espera(500);
    d.menu = { nuevos: 0, boton: false };
    for (const c of await t.evaluar(P.candidatosMenu)) {
      d.menu.boton = true; const antes = new Set(await t.evaluar(P.enPantalla));
      for (const type of ["mousePressed", "mouseReleased"]) await t.cdp("Input.dispatchMouseEvent", { type, x: c.x, y: c.y, button: "left", clickCount: 1 });
      await espera(900); d.menu.nuevos = (await t.evaluar(P.enPantalla)).filter(x => !antes.has(x)).length;
      if (d.menu.nuevos >= 2) { writeFileSync(join(capturas, "celular-menu.jpg"), await t.foto()); break; }
    }
    await t.cerrar();
  }
  async function sinNombre(t) {
    const { nodes } = await t.cdp("Accessibility.getFullAXTree");
    const lista = nodes.filter(n => !n.ignored && /^(button|link|textbox|searchbox|combobox|checkbox|radio|switch|slider|spinbutton|listbox)$/.test(n.role?.value) && !n.name?.value?.trim());
    return Promise.all(lista.map(async n => { const a = (await t.cdp("DOM.describeNode", { backendNodeId: n.backendDOMNodeId }).catch(() => null))?.node.attributes || [], v = k => { const i = a.indexOf(k); return i % 2 === 0 ? a[i + 1] : ""; }; return ({ link: "enlace", button: "botón", slider: "control deslizante" }[n.role.value] || "campo") + (v("href") ? " a " + v("href").split("?")[0].slice(0, 70) : v("type") === "radio" ? " de opción" : ""); }));
  }
  async function angosto() {
    const t = await nav.pestana({ ancho: 320, alto: 640, movil: true, idioma }); await t.ir(url); await t.evaluar(P.recorrer);
    d.angosto = await t.evaluar(P.leer, "").then(x => ({ sobra: x.sobra, desbordan: x.desbordan })); await t.cerrar();
  }
  async function computadora() {
    const t = await nav.pestana({ ancho: 1440, alto: 900, idioma }); await t.cdp("Emulation.setFocusEmulationEnabled", { enabled: true }); await t.ir(url); await t.evaluar(P.recorrer);
    d.pc = await t.evaluar(P.leer, cta); d.capturas.computadora = await fotos(t, capturas, "computadora", 15);
    d.sinNombre.push(...await sinNombre(t));
    await t.evaluar(() => { const s = new CSSStyleSheet(); s.replaceSync("*,*::before,*::after{transition:none!important}"); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s]; });
    d.foco = [];
    for (let i = 0; i < 25; i++) { for (const type of ["rawKeyDown", "keyUp"]) await t.cdp("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }); const f = await t.evaluar(P.foco); if (!f) break; d.foco.push(f); }
    // Abre lo plegado para que carguen las imágenes escondidas. Solo toca botones que declaran abrir algo.
    d.abiertos = await t.evaluar(async () => { let n = 0; document.querySelectorAll("details:not([open])").forEach(x => { x.open = true; n++; }); for (const b of [...document.querySelectorAll("main button[aria-expanded=false],section button[aria-expanded=false]")].slice(0, 40)) { b.click(); n++; await new Promise(r => setTimeout(r, 60)); } document.querySelectorAll("img").forEach(i => { i.loading = "eager"; }); return n; });
    await espera(400); await t.evaluar(P.recorrer);
    d.imagenes = await t.evaluar(() => [...document.images].filter(i => i.getAttribute("src")).map(i => { const r = i.getBoundingClientRect(); return { src: i.currentSrc || i.src, rota: i.complete && i.naturalWidth === 0, h: Math.round(r.height), natural: i.naturalWidth, w: Math.round(r.width), amplia: !!i.closest("button,[role=button]") || /zoom-in/.test(getComputedStyle(i).cursor) }; }));
    const pet = red(t.eventos); d.errores = [...new Set(errores(t.eventos))];
    // Solo lo que se nota: nada de avisos de analítica, que fallan a menudo sin afectar a nadie.
    const mal = pet.filter(x => (x.estado >= 400 || x.fallo) && /^(Stylesheet|Script|Font|Media|Document)$/.test(x.tipo)).map(x => ({ u: new URL(x.url), por: x.estado >= 400 ? x.estado : x.fallo })), mio = duenio(new URL(d.pc.url).hostname);
    const decir = x => `${x.u.host}${x.u.pathname.slice(0, 90)} (${x.por})`; d.fallidas = mal.filter(x => duenio(x.u.hostname) === mio).map(decir); d.ajenas = mal.filter(x => duenio(x.u.hostname) !== mio).map(decir);
    const gordo = pet.reduce((a, b) => (b.bytes || 0) > (a.bytes || 0) ? b : a); d.masPesado = { nombre: archivo(gordo.url), bytes: gordo.bytes || 0 };
    d.peso = pet.reduce((s, x) => s + (x.bytes || 0), 0); d.peticiones = pet.length;
    d.pesoPorArchivo = Object.fromEntries(pet.map(x => [x.url, x.bytes || 0]));
    d.analitica = [...new Set(pet.filter(x => ANALITICA.test(x.url)).map(x => new URL(x.url).hostname))];
    d.http = pet.filter(x => x.url.startsWith("http:")).map(x => x.url);
    const origen = new URL(d.pc.url).origin; d.url = d.pc.url; // tras redirecciones
    d.imagenes = d.imagenes.filter(i => /^data:/.test(i.src) || duenio(new URL(i.src, d.pc.url).hostname) === mio || (i.w > 3 && i.h > 3)); // sin píxeles de publicidad
    d.estaticos = pet.filter(x => duenio(new URL(x.url).hostname) === mio && /^(Image|Font|Script|Stylesheet)$/.test(x.tipo) && x.estado === 200).map(x => ({ url: x.url, cache: x.cab["cache-control"] || "" }));
    const doc = pet.findLast(x => x.tipo === "Document" && x.url.split("#")[0] === d.url.split("#")[0]) || pet.find(x => x.tipo === "Document");
    d.cabeceras = doc.cab; d.html = (await t.cdp("Network.getResponseBody", { requestId: doc.id })).body;
    d.claves = [];
    for (const x of pet.filter(x => x.fin && /^(Document|Script|XHR|Fetch)$/.test(x.tipo) && (x.bytes || 0) < 5e6)) { const b = await t.cdp("Network.getResponseBody", { requestId: x.id }).catch(() => null); if (b && !b.base64Encoded) d.claves.push(...buscarClaves(b.body, new URL(x.url).pathname)); }
    d.cookies = (await t.cdp("Network.getCookies")).cookies.map(c => c.name); await t.cerrar();
  }
  async function movimiento() {
    const t = await nav.pestana({ ancho: 1440, alto: 900, idioma, reducir: true }); await t.ir(url); await espera(1200);
    const a = await t.foto(null, 60); await espera(1200); const b = await t.foto(null, 60);
    d.movimiento = { cambia: !a.equals(b), animaciones: await t.evaluar(P.animaciones) }; await t.cerrar();
  }
  async function servidor() {
    const u = new URL(d.url), origen = u.origin; d.local = /^(localhost|127\.|\[::1\])|\.(localhost|test)$/.test(u.hostname);
    const [rob, enlaces, privados, http] = await Promise.all([pedirTexto(origen + "/robots.txt"), revisarEnlaces(d.pc.enlaces), propio ? archivosPrivados(origen) : null, d.local ? null : pedir("http://" + u.host + u.pathname, { idioma })]);
    d.robots = rob.estado === 200 && !/html/.test(rob.tipo) ? rob.cuerpo : null; d.robotsMudo = !rob.estado; d.enlaces = enlaces; d.privados = privados;
    if (http) { http.soltar(); d.httpRedirige = http.url.startsWith("https:"); }
    d.acceso = ROBOTS.map(r => [r, permitido(d.robots || "", r, u.pathname)]);
    const mapa = d.robots?.match(/^\s*sitemap:\s*(\S+)/im)?.[1]; d.mapaAnunciado = !!mapa;
    const m = await pedirTexto(mapa || origen + "/sitemap.xml"); d.mapaMudo = !m.estado; d.mapa = m.estado === 200 && /<(urlset|sitemapindex)/.test(m.cuerpo);
  }
  async function compartir() {
    const og = d.pc.meta["og:image"]; const t = await nav.pestana({ ancho: 800, alto: 600, idioma });
    d.crudo = await t.evaluar(h => { const x = new DOMParser().parseFromString(h, "text/html"); x.querySelectorAll("script,style,noscript,template,svg").forEach(n => n.remove()); const w = x.createTreeWalker(x.body, NodeFilter.SHOW_TEXT); let s = ""; while (w.nextNode()) s += w.currentNode.data + " "; return s; }, d.html);
    d.og = og ? await t.evaluar(s => new Promise(r => { const i = new Image(); i.onload = () => r({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => r(null); i.src = s; setTimeout(() => r(null), 15000); }), new URL(og, d.url).href) : null;
    await t.cerrar();
  }
  async function version([lang, href]) {
    const t = await nav.pestana({ ancho: 1440, alto: 900, idioma: lang });
    try { await t.ir(href); const x = await t.evaluar(P.leer, ""); d.versiones.push({ lang, href, llega: x.url, idioma: x.idioma, vuelve: x.hreflang.some(([, h]) => h === d.pc.canonica[0] || h === d.url), texto: x.textoTotal }); } catch (e) { d.versiones.push({ lang, href, error: e.message }); }
    await t.cerrar();
  }
}
