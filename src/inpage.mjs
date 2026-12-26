// Functions that run INSIDE the page. Each one is sent as text, so it cannot use anything from outside.

export const OBSERVE = `(() => {
  const o = window.__lpi = { lcp: 0, lcpElement: "", lcpUrl: "", cls: 0, longTasks: [] };
  const watch = (type, f) => { try { new PerformanceObserver(l => l.getEntries().forEach(f)).observe({ type, buffered: true }); } catch {} };
  watch("largest-contentful-paint", e => { o.lcp = e.startTime; o.lcpUrl = e.url; const n = e.element; o.lcpElement = n ? n.tagName.toLowerCase() + " " + e.url.split("/").pop().slice(0, 60) : e.url; if (n && !e.url) { const t = (n.textContent || "").trim().replace(/\\s+/g, " "); o.lcpElement = "the text “" + (t.length > 60 ? t.slice(0, 60).replace(/ [^ ]*$/, "") + "…" : t) + "”"; } });
  let v = 0, start = 0, last = 0;
  watch("layout-shift", e => { if (e.hadRecentInput) return; if (e.startTime - last > 1000 || e.startTime - start > 5000) { v = 0; start = e.startTime; } last = e.startTime; v += e.value; o.cls = Math.max(o.cls, v); });
  watch("longtask", e => o.longTasks.push([e.startTime, e.duration]));
})()`;

// Looking up the address depends on whoever measures, not on the site, so it is taken off.
export function speed() {
  const n = performance.getEntriesByType("navigation")[0], fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime || 0, o = window.__lpi;
  const blocking = o.longTasks.filter(([t, d]) => t + d > fcp).reduce((s, [, d]) => s + Math.max(0, d - 50), 0);
  return { lcp: Math.max(0, o.lcp - (n.domainLookupEnd - n.domainLookupStart)), lcpElement: o.lcpElement, lcpUrl: o.lcpUrl, cls: o.cls, blocking, fcp, ttfb: n.responseStart - n.requestStart, renderBlocking: performance.getEntriesByType("resource").filter(r => r.renderBlockingStatus === "blocking").map(r => r.name) };
}

export async function scrollThrough() { // goes down the page so deferred content loads and animations appear
  document.documentElement.style.scrollBehavior = "auto";
  document.querySelectorAll("img[loading=lazy]").forEach(i => { i.loading = "eager"; });
  for (let y = 0; y < document.documentElement.scrollHeight && y < 40000; y += innerHeight * .7) { scrollTo(0, y); await new Promise(r => setTimeout(r, 90)); }
  await new Promise(r => setTimeout(r, 700)); scrollTo(0, 0); await new Promise(r => setTimeout(r, 250));
}

