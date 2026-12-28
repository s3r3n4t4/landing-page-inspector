// Functions that run INSIDE the page. Each one is sent as text, so it cannot use anything from outside.

export const OBSERVE = `(() => {
  const o = window.__lpi = { lcp: 0, lcpElement: "", lcpUrl: "", cls: 0, longTasks: [], scripts: [] };
  const watch = (type, f) => { try { new PerformanceObserver(l => l.getEntries().forEach(f)).observe({ type, buffered: true }); } catch {} };
  watch("largest-contentful-paint", e => { o.lcp = e.startTime; o.lcpUrl = e.url; const n = e.element; o.lcpElement = n ? n.tagName.toLowerCase() + " " + e.url.split("/").pop().slice(0, 60) : e.url; if (n && !e.url) { const t = (n.textContent || "").trim().replace(/\\s+/g, " "); o.lcpElement = "the text “" + (t.length > 60 ? t.slice(0, 60).replace(/ [^ ]*$/, "") + "…" : t) + "”"; } });
  let v = 0, start = 0, last = 0;
  watch("layout-shift", e => { if (e.hadRecentInput) return; if (e.startTime - last > 1000 || e.startTime - start > 5000) { v = 0; start = e.startTime; } last = e.startTime; v += e.value; o.cls = Math.max(o.cls, v); });
  watch("longtask", e => o.longTasks.push([e.startTime, e.duration]));
  watch("long-animation-frame", e => e.scripts.forEach(s => o.scripts.push([s.sourceURL || "", s.duration])));
})()`;

// Looking up the address depends on whoever measures, not on the site, so it is taken off.
export function speed() {
  const n = performance.getEntriesByType("navigation")[0], fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime || 0, o = window.__lpi;
  const blocking = o.longTasks.filter(([t, d]) => t + d > fcp).reduce((s, [, d]) => s + Math.max(0, d - 50), 0);
  // Where the wait goes: the server, until the file starts, its download, and until it is painted. A text has no file.
  const dns = n.domainLookupEnd - n.domainLookupStart, first = Math.min(n.responseStart, o.lcp), file = o.lcpUrl && performance.getEntriesByType("resource").find(r => r.name === o.lcpUrl);
  const start = file ? Math.min(Math.max(file.startTime, first), o.lcp) : 0, end = file ? Math.min(Math.max(file.responseEnd, start), o.lcp) : 0;
  const stages = file ? { server: first - dns, delay: start - first, download: end - start, paint: o.lcp - end } : { server: first - dns, paint: o.lcp - first };
  return { url: location.href.split("#")[0], stages, scripts: o.scripts, lcp: Math.max(0, o.lcp - dns), lcpElement: o.lcpElement, lcpUrl: o.lcpUrl, cls: o.cls, blocking, fcp, ttfb: n.responseStart - n.requestStart, renderBlocking: performance.getEntriesByType("resource").filter(r => r.renderBlockingStatus === "blocking").map(r => r.name) };
}

export async function scrollThrough() { // goes down the page so deferred content loads and animations appear
  document.documentElement.style.scrollBehavior = "auto";
  document.querySelectorAll("img[loading=lazy]").forEach(i => { i.loading = "eager"; });
  for (let y = 0; y < document.documentElement.scrollHeight && y < 40000; y += innerHeight * .7) { scrollTo(0, y); await new Promise(r => setTimeout(r, 90)); }
  await new Promise(r => setTimeout(r, 700)); scrollTo(0, 0); await new Promise(r => setTimeout(r, 250));
}

