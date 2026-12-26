// Funciones que corren DENTRO de la página. Cada una se envía como texto: no pueden usar nada de fuera.

export const OBSERVAR = `(() => {
  const o = window.__lr = { lcp: 0, lcpDe: "", lcpUrl: "", cls: 0, largas: [] };
  const ver = (type, f) => { try { new PerformanceObserver(l => l.getEntries().forEach(f)).observe({ type, buffered: true }); } catch {} };
  ver("largest-contentful-paint", e => { o.lcp = e.startTime; o.lcpUrl = e.url; const n = e.element; o.lcpDe = n ? n.tagName.toLowerCase() + (e.url ? " " + e.url.split("/").pop().slice(0, 60) : ": " + (n.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 60)) : e.url; });
  let v = 0, ini = 0, ult = 0;
  ver("layout-shift", e => { if (e.hadRecentInput) return; if (e.startTime - ult > 1000 || e.startTime - ini > 5000) { v = 0; ini = e.startTime; } ult = e.startTime; v += e.value; o.cls = Math.max(o.cls, v); });
  ver("longtask", e => o.largas.push([e.startTime, e.duration]));
})()`;

export function velocidad() {
  const n = performance.getEntriesByType("navigation")[0], fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime || 0, o = window.__lr;
  const bloqueo = o.largas.filter(([t, d]) => t + d > fcp).reduce((s, [, d]) => s + Math.max(0, d - 50), 0);
  return { lcp: o.lcp, lcpDe: o.lcpDe, lcpUrl: o.lcpUrl, cls: o.cls, bloqueo, fcp, ttfb: n.responseStart - n.requestStart, bloqueantes: performance.getEntriesByType("resource").filter(r => r.renderBlockingStatus === "blocking").map(r => r.name) };
}

export async function recorrer() { // baja por la página para que cargue lo diferido y aparezcan las animaciones
  document.documentElement.style.scrollBehavior = "auto";
  document.querySelectorAll("img[loading=lazy]").forEach(i => { i.loading = "eager"; });
  for (let y = 0; y < document.documentElement.scrollHeight && y < 40000; y += innerHeight * .7) { scrollTo(0, y); await new Promise(r => setTimeout(r, 90)); }
  await new Promise(r => setTimeout(r, 700)); scrollTo(0, 0); await new Promise(r => setTimeout(r, 250));
}