export function read(ctaText) {
  const clean = s => (s || "").replace(/\s+/g, " ").trim();
  const visible = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (!e.checkVisibility || e.checkVisibility({ visibilityProperty: true, opacityProperty: true })); };
  const name = e => clean(e.getAttribute("aria-label") || e.innerText || e.querySelector("img[alt]")?.alt || e.title || e.value);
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
    const color = rgb(s.color), px = parseFloat(s.fontSize), large = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700);
    pending.push([e, walker.currentNode, color]);
    texts.push({ t: t.slice(0, 90), n: t.length, px, family: s.fontFamily.split(",")[0].replace(/["']/g, ""), y: r.top + scrollY, link: !!e.closest("a,button"), disabled: !!e.closest("[disabled],[aria-disabled=true]"), contrast: null, minimum: large ? 3 : 4.5 });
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
    return { t: t.slice(0, 80), href: e.getAttribute("href") || "", x: r.left, y: r.top + scrollY, w: r.width, h: r.height, solid: solid || s.backgroundImage !== "none", border, inNav: !!e.closest("header,nav,dialog,[role=navigation]"), status: e.hasAttribute("aria-pressed"), fixed: fixed(e), emphasis: (() => { const f = ownBackground(e.parentElement); return c && c[3] > .5 && f ? contrast(blend(c, f), f) : 1; })() };
  }).filter(b => b.t && b.h >= 28 && (b.solid || b.border) && !b.status);
  const requested = ctaText && buttons.find(b => b.t.toLowerCase().includes(ctaText.toLowerCase()));
  const weight = b => b.w * b.h * (b.solid ? 1 + Math.min(b.emphasis, 6) / 2 : 1) * (b.inNav ? .2 : 1);
  const onScreen = buttons.filter(b => !b.fixed && b.y + b.h <= H).sort((a, b) => weight(b) - weight(a));
  const primary = requested || onScreen[0] || buttons.filter(b => !b.inNav && !b.fixed).sort((a, b) => a.y - b.y)[0] || null;

  // hard-to-tap elements: under 24 px with another one nearby (WCAG 2.2, 2.5.8); links inside a sentence are excluded
  const boxes = interactive.filter(e => !e.closest("dialog:not([open]),[inert],[aria-hidden=true]")).map(e => ({ e, r: e.getBoundingClientRect() }));
  const inSentence = e => { const p = e.parentElement; return e.tagName === "A" && getComputedStyle(e).display === "inline" && clean(p.innerText).length > clean(e.innerText).length + 12; };
  const smallTargets = boxes.filter(({ e, r }) => (r.width < 24 || r.height < 24) && !inSentence(e) && boxes.some(({ e: o, r: q }) => o !== e && !o.contains(e) && !e.contains(o) && Math.hypot((r.left + r.right - q.left - q.right) / 2, (r.top + r.bottom - q.top - q.bottom) / 2) < 24)).map(({ e, r }) => `${name(e).slice(0, 40) || "a dot or icon without text"} (${Math.round(r.width)}×${Math.round(r.height)} px)`);

  const overflow = document.documentElement.scrollWidth - W;
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  pending.slice(0, 700).forEach(([e, node, color], i) => { if (!color || !color[3] || getComputedStyle(e).webkitBackgroundClip === "text") return; const b = background(e, node); if (!b) return; const c = +contrast(blend(color, b), b).toFixed(2); texts[i].contrast = c < 1.3 ? null : c; });
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter(x => x !== sheet); scrollTo(0, 0);
  const paragraphs = [...document.querySelectorAll("p,li,dd")].filter(e => visible(e) && !e.querySelector("p,li,ul,div")).map(e => { const s = getComputedStyle(e), t = clean(e.innerText), lh = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.3, r = e.getBoundingClientRect(); return { t: t.slice(0, 90), words: t.split(" ").length, perLine: t.length > 120 && !e.closest("footer") ? Math.round(t.length / Math.max(1, Math.round(r.height / lh))) : 0 }; });
  const fields = [...document.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]),select,textarea")].map(e => ({ type: e.type, name: e.name || e.id, label: !!(e.labels?.length || e.getAttribute("aria-label") || e.getAttribute("aria-labelledby")), auto: e.autocomplete, px: parseFloat(getComputedStyle(e).fontSize), visible: visible(e) && !e.closest("[aria-hidden=true]") && e.getBoundingClientRect().right + scrollX > 0 })); // without the hidden fields that trap bots
  const meta = n => document.querySelector(`meta[name="${n}" i],meta[property="${n}" i]`)?.content ?? null;
  const nav = [...document.querySelectorAll("header a[href],nav a[href],[role=navigation] a[href]")];
  return {
    url: location.href, W, H, height, overflow, overflowing: overflow > 1 ? [...document.querySelectorAll("body *")].filter(e => visible(e) && e.getBoundingClientRect().right > W + 1).map(e => clean(e.innerText).slice(0, 40)).map((t, i, a) => t ? `“${t}”` : "an element without text").filter((t, i, a) => a.indexOf(t) === i).slice(0, 5) : [],
    title: document.title, language: document.documentElement.lang, meta: Object.fromEntries(["description", "viewport", "robots", "og:title", "og:description", "og:image", "og:image:alt", "twitter:card"].map(n => [n, meta(n)])),
    canonical: [...document.querySelectorAll("link[rel=canonical]")].map(l => l.getAttribute("href")), hreflang: [...document.querySelectorAll("link[rel=alternate][hreflang]")].map(l => [l.hreflang, l.href]),
    jsonld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent),
    headings: [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(h => [+h.tagName[1], clean(h.textContent).slice(0, 140)]),
    h1Px, largestOther: others.sort((a, b) => b.px - a.px)[0] || null, texts, words: clean(document.body.innerText).split(" ").length, text: document.body.innerText, fullText: (() => { const c = document.body.cloneNode(true); c.querySelectorAll("script,style,noscript,template,svg").forEach(n => n.remove()); return clean([...function* f(n) { for (const k of n.childNodes) k.nodeType === 3 ? yield k.data : yield* f(k); }(c)].join(" ")); })(),
    firstScreen: texts.filter(x => x.y < H).map(x => x.t).join(" | "), primary, primaryVisible: !!primary && primary.y + primary.h <= H, buttons: buttons.slice(0, 40), smallTargets,
    paragraphs, fields, forms: document.forms.length,
    brokenAnchors: [...document.querySelectorAll('a[href^="#"]')].filter(a => a.hash.length > 1 && a.hash !== "#top" && !document.getElementById(decodeURIComponent(a.hash.slice(1)))).map(a => `${name(a) || "link"} → ${a.hash}`),
    links: [...new Map([...document.querySelectorAll("a[href]")].map(a => [a.href, name(a) || clean(a.textContent)])).entries()],
    linkTexts: [...document.querySelectorAll("a[href]")].map(name).filter(Boolean),
    images: [...document.images].map(i => ({ src: i.currentSrc || i.src, alt: i.getAttribute("alt"), hidden: i.closest("[aria-hidden=true]") !== null, visible: visible(i), w: Math.round(i.getBoundingClientRect().width), natural: i.naturalWidth, h: Math.round(i.getBoundingClientRect().height) })),
    navVisible: nav.filter(visible).length, navTotal: nav.length,
  };
}