export function read() {
  const clean = s => (s || "").replace(/\s+/g, " ").trim();
  const visible = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (!e.checkVisibility || e.checkVisibility({ visibilityProperty: true, opacityProperty: true })); };
  const name = e => clean(e.getAttribute("aria-label") || e.innerText || e.querySelector("img[alt]")?.alt || e.title || e.value);
  // Where an element is, in words that can be looked for in the code: its id or classes, and those of what holds it. Names made by a tool are left out.
  const at = window.__lpiAt = e => {
    const own = n => { const id = n.getAttribute("id"); if (id && !/\d{3,}|[:«»]|^(radix|headlessui|react-aria)/.test(id)) return "#" + CSS.escape(id); return n.tagName.toLowerCase() + [...n.classList].filter(c => /^[a-z][\w-]*$/i.test(c) && !/^(css|sc|jsx|svelte|astro)-/.test(c)).slice(0, 3).map(c => "." + c).join(""); };
    const path = [own(e)]; for (let n = e.parentElement; n && n !== document.body && path.length < 3 && path[0][0] !== "#"; n = n.parentElement) if (n.id || n.classList.length || /^(HEADER|MAIN|FOOTER|SECTION|NAV|ASIDE|FORM)$/.test(n.tagName)) path.unshift(own(n)); return path.join(" ");
  };
  // The browser converts any format (oklch, lab, color()…) when it paints it on one pixel.
  const pixel = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true }), colors = new Map();
  const rgb = c => { if (!colors.has(c)) { const m = /^rgba?\(/.test(c) && c.match(/[\d.]+/g); if (m) { const [r, g, b, a = 1] = m.map(Number); colors.set(c, [r, g, b, a]); } else { pixel.clearRect(0, 0, 1, 1); pixel.fillStyle = c; pixel.fillRect(0, 0, 1, 1); const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data; colors.set(c, [r, g, b, a / 255]); } } return colors.get(c); };
  const blend = (f, b) => [0, 1, 2].map(i => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
  const ownBackground = e => { const layers = []; for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.backgroundImage !== "none") return null; const c = rgb(s.backgroundColor); if (!c) return null; if (c[3] > 0) { layers.push(c); if (c[3] === 1) break; } } let r = [255, 255, 255, 1]; for (const c of layers.reverse()) r = blend(c, r); return r; };
  // Looks at the real layers under the text: a background can be an overlapping sibling, not a parent. null = cannot be measured.
  const background = (e, node) => {
    e.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    const g = document.createRange(); g.selectNodeContents(node); const r = [...g.getClientRects()].find(q => q.width > 1); if (!r) return null;
    const stack = document.elementsFromPoint(r.left + Math.min(r.width / 2, 60), r.top + r.height / 2), i = stack.findIndex(n => n === e || e.contains(n)); if (i < 0) return null;
    const layers = [];
    for (const n of stack.slice(i)) { const s = getComputedStyle(n); if (/^(IMG|VIDEO|CANVAS|IFRAME|svg|PICTURE)$/.test(n.tagName) || s.backgroundImage !== "none" || s.mixBlendMode !== "normal" || +s.opacity < 1) return null; const c = rgb(s.backgroundColor); if (!c) return null; if (c[3] > 0) { layers.push(c); if (c[3] === 1) break; } }
    let f = [255, 255, 255, 1]; for (const c of layers.reverse()) f = blend(c, f); return f;
  };
  const sheet = new CSSStyleSheet(); sheet.replaceSync("*{pointer-events:auto!important;scroll-behavior:auto!important}");
  const luminance = c => { const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  // clientWidth, not innerWidth: if something overflows, a phone enlarges innerWidth and would hide the problem
  const W = document.documentElement.clientWidth, H = Math.min(innerHeight, document.documentElement.clientHeight || innerHeight), height = document.documentElement.scrollHeight;

  // visible texts, by element that directly contains text
  const texts = [], walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set(), pending = [];
  while (walker.nextNode()) {
    const e = walker.currentNode.parentElement;
    if (!e || seen.has(e) || !clean(walker.currentNode.data) || e.closest("script,style,noscript,svg") || !visible(e)) continue;
    seen.add(e);
    const s = getComputedStyle(e), r = e.getBoundingClientRect(), t = clean([...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join(" "));
    if (!t || s.clipPath !== "none" || r.width < 2) continue;
    const color = rgb(s.webkitTextFillColor || s.color), px = parseFloat(s.fontSize), large = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700);
    pending.push([e, walker.currentNode, color]);
    texts.push({ at: at(e), color: s.color, t: t.slice(0, 90), n: t.length, px, family: s.fontFamily.split(",")[0].replace(/["']/g, ""), y: r.top + scrollY, link: !!e.closest("a,button"), disabled: !!e.closest("[disabled],[aria-disabled=true]"), contrast: null, minimum: large ? 3 : 4.5 });
  }
  const h1 = [...document.querySelectorAll("h1")].filter(visible);
  const h1Px = h1[0] ? Math.max(...[h1[0], ...h1[0].querySelectorAll("*")].map(e => parseFloat(getComputedStyle(e).fontSize))) : 0;
  const others = texts.filter(x => x.y + x.px < H * .95 && !(h1[0] && clean(h1[0].innerText).includes(x.t)));

  // buttons that look like an action: their own background or border, with text
  const interactive = [...document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button]")].filter(visible);
  const fixed = e => { for (let n = e; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === "fixed") return !n.closest("header,nav") && !n.querySelector("header,nav"); return false; };
  const buttons = interactive.filter(e => e.matches("a,button,[role=button],input[type=submit]")).map(e => {
    const s = getComputedStyle(e), r = e.getBoundingClientRect(), c = rgb(s.backgroundColor), t = name(e);
    const layer = [...e.querySelectorAll("*")].some(k => { const q = k.getBoundingClientRect(), z = getComputedStyle(k); return q.width * q.height > r.width * r.height * .7 && (z.backgroundImage !== "none" || rgb(z.backgroundColor)[3] > .5); });
    const solid = c[3] > .5 || layer, border = parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== "none";
    return { at: at(e), t: t.slice(0, 80), href: e.getAttribute("href") || "", leadsTo: (() => { const h = /^#./.test(e.getAttribute("href") || "") && document.getElementById(decodeURIComponent(e.hash.slice(1))); return h ? [...h.querySelectorAll("a,button,input[type=submit]")].filter(visible).map(name).filter(Boolean).slice(0, 12) : []; })(), x: r.left, y: r.top + scrollY, w: r.width, h: r.height, solid: solid || s.backgroundImage !== "none", border, inNav: !!e.closest("header,nav,dialog,[role=navigation]"), status: e.hasAttribute("aria-pressed"), fixed: fixed(e), emphasis: (() => { const f = ownBackground(e.parentElement); return c && c[3] > .5 && f ? contrast(blend(c, f), f) : 1; })() };
  }).filter(b => b.t && b.h >= 28 && (b.solid || b.border) && !b.status);

  // hard-to-tap elements: under 24 px with another one nearby (WCAG 2.2, 2.5.8); links inside a sentence are excluded. Two small buttons side by side need a bit more room
  // Without the viewport tag, a phone draws the page as wide as a desktop and shrinks it: everything ends up smaller than its size in the code.
  const zoom = /width\s*=\s*(device-width|\d)/.test(document.querySelector("meta[name=viewport i]")?.content || "") ? 1 : Math.min(1, screen.width / W);
  // An option is tapped on its label too, even when the page hides the native control.
  const option = e => e.matches("input[type=radio],input[type=checkbox]"), box = e => { const all = [e, ...(option(e) ? e.labels || [] : [])].map(x => x.getBoundingClientRect()).filter(r => r.width && r.height), left = Math.min(...all.map(r => r.left)) * zoom, top = Math.min(...all.map(r => r.top)) * zoom, right = Math.max(...all.map(r => r.right)) * zoom, bottom = Math.max(...all.map(r => r.bottom)) * zoom; return { left, top, right, bottom, width: right - left, height: bottom - top }; };
  const tappable = [...interactive, ...[...document.querySelectorAll("input[type=radio],input[type=checkbox]")].filter(e => !interactive.includes(e) && [...(e.labels || [])].some(visible))];
  const boxes = tappable.filter(e => !e.closest("dialog:not([open]),[inert],[aria-hidden=true]")).map(e => ({ e, r: box(e) }));
  const inSentence = e => { const p = e.parentElement; return e.tagName === "A" && getComputedStyle(e).display === "inline" && clean(p.innerText).length > clean(e.innerText).length + 12; };
  const small = boxes.filter(({ e, r }) => (r.width < 24 || r.height < 24) && !inSentence(e) && boxes.some(({ e: o, r: q }) => o !== e && !o.contains(e) && !e.contains(o) && Math.hypot((r.left + r.right - q.left - q.right) / 2, (r.top + r.bottom - q.top - q.bottom) / 2) < 24 + (e.matches("button,input,select,[role=button]") && o.matches("button,input,select,[role=button]") ? 8 : 0))), called = e => (option(e) && clean(e.labels?.[0]?.textContent)) || name(e), smallTargetsAt = small.map(({ e, r }) => ({ at: at(e), t: called(e).slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) })), smallTargets = small.map(({ e, r }) => `${called(e).slice(0, 40) || "a dot or icon without text"} (${Math.round(r.width)}×${Math.round(r.height)} px)`);

  const overflow = document.documentElement.scrollWidth - W;
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  pending.slice(0, 700).forEach(([e, node, color], i) => { if (!color || !color[3] || getComputedStyle(e).webkitBackgroundClip === "text") return; const b = background(e, node); if (!b) return; const c = +contrast(blend(color, b), b).toFixed(2); texts[i].contrast = c < 1.3 ? null : c; });
  window.__lpiPending = pending.map(([e, node, color], i) => ({ e, node, color, i })).filter(({ e, color, i }) => texts[i].contrast === null && color?.[3] && getComputedStyle(e).webkitBackgroundClip !== "text");
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter(x => x !== sheet); scrollTo(0, 0);
  const paragraphs = [...document.querySelectorAll("p,li,dd")].filter(e => visible(e) && !e.querySelector("p,li,ul,div")).map(e => { const s = getComputedStyle(e), t = clean(e.innerText), lh = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.3, r = e.getBoundingClientRect(); return { at: at(e), t: t.slice(0, 90), words: t.split(" ").length, perLine: t.length > 120 && !e.closest("footer") ? Math.round(t.length / Math.max(1, Math.round(r.height / lh))) : 0 }; });
  const fields = [...document.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]),select,textarea")].map(e => ({ at: at(e), type: e.type, name: e.name || e.id, says: clean([...(e.labels || [])].map(l => l.innerText).join(" ") || e.getAttribute("aria-label") || e.placeholder || e.title || e.previousElementSibling?.innerText).slice(0, 60), named: !!(e.labels?.length || e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.placeholder || e.title), form: [...document.forms].indexOf(e.form), mode: e.inputMode, label: !!(e.labels?.length || e.getAttribute("aria-label") || e.getAttribute("aria-labelledby")), auto: e.autocomplete, px: parseFloat(getComputedStyle(e).fontSize), visible: visible(e) && !e.closest("[aria-hidden=true]") && e.getBoundingClientRect().right + scrollX > 0 })); // without the hidden fields that trap bots
  const meta = n => document.querySelector(`meta[name="${n}" i],meta[property="${n}" i]`)?.content ?? null;
  const nav = [...document.querySelectorAll("header a[href],nav a[href],[role=navigation] a[href]")];
  return {
    // The innermost ones: what holds them sticks out too, but it is not the cause.
    overflowingAt: overflow > 1 ? [...document.querySelectorAll("body *")].filter(e => visible(e) && e.getBoundingClientRect().right > W + 1).filter((e, i, all) => !all.some(o => o !== e && e.contains(o))).map(at).filter((x, i, all) => all.indexOf(x) === i) : [],
    genericLinks: [...document.querySelectorAll("a[href]")].filter(a => /^((haz |please )?cli[ck]k?( en)?( aqu[ií]| here| this link| este enlace)?|(pulsa |entra )?aqu[ií]|here|this|m[aá]s|(ver|leer|saber|conoce|conocer|descubre|descubrir|mostrar) m[aá]s|m[aá]s (info|informaci[oó]n|detalles)|(read|learn|see|view|show|discover|find out|explore) more|more( info| information| details)?|(ver |see |view )?(detalles|details)|info|link|enlace|go|ir)$/i.test(name(a).replace(/[^\p{L}\p{N}]+$/u, "").replace(/^[^\p{L}\p{N}]+/u, ""))).map(a => `\`${at(a)}\` “${name(a)}” → ${a.getAttribute("href").split("?")[0]}`),
    url: location.href, W, H, height, overflow, overflowing: overflow > 1 ? [...document.querySelectorAll("body *")].filter(e => visible(e) && e.getBoundingClientRect().right > W + 1).map(e => clean(e.innerText).slice(0, 40)).map((t, i, a) => t ? `“${t}”` : "an element without text").filter((t, i, a) => a.indexOf(t) === i).slice(0, 5) : [],
    siteName: meta("og:site_name") || "", brand: clean([...document.querySelectorAll("header a[href], nav a[href], a.logo, a.brand")].find(a => /^(\/|#|#top|\.\/|)$/.test(a.getAttribute("href")) || a.href.split("#")[0] === location.href.split("#")[0] && !a.hash)?.innerText).slice(0, 40),
    title: document.title, language: document.documentElement.lang, meta: Object.fromEntries(["description", "viewport", "robots", "googlebot", "og:title", "og:description", "og:image", "og:image:alt", "twitter:card"].map(n => [n, meta(n)])),
    canonical: [...document.querySelectorAll("link[rel=canonical]")].map(l => l.getAttribute("href")), hreflang: [...document.querySelectorAll("link[rel=alternate][hreflang]")].map(l => [l.hreflang, l.href]),
    jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent),
    headings: [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(h => [+h.tagName[1], clean(h.textContent).slice(0, 140)]),
    h1Px, largestOther: others.sort((a, b) => b.px - a.px)[0] || null, texts, words: clean(document.body.innerText).split(" ").length, text: document.body.innerText, fullText: (() => { const c = document.body.cloneNode(true); c.querySelectorAll("script,style,noscript,template,svg").forEach(n => n.remove()); return clean([...function* f(n) { for (const k of n.childNodes) k.nodeType === 3 ? yield k.data : yield* f(k); }(c)].join(" ")); })(),
    firstScreen: texts.filter(x => x.y < H).map(x => x.t).join(" | "), buttons, smallTargets, smallTargetsAt,
    zoom, paragraphs, fields, forms: document.forms.length,
    brokenAnchors: [...document.querySelectorAll('a[href*="#"]')].filter(a => a.href.split("#")[0] === location.href.split("#")[0] && a.hash.length > 1 && !/^#[!/]|^#:~:/.test(a.hash) && a.hash !== "#top" && !document.getElementById(decodeURIComponent(a.hash.slice(1)))).map(a => `${name(a) || "link"} → ${a.hash}`),
    links: [...new Map([...document.querySelectorAll("a[href]")].map(a => [a.href, name(a) || clean(a.textContent)])).entries()],
    // A contact link that goes nowhere, and a form that is there to write to someone, not to sign up.
    deadContact: [...document.querySelectorAll("a")].filter(a => visible(a) && /^(contact|cont[aá]ct|escr[ií]benos|email us|write to us|talk to us)/i.test(name(a)) && /^(#|javascript:.*)?$/i.test(a.getAttribute("href") || "") && !a.matches("[onclick],[role=button],[aria-haspopup],[aria-expanded],[aria-controls],[data-toggle],[data-bs-toggle]")).map(name),
    messageForm: [...document.forms].some(f => visible(f) && (f.querySelector("textarea") || /\b(contact|message|mensaje|enquir|inquir|quote|cotiza|presupuesto|appointment|cita|reserv|book|escr[ií]b|write to|call me|call you|llam)/i.test(clean((f.closest("section,article,aside") || f).innerText)))),
    images: [...document.images].map(i => ({ at: at(i), src: i.currentSrc || i.src, alt: i.getAttribute("alt"), hidden: i.closest("[aria-hidden=true]") !== null, visible: visible(i), w: Math.round(i.getBoundingClientRect().width), natural: i.naturalWidth, h: Math.round(i.getBoundingClientRect().height) })),
    navVisible: nav.filter(visible).length, navTotal: nav.length,
  };
}

export function firstScreen() { // what fills the first screen, looking at a grid of points
  const n = { menu: 0, headline: 0, media: 0, text: 0, buttons: 0, empty: 0 }, X = 24, Y = 40, W = document.documentElement.clientWidth;
  const inText = (e, x, y) => [...e.childNodes].some(k => { if (k.nodeType !== 3 || !k.data.trim()) return false; const r = document.createRange(); r.selectNodeContents(k); return [...r.getClientRects()].some(q => x >= q.left && x <= q.right && y >= q.top && y <= q.bottom); });
  // What counts is what is seen: a clear link or a shade laid over a picture is not, and the picture under it is.
  const clear = c => /, 0\)$|^transparent$/.test(c), media = (e, s) => /^(IMG|VIDEO|CANVAS|IFRAME|PICTURE)$/.test(e.tagName) || e.closest("svg") || s.backgroundImage.includes("url(");
  const sheet = new CSSStyleSheet(); sheet.replaceSync("*{pointer-events:auto!important}"); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  for (let i = 0; i < X; i++) for (let j = 0; j < Y; j++) {
    const x = (i + .5) * W / X, y = (j + .5) * innerHeight / Y, stack = document.elementsFromPoint(x, y).filter(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
    const e = stack.find(e => { const s = getComputedStyle(e); return media(e, s) || inText(e, x, y) || !/^rgba|\/|^transparent$/.test(s.backgroundColor) || (e.closest("button,[role=button],a") && (s.backgroundImage !== "none" || !clear(s.backgroundColor))); }); if (!e) { n.empty++; continue; }
    const s = getComputedStyle(e), solid = e.closest("button,[role=button],a"), look = solid && getComputedStyle(solid);
    n[e.closest("header,nav") && !e.closest("header h1") ? "menu" : e.closest("h1") && inText(e, x, y) ? "headline" : media(e, s) ? "media" : look && (look.backgroundImage !== "none" || !clear(look.backgroundColor)) ? "buttons" : inText(e, x, y) ? "text" : "empty"]++;
  }
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter(x => x !== sheet);
  return Object.fromEntries(Object.entries(n).map(([k, v]) => [k, Math.round(100 * v / X / Y)]));
}

export function covered() { // how much of the screen is covered by something fixed that is not the header
  let n = 0, t = 0, what = "";
  for (let x = 1; x < 10; x++) for (let y = 1; y < 20; y++) {
    t++; for (let e = document.elementFromPoint(innerWidth * x / 10, innerHeight * y / 20); e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === "fixed" || e.matches("dialog[open],[aria-modal=true]")) { if (!e.matches("header,nav") && !e.querySelector("header,nav,main")) { n++; what ||= (e.innerText || "").trim().replace(/\s+/g, " ").slice(0, 60); } break; }
  }
  return { area: n / t, what };
}

// Takes away what covers the page, such as a sign-up window, so that the page under it can be measured. It says whether there was something.
export function uncover() {
  let taken = 0; const total = document.body.innerText.length;
  for (let i = 0; i < 4; i++) {
    const hits = new Map(); let points = 0;
    for (let x = 1; x < 10; x++) for (let y = 1; y < 20; y++) { points++; for (let e = document.elementFromPoint(innerWidth * x / 10, innerHeight * y / 20); e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === "fixed" || e.matches("dialog[open],[aria-modal=true]")) { hits.set(e, (hits.get(e) || 0) + 1); break; } }
    const [top, n] = [...hits].sort((a, b) => b[1] - a[1])[0] || [], e = top?.closest("dialog[open]") || top; // an open window keeps the rest of the page out of reach
    if (!e || n / points < .15 || e.matches("header,nav") || e.querySelector("header,nav,main") || e.innerText.length > total * .5) break;
    if (e.matches("dialog[open]")) e.close(); e.style.setProperty("display", "none", "important"); taken++;
  }
  if (taken) { for (const e of [document.documentElement, document.body]) e.style.setProperty("overflow", "visible", "important"); document.querySelectorAll("[inert]").forEach(e => { e.inert = false; }); }
  return taken > 0;
}

// Many pages fade each part in when people reach it and hide it again when they leave. Saved from the top, they would be empty.
// It goes down the page looking at what is really seen, and then leaves it as it was seen. Before scrolling, call it with "true" to look only at the first screen.
export async function asReached(onlyLook) {
  const seen = window.__seen ||= new Map(), rest = ms => new Promise(r => setTimeout(r, ms)), leaf = e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim());
  const look = () => { for (const e of document.body.querySelectorAll("*")) { const r = e.getBoundingClientRect(); if (r.width < 20 || r.height < 12 || Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) < Math.min(r.height, innerHeight) * .4) continue; const s = getComputedStyle(e); if (+s.opacity >= .95 && s.visibility === "visible") { const was = seen.get(e) || { at: new Set() }; was.transform = s.transform; was.at.add(Math.round(r.top + scrollY)); seen.set(e, was); } } };
  look(); if (onlyLook) { window.__first = new Map([...document.body.querySelectorAll("*")].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && r.top < innerHeight && r.bottom > 0; }).map(e => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return [e, { opacity: +s.opacity, transform: s.transform, inside: Math.min(r.bottom, innerHeight) - r.top >= r.height * .6 }]; })); return []; }
  for (let y = 0, n = 0; y < document.documentElement.scrollHeight && n < 30; y += innerHeight * .75, n++) { scrollTo({ top: y, behavior: "instant" }); for (let i = 0; i < 4; i++) { await rest(120); } look(); }
  scrollTo({ top: 0, behavior: "instant" }); await rest(1500);
  const hidden = e => { const s = getComputedStyle(e); return +s.opacity < .05 || s.visibility === "hidden"; }, boxes = root => [...root.querySelectorAll("*"), root].filter(e => leaf(e) && !e.closest("script,style,noscript")).map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width > 2 && r.height > 2);
  // The first screen is the one people saw when they arrived. If it is a scene that changes as they scroll, it goes back to its beginning.
  const first = window.__first || new Map(), scene = [...first].some(([e, was]) => e.isConnected && was.opacity >= .95 && hidden(e) && (e.innerText || e.textContent).trim().length > 5 && e.getClientRects().length), kept = new Set(), lost = [], say = e => { const t = (e.innerText || e.textContent).replace(/\s+/g, " ").trim(); if (t.length > 20 && !lost.some(x => x.includes(t.slice(0, 40)))) lost.push(t.slice(0, 80)); };
  if (scene) for (const [e, was] of first) { if (!e.isConnected) continue; const s = getComputedStyle(e); if (was.opacity < .05) { if (+s.opacity >= .05) e.style.opacity = "0"; kept.add(e); say(e); continue; } if (Math.abs(+s.opacity - was.opacity) > .02) e.style.opacity = String(was.opacity); if (s.transform !== was.transform) e.style.transform = was.transform; e.style.transition = "none"; e.style.animation = "none"; }
  for (const [e, { transform, at }] of seen) {
    if (!e.isConnected || kept.has(e) || !hidden(e) || !e.getClientRects().length) continue;
    // It was already in the first screen, and hidden: it is what comes after, in the same place.
    if (first.get(e)?.opacity < .05 && first.get(e).inside) { say(e); continue; }
    // What was seen in another place belongs to a scene that goes with the scroll. If something else is now where it was, they take turns. Only one can be there.
    const here = e.getBoundingClientRect().top + scrollY, moved = [...at].every(y => Math.abs(y - here) > 160);
    const shown = boxes(document.body).filter(([x]) => !e.contains(x) && !x.contains(e) && x.checkVisibility({ visibilityProperty: true, opacityProperty: true })), taken = moved || boxes(e).some(([, a]) => shown.some(([, b]) => { const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); return w > 0 && h > 0 && w * h > a.width * a.height * .3; }));
    if (taken) { say(e); continue; }
    // The player of the copy takes this away when it knows how the site shows it.
    e.setAttribute("data-lpi-kept", "");
    e.style.opacity = "1"; if (getComputedStyle(e).visibility === "hidden") e.style.visibility = "visible"; if (getComputedStyle(e).transform !== transform) e.style.transform = transform;
  }
  return lost;
}

export function onScreen() { // links and buttons that can really be seen and tapped right now
  return [...document.querySelectorAll("a[href],button,[role=button]")].filter(e => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (!r.width || !r.height || x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const d = document.elementFromPoint(x, y); return !!d && (e === d || e.contains(d)); }).map(e => (e.getAttribute("aria-label") || e.innerText || "").trim().slice(0, 40) + "|" + (e.getAttribute("href") || ""));
}

export function menuCandidates() { // first those that say they are a menu, then icons without text at the top
  const list = [...document.querySelectorAll("button,summary,label,[role=button],header a:not([href]),a[href='#'],[class*=hamburger i],[class*=burger i]")].map(e => {
    const r = e.getBoundingClientRect(), saysMenu = /men[uú]|nav|hamburg|burger|toggle/i.test([e.getAttribute("aria-label"), e.getAttribute("aria-controls"), e.textContent, e.getAttribute("class"), e.id].join(" "));
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, ok: r.width >= 14 && r.height >= 10 && r.width < 200 && r.top >= 0 && r.top < 160 && r.left < innerWidth && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }), rank: (saysMenu ? 4 : 0) + (e.hasAttribute("aria-expanded") ? 2 : 0) + (!e.innerText?.trim() ? 1 : 0) };
  });
  return list.filter(c => c.ok && c.rank).sort((a, b) => b.rank - a.rank || b.x - a.x).slice(0, 4);
}

export function focus() { // style of the active element with and without focus: is the difference visible?
  const e = document.activeElement; if (!e || e === document.body) return null;
  const style = () => { const s = getComputedStyle(e); return [s.outlineStyle === "none" || !parseFloat(s.outlineWidth) ? "" : s.outline, s.boxShadow, s.borderColor, s.backgroundColor, s.textDecorationLine, s.color].join("|"); };
  const focused = style(); e.blur(); const blurred = style(); e.focus({ focusVisible: true, preventScroll: true });
  return { at: window.__lpiAt?.(e), t: (e.getAttribute("aria-label") || e.innerText || e.tagName).trim().slice(0, 40), visible: focused !== blurred };
}

export function animations() {
  const isVisible = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.top < innerHeight && r.bottom > 0 && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }); };
  return document.getAnimations().filter(a => a.playState === "running" && a.effect?.getComputedTiming().iterations === Infinity && isVisible(a.effect.target)).map(a => a.animationName || (a.effect.target.innerText || "").trim().slice(0, 40) || "an element without text").filter((x, i, l) => l.indexOf(x) === i).slice(0, 5);
}