export function leer(ctaTexto) {
  const limpio = s => (s || "").replace(/\s+/g, " ").trim();
  const visible = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (!e.checkVisibility || e.checkVisibility({ visibilityProperty: true, opacityProperty: true })); };
  const nombre = e => limpio(e.getAttribute("aria-label") || e.innerText || e.querySelector("img[alt]")?.alt || e.title || e.value);
  // El navegador convierte cualquier formato (oklch, lab, color()…) al pintarlo en un punto.
  const punto = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true }), colores = new Map();
  const rgb = c => { if (!colores.has(c)) { const m = /^rgba?\(/.test(c) && c.match(/[\d.]+/g); if (m) { const [r, g, b, a = 1] = m.map(Number); colores.set(c, [r, g, b, a]); } else { punto.clearRect(0, 0, 1, 1); punto.fillStyle = c; punto.fillRect(0, 0, 1, 1); const [r, g, b, a] = punto.getImageData(0, 0, 1, 1).data; colores.set(c, [r, g, b, a / 255]); } } return colores.get(c); };
  const mezcla = (f, b) => [0, 1, 2].map(i => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
  const fondoPropio = e => { const capas = []; for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.backgroundImage !== "none") return null; const c = rgb(s.backgroundColor); if (!c) return null; if (c[3] > 0) { capas.push(c); if (c[3] === 1) break; } } let r = [255, 255, 255, 1]; for (const c of capas.reverse()) r = mezcla(c, r); return r; };
  // Mira las capas reales bajo el texto: un fondo puede ser un hermano superpuesto y no un padre. null = no se puede medir.
  const fondo = (e, nodo) => {
    e.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    const g = document.createRange(); g.selectNodeContents(nodo); const r = [...g.getClientRects()].find(q => q.width > 1); if (!r) return null;
    const pila = document.elementsFromPoint(r.left + Math.min(r.width / 2, 60), r.top + r.height / 2), i = pila.findIndex(n => n === e || e.contains(n)); if (i < 0) return null;
    const capas = [];
    for (const n of pila.slice(i)) { const s = getComputedStyle(n); if (/^(IMG|VIDEO|CANVAS|IFRAME|svg|PICTURE)$/.test(n.tagName) || s.backgroundImage !== "none" || s.mixBlendMode !== "normal" || +s.opacity < 1) return null; const c = rgb(s.backgroundColor); if (!c) return null; if (c[3] > 0) { capas.push(c); if (c[3] === 1) break; } }
    let f = [255, 255, 255, 1]; for (const c of capas.reverse()) f = mezcla(c, f); return f;
  };
  const hoja = new CSSStyleSheet(); hoja.replaceSync("*{pointer-events:auto!important;scroll-behavior:auto!important}");
  const luz = c => { const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  // clientWidth y no innerWidth: si algo se desborda, el celular agranda innerWidth y taparía el problema
  const W = document.documentElement.clientWidth, H = Math.min(innerHeight, document.documentElement.clientHeight || innerHeight), alto = document.documentElement.scrollHeight;

  // textos visibles, por elemento que contiene texto directo
  const textos = [], caminante = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const vistos = new Set(), pendientes = [];
  while (caminante.nextNode()) {
    const e = caminante.currentNode.parentElement;
    if (!e || vistos.has(e) || !limpio(caminante.currentNode.data) || e.closest("script,style,noscript,svg") || !visible(e)) continue;
    vistos.add(e);
    const s = getComputedStyle(e), r = e.getBoundingClientRect(), t = limpio([...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join(" "));
    if (!t || s.clipPath !== "none" || r.width < 2) continue;
    const color = rgb(s.color), px = parseFloat(s.fontSize), grande = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700);
    pendientes.push([e, caminante.currentNode, color]);
    textos.push({ t: t.slice(0, 90), n: t.length, px, familia: s.fontFamily.split(",")[0].replace(/["']/g, ""), y: r.top + scrollY, enlace: !!e.closest("a,button"), apagado: !!e.closest("[disabled],[aria-disabled=true]"), contraste: null, minimo: grande ? 3 : 4.5 });
  }
  const h1 = [...document.querySelectorAll("h1")].filter(visible);
  const pxH1 = h1[0] ? Math.max(...[h1[0], ...h1[0].querySelectorAll("*")].map(e => parseFloat(getComputedStyle(e).fontSize))) : 0;
  const otros = textos.filter(x => x.y + x.px < H * .95 && !(h1[0] && limpio(h1[0].innerText).includes(x.t)));

  // botones con aspecto de acción: fondo propio o borde, con texto
  const interactivos = [...document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button]")].filter(visible);
  const fijo = e => { for (let n = e; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === "fixed") return !n.closest("header,nav") && !n.querySelector("header,nav"); return false; };
  const botones = interactivos.filter(e => e.matches("a,button,[role=button],input[type=submit]")).map(e => {
    const s = getComputedStyle(e), r = e.getBoundingClientRect(), c = rgb(s.backgroundColor), t = nombre(e);
    const capa = [...e.querySelectorAll("*")].some(k => { const q = k.getBoundingClientRect(), z = getComputedStyle(k); return q.width * q.height > r.width * r.height * .7 && (z.backgroundImage !== "none" || rgb(z.backgroundColor)[3] > .5); });
    const solido = c[3] > .5 || capa, borde = parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== "none";
    return { t: t.slice(0, 80), href: e.getAttribute("href") || "", x: r.left, y: r.top + scrollY, w: r.width, h: r.height, solido: solido || s.backgroundImage !== "none", borde, navega: !!e.closest("header,nav,dialog,[role=navigation]"), estado: e.hasAttribute("aria-pressed"), fijo: fijo(e), resalta: (() => { const f = fondoPropio(e.parentElement); return c && c[3] > .5 && f ? contraste(mezcla(c, f), f) : 1; })() };
  }).filter(b => b.t && b.h >= 28 && (b.solido || b.borde) && !b.estado);
  const pedido = ctaTexto && botones.find(b => b.t.toLowerCase().includes(ctaTexto.toLowerCase()));
  const peso = b => b.w * b.h * (b.solido ? 1 + Math.min(b.resalta, 6) / 2 : 1) * (b.navega ? .2 : 1);
  const enPantalla = botones.filter(b => !b.fijo && b.y + b.h <= H).sort((a, b) => peso(b) - peso(a));
  const principal = pedido || enPantalla[0] || botones.filter(b => !b.navega && !b.fijo).sort((a, b) => a.y - b.y)[0] || null;

  // elementos difíciles de tocar: menos de 24 px y con otro cerca (WCAG 2.2, 2.5.8); se excluyen enlaces dentro de una frase
  const cajas = interactivos.filter(e => !e.closest("dialog:not([open]),[inert],[aria-hidden=true]")).map(e => ({ e, r: e.getBoundingClientRect() }));
  const enFrase = e => { const p = e.parentElement; return e.tagName === "A" && getComputedStyle(e).display === "inline" && limpio(p.innerText).length > limpio(e.innerText).length + 12; };
  const chicos = cajas.filter(({ e, r }) => (r.width < 24 || r.height < 24) && !enFrase(e) && cajas.some(({ e: o, r: q }) => o !== e && !o.contains(e) && !e.contains(o) && Math.hypot((r.left + r.right - q.left - q.right) / 2, (r.top + r.bottom - q.top - q.bottom) / 2) < 24)).map(({ e, r }) => `${nombre(e).slice(0, 40) || "un punto o icono sin texto"} (${Math.round(r.width)}×${Math.round(r.height)} px)`);

  const sobra = document.documentElement.scrollWidth - W;
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, hoja];
  pendientes.slice(0, 700).forEach(([e, nodo, color], i) => { if (!color || !color[3] || getComputedStyle(e).webkitBackgroundClip === "text") return; const b = fondo(e, nodo); if (!b) return; const c = +contraste(mezcla(color, b), b).toFixed(2); textos[i].contraste = c < 1.3 ? null : c; });
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter(x => x !== hoja); scrollTo(0, 0);
  const parrafos = [...document.querySelectorAll("p,li,dd")].filter(e => visible(e) && !e.querySelector("p,li,ul,div")).map(e => { const s = getComputedStyle(e), t = limpio(e.innerText), lh = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.3, r = e.getBoundingClientRect(); return { t: t.slice(0, 90), palabras: t.split(" ").length, porLinea: t.length > 120 && !e.closest("footer") ? Math.round(t.length / Math.max(1, Math.round(r.height / lh))) : 0 }; });
  const campos = [...document.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]),select,textarea")].map(e => ({ tipo: e.type, nombre: e.name || e.id, etiqueta: !!(e.labels?.length || e.getAttribute("aria-label") || e.getAttribute("aria-labelledby")), auto: e.autocomplete, px: parseFloat(getComputedStyle(e).fontSize), visible: visible(e) }));
  const meta = n => document.querySelector(`meta[name="${n}" i],meta[property="${n}" i]`)?.content ?? null;
  const nav = [...document.querySelectorAll("header a[href],nav a[href],[role=navigation] a[href]")];
  return {
    url: location.href, W, H, alto, sobra, desbordan: sobra > 1 ? [...document.querySelectorAll("body *")].filter(e => visible(e) && e.getBoundingClientRect().right > W + 1).map(e => limpio(e.innerText).slice(0, 40)).map((t, i, a) => t ? `«${t}»` : "un elemento sin texto").filter((t, i, a) => a.indexOf(t) === i).slice(0, 5) : [],
    titulo: document.title, idioma: document.documentElement.lang, meta: Object.fromEntries(["description", "viewport", "robots", "og:title", "og:description", "og:image", "og:image:alt", "twitter:card"].map(n => [n, meta(n)])),
    canonica: [...document.querySelectorAll("link[rel=canonical]")].map(l => l.getAttribute("href")), hreflang: [...document.querySelectorAll("link[rel=alternate][hreflang]")].map(l => [l.hreflang, l.href]),
    jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent),
    encabezados: [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(h => [+h.tagName[1], limpio(h.textContent).slice(0, 140)]),
    pxH1, mayorOtro: otros.sort((a, b) => b.px - a.px)[0] || null, textos, palabras: limpio(document.body.innerText).split(" ").length, texto: document.body.innerText, textoTotal: (() => { const c = document.body.cloneNode(true); c.querySelectorAll("script,style,noscript,template,svg").forEach(n => n.remove()); return limpio([...function* f(n) { for (const k of n.childNodes) k.nodeType === 3 ? yield k.data : yield* f(k); }(c)].join(" ")); })(),
    primeraPantalla: textos.filter(x => x.y < H).map(x => x.t).join(" | "), principal, principalVisible: !!principal && principal.y + principal.h <= H, botones: botones.slice(0, 40), chicos,
    parrafos, campos, formularios: document.forms.length,
    anclas: [...document.querySelectorAll('a[href^="#"]')].filter(a => a.hash.length > 1 && a.hash !== "#top" && !document.getElementById(decodeURIComponent(a.hash.slice(1)))).map(a => `${nombre(a) || "enlace"} → ${a.hash}`),
    enlaces: [...new Map([...document.querySelectorAll("a[href]")].map(a => [a.href, nombre(a) || limpio(a.textContent)])).entries()],
    enlacesTexto: [...document.querySelectorAll("a[href]")].map(nombre).filter(Boolean),
    imagenes: [...document.images].map(i => ({ src: i.currentSrc || i.src, alt: i.getAttribute("alt"), oculta: i.closest("[aria-hidden=true]") !== null, visible: visible(i), w: Math.round(i.getBoundingClientRect().width), natural: i.naturalWidth, h: Math.round(i.getBoundingClientRect().height) })),
    navVisibles: nav.filter(visible).length, navTotal: nav.length,
  };
}

export function tapado() { // cuánto de la pantalla cubre algo fijo que no es el encabezado
  let n = 0, t = 0, que = "";
  for (let x = 1; x < 10; x++) for (let y = 1; y < 20; y++) {
    t++; for (let e = document.elementFromPoint(innerWidth * x / 10, innerHeight * y / 20); e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === "fixed" || e.matches("dialog[open],[aria-modal=true]")) { if (!e.matches("header,nav") && !e.querySelector("header,nav")) { n++; que ||= (e.innerText || "").trim().replace(/\s+/g, " ").slice(0, 60); } break; }
  }
  return { area: n / t, que };
}

export function enPantalla() { // enlaces y botones que de verdad se ven y se pueden tocar ahora
  return [...document.querySelectorAll("a[href],button,[role=button]")].filter(e => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (!r.width || !r.height || x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const d = document.elementFromPoint(x, y); return !!d && (e === d || e.contains(d)); }).map(e => (e.getAttribute("aria-label") || e.innerText || "").trim().slice(0, 40) + "|" + (e.getAttribute("href") || ""));
}

export function candidatosMenu() { // primero los que dicen ser un menú; después los iconos sin texto de arriba
  const lista = [...document.querySelectorAll("button,summary,label,[role=button],header a:not([href]),a[href='#'],[class*=hamburger i],[class*=burger i]")].map(e => {
    const r = e.getBoundingClientRect(), dice = /men[uú]|nav|hamburg|burger|toggle/i.test([e.getAttribute("aria-label"), e.getAttribute("aria-controls"), e.textContent, e.getAttribute("class"), e.id].join(" "));
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, ok: r.width >= 14 && r.height >= 10 && r.width < 200 && r.top >= 0 && r.top < 160 && r.left < innerWidth && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }), nota: (dice ? 4 : 0) + (e.hasAttribute("aria-expanded") ? 2 : 0) + (!e.innerText?.trim() ? 1 : 0) };
  });
  return lista.filter(c => c.ok && c.nota).sort((a, b) => b.nota - a.nota || b.x - a.x).slice(0, 4);
}

export function foco() { // estilo del elemento activo con y sin foco: ¿se nota la diferencia?
  const e = document.activeElement; if (!e || e === document.body) return null;
  const ver = () => { const s = getComputedStyle(e); return [s.outlineStyle === "none" || !parseFloat(s.outlineWidth) ? "" : s.outline, s.boxShadow, s.borderColor, s.backgroundColor, s.textDecorationLine, s.color].join("|"); };
  const con = ver(); e.blur(); const sin = ver(); e.focus({ focusVisible: true, preventScroll: true });
  return { t: (e.getAttribute("aria-label") || e.innerText || e.tagName).trim().slice(0, 40), nota: con !== sin };
}

export function animaciones() {
  const seVe = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.top < innerHeight && r.bottom > 0 && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }); };
  return document.getAnimations().filter(a => a.playState === "running" && a.effect?.getComputedTiming().iterations === Infinity && seVe(a.effect.target)).map(a => a.animationName || (a.effect.target.innerText || "").trim().slice(0, 40) || "un elemento sin texto").filter((x, i, l) => l.indexOf(x) === i).slice(0, 5);
}