export function covered() { // how much of the screen is covered by something fixed that is not the header
  let n = 0, t = 0, what = "";
  for (let x = 1; x < 10; x++) for (let y = 1; y < 20; y++) {
    t++; for (let e = document.elementFromPoint(innerWidth * x / 10, innerHeight * y / 20); e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === "fixed" || e.matches("dialog[open],[aria-modal=true]")) { if (!e.matches("header,nav") && !e.querySelector("header,nav")) { n++; what ||= (e.innerText || "").trim().replace(/\s+/g, " ").slice(0, 60); } break; }
  }
  return { area: n / t, what };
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
  return { t: (e.getAttribute("aria-label") || e.innerText || e.tagName).trim().slice(0, 40), visible: focused !== blurred };
}

export function animations() {
  const isVisible = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.top < innerHeight && r.bottom > 0 && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }); };
  return document.getAnimations().filter(a => a.playState === "running" && a.effect?.getComputedTiming().iterations === Infinity && isVisible(a.effect.target)).map(a => a.animationName || (a.effect.target.innerText || "").trim().slice(0, 40) || "an element without text").filter((x, i, l) => l.indexOf(x) === i).slice(0, 5);
}

// height of a header that stays at the top while scrolling; 0 if there is none
export const fixedHeader = () => { let e = document.elementFromPoint(innerWidth / 2, 2); for (; e && e !== document.body; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) { const r = e.getBoundingClientRect(); return scrollY > 0 && r.top <= 2 && r.bottom < innerHeight * .3 ? Math.round(r.bottom) : 0; } return 0; };