// Buttons that stay in view when people reach the end: in a bar that follows them, at the top or at the bottom. Signing in is not an action for someone new.
export async function stays() {
  document.documentElement.style.scrollBehavior = "auto"; const back = scrollY; scrollTo(0, 1e9); await new Promise(r => setTimeout(r, 700));
  const follows = e => { for (; e && e !== document.body; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) return true; return false; };
  const out = [...document.querySelectorAll("a[href],button,[role=button]")].filter(e => {
    const r = e.getBoundingClientRect(), t = (e.innerText || "").trim(), seen = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!t || r.height < 28 || !seen || !e.contains(seen) || !follows(e)) return false;
    const filled = k => { const s = getComputedStyle(k); return s.backgroundImage !== "none" || !/^transparent$|, 0\)$/.test(s.backgroundColor); };
    return filled(e) || [...e.querySelectorAll("*")].some(k => { const q = k.getBoundingClientRect(); return q.width * q.height > r.width * r.height * .7 && filled(k); });
  }).map(e => ({ t: e.innerText.trim().replace(/\s+/g, " ").slice(0, 80), href: e.getAttribute("href") || "", inNav: !!e.closest("header,nav,[role=navigation]") })).filter(b => !/^(log ?in|sign ?in|login|ingresar|entrar|acceder|iniciar sesi[oó]n|men[uú]|search|buscar)\b/i.test(b.t));
  scrollTo(0, back); return out;
}

// height of a header that stays at the top while scrolling; 0 if there is none
export const fixedHeader = () => { let e = document.elementFromPoint(innerWidth / 2, 2); for (; e && e !== document.body; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) { const r = e.getBoundingClientRect(); return scrollY > 0 && r.top <= 2 && r.bottom < innerHeight * .3 ? Math.round(r.bottom) : 0; } return 0; };

// Texts over a photo, a video or a gradient: their background is only known by looking at the screen.
// prepareCapture hides every text without moving anything; nextCapture brings one to the screen and lists the ones that can be captured with it.
export function prepareCapture() {
  const s = window.__lpiSheet = new CSSStyleSheet();
  s.replaceSync("*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;transition:none!important;animation-play-state:paused!important;scroll-behavior:auto!important;pointer-events:auto!important}");
  for (const x of window.__lpiPending) { x.alpha = 1; for (let n = x.e; n; n = n.parentElement) { const c = getComputedStyle(n); x.alpha *= +c.opacity; if (c.mixBlendMode !== "normal") x.done = true; } }
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, s];
}
export async function nextCapture() {
  const target = window.__lpiPending.find(x => !x.done); if (!target) return null;
  target.done = true; target.e.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const W = document.documentElement.clientWidth, H = innerHeight, out = [];
  for (const x of window.__lpiPending) {
    if (x.done && x !== target) continue;
    const g = document.createRange(); g.selectNodeContents(x.node);
    const r = [...g.getClientRects()].filter(q => q.width > 1 && q.height > 1 && q.left >= 0 && q.right <= W + 1 && q.top >= 0 && q.bottom <= H); if (!r.length) continue;
    const stack = document.elementsFromPoint(r[0].left + Math.min(r[0].width / 2, 60), r[0].top + r[0].height / 2), i = stack.findIndex(n => n === x.e || x.e.contains(n)); if (i < 0) continue;
    if (stack.slice(0, i).some(n => { const s = getComputedStyle(n); return /^(IMG|VIDEO|CANVAS|IFRAME)$/.test(n.tagName) || s.backgroundImage !== "none" || !/, 0\)$|^transparent$/.test(s.backgroundColor); })) continue; // something covers it
    x.done = true; out.push({ i: x.i, color: [...x.color.slice(0, 3), x.color[3] * x.alpha], rects: r.slice(0, 6).map(q => [q.left, q.top, q.width, q.height]) });
  }
  return out;
}
export function endCapture() { document.adoptedStyleSheets = document.adoptedStyleSheets.filter(x => x !== window.__lpiSheet); delete window.__lpiPending; scrollTo(0, 0); }

// Runs in an empty tab: the contrast of each text with the pixels behind it. The palest tenth decides, so one bright dot does not.
export async function contrastInImage(base64, items, width) {
  const image = await createImageBitmap(new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))])), k = image.width / width;
  const g = new OffscreenCanvas(image.width, image.height).getContext("2d", { willReadFrequently: true }); g.drawImage(image, 0, 0);
  const light = (r, y, b) => { const [p, q, s] = [r, y, b].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * p + .7152 * q + .0722 * s; };
  return items.map(({ i, color: [r, y, b, a], rects }) => {
    const all = [];
    for (const [left, top, w, h] of rects) {
      const p = g.getImageData(Math.round(left * k), Math.round(top * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))).data, step = Math.max(1, Math.floor(p.length / 4 / 1500));
      for (let n = 0; n < p.length; n += 4 * step) { const back = light(p[n], p[n + 1], p[n + 2]), front = light(r * a + p[n] * (1 - a), y * a + p[n + 1] * (1 - a), b * a + p[n + 2] * (1 - a)); all.push((Math.max(back, front) + .05) / (Math.min(back, front) + .05)); }
    }
    all.sort((m, n) => m - n); return [i, +all[Math.floor(all.length / 10)].toFixed(2), +all[Math.floor(all.length / 2)].toFixed(2)];
  });
}

// Text that gets cut inside a box of fixed height. With "grow", the small texts written in px are doubled too, as phones do when someone asks for larger text.
export function cutOff(grow) {
  const all = [...document.querySelectorAll("body *")].filter(e => !e.closest("svg,[aria-hidden=true]") && e.checkVisibility?.());
  if (grow) { const sizes = all.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())).map(e => [e, parseFloat(getComputedStyle(e).fontSize)]); for (const [e, px] of sizes) if (px === e.__lpiPx && px < 20) e.style.setProperty("font-size", px * 2 + "px", "important"); }
  else for (const e of all) e.__lpiPx = parseFloat(getComputedStyle(e).fontSize);
  const out = [];
  for (const e of all) {
    const s = getComputedStyle(e), cut = /hidden|clip/.test(s.overflowY) && e.clientHeight > 12 && e.clientWidth > 12 && e.scrollHeight > e.clientHeight + 6 && e.innerText?.trim();
    if (!grow) { e.__lpiCut = !!cut; continue; }
    if (!cut || e.__lpiCut) continue; e.scrollTop = 0; // measuring other things may have scrolled what is inside
    // Only if a text really ends below the edge: decoration that sticks out does not count.
    const edge = e.getBoundingClientRect().bottom, w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let lost = "";
    while (!lost && w.nextNode()) if (w.currentNode.data.trim()) { const p = w.currentNode.parentElement; if (p.closest("[aria-hidden=true]") || !p.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; const g = document.createRange(); g.selectNodeContents(w.currentNode); if (g.getBoundingClientRect().bottom > edge + 6 && g.getBoundingClientRect().height > 0) lost = w.currentNode.data.trim().replace(/\s+/g, " "); }
    if (lost && !out.some(x => x.t === lost.slice(0, 50))) out.push({ at: window.__lpiAt?.(e) || e.tagName.toLowerCase(), t: lost.slice(0, 50) });
  }
  return out;
}
