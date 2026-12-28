// Saves a page from its address as a folder that opens on this computer, so that the changes can be made in a copy.
// A simple page is kept as its server sends it, with its code. One that a framework builds in the browser is saved as people see it, without code: it would undo the changes.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { openBrowser, wait } from "./browser.mjs";
import { asReached, scrollThrough, uncover } from "./inpage.mjs";
import { serve } from "./files.mjs";
import { player, record } from "./moves.mjs";
import { same } from "./same.mjs";
const FRAMEWORK = /__NEXT_DATA__|__next_f|__NUXT|data-reactroot|data-server-rendered|ng-version|___gatsby|__remixContext|__sveltekit|astro-island|data-hk=|q:container|__framer/;
const KEEP = /^(Stylesheet|Image|Font|Media)$/, MAX = 8e6;

const SCREENS = { computer: { width: 1440, height: 900 }, phone: { width: 390, height: 844, mobile: true }, tablet: { width: 1024, height: 900 } };

export async function capture(url, dir, { language = "en-US,en;q=0.9", sheets = "" } = {}) {
  const files = join(dir, "files"); mkdirSync(files, { recursive: true }); const nav = await openBrowser(), map = new Map(), styles = [];
  try {
    const visit = async screen => {
      const t = await nav.newTab({ ...SCREENS[screen], language }); await t.goTo(url); await wait(1500);
      await t.evaluate(uncover); await t.evaluate(() => { window.__lazy = [...document.querySelectorAll("img[loading=lazy]")]; }); await t.evaluate(asReached, true); let moves = null; if (screen !== "tablet") try { moves = await record(t, SCREENS[screen]); } catch { /* it is saved still */ } await t.evaluate(scrollThrough); await t.evaluate(uncover); if (screen === "tablet") return { t }; const lost = await t.evaluate(asReached);
      const base = await t.evaluate(() => document.baseURI), here = await t.evaluate(() => location.href.split("#")[0]);
      const seen = new Map(); for (const { method, params: p } of t.events) { if (method === "Network.responseReceived") seen.set(p.requestId, { id: p.requestId, type: p.type, url: p.response.url, status: p.response.status }); if (method === "Network.loadingFinished" && seen.has(p.requestId)) Object.assign(seen.get(p.requestId), { done: true, bytes: p.encodedDataLength }); }
      const body = async x => { const b = await t.cdp("Network.getResponseBody", { requestId: x.id }).catch(() => null); return b && Buffer.from(b.body, b.base64Encoded ? "base64" : "utf8"); }, all = [...seen.values()];
      return { t, base, here, all, body, lost, moves };
    };
    const keep = async ({ all, body }, scripts) => {
      for (const x of all.filter(x => x.done && x.status === 200 && /^https?:/.test(x.url) && (x.bytes || 0) < MAX && (KEEP.test(x.type) || (scripts && x.type === "Script")))) {
        if (map.has(x.url)) continue; const b = await body(x); if (!b?.length || map.has(x.url)) continue;
        const name = nameFor(x); map.set(x.url, name); if (x.type === "Stylesheet") styles.push([x.url, name, b.toString("utf8")]); else writeFileSync(join(files, name), b);
      }
    };
    const v = await visit("computer"), doc = v.all.findLast(x => x.type === "Document" && x.url.split("#")[0] === v.here), raw = doc && (await v.body(doc))?.toString("utf8");
    // Simple: what people read is already in what the server sends, and no framework will build it again.
    const simple = !!raw && !FRAMEWORK.test(raw) && await v.t.evaluate(sent, raw) >= .95; await keep(v, simple);
    const saved = simple ? { html: raw, scripts: 0 } : await v.t.evaluate(asSeen), small = name => { const b = join(files, name); return /\.svg$/i.test(name) && existsSync(b) && statSync(b).size < 12e3 ? `data:image/svg+xml;base64,${readFileSync(b).toString("base64")}` : ""; }; let phone = false, tablet = true, lost = simple ? [] : v.lost;
    // Videos arrive in pieces, so they are asked for again, whole.
    const films = async x => { for (const u of await x.t.evaluate(() => [...document.querySelectorAll("video")].flatMap(v => [v.currentSrc || v.src, v.poster]).filter(u => /^https?:/.test(u)))) { if (map.has(u) || map.size > 400) continue; try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }), b = r.ok && Buffer.from(await r.arrayBuffer()); if (!b?.length || b.length > 4 * MAX) continue; const name = nameFor({ url: u, type: "Media" }); writeFileSync(join(files, name), b); map.set(u, name); } catch { /* it stays at its address */ } } };
    // The movement goes in a file of its own, after the page.
    const moving = (html, x, name) => { const m = x.moves; if (simple || !m || !(m.tracks.length || m.videos.length || m.tabs.length)) return html; for (const t of [...m.tracks, ...m.tabs.flatMap(g => g.sets)]) t.k.forEach((k, i) => { if (k[0] === ":") for (const s of t.s) { const l = Array.isArray(s[1]) ? s[1] : s; if (/url\(/.test(l[i] || "")) l[i] = inCss(l[i], x.base, map, "files/"); } }); for (const g of m.tabs) for (const p of g.parts) p.h = p.h.map(h => h && inHtml(h.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/\son\w+="[^"]*"/gi, ""), x.base, x.here, map, true, small)); writeFileSync(join(files, name), `// What the site moves, written down by the program. Your site does it with its own code.\n(${player})(${JSON.stringify(m)});\n`); return html.replace(/<\/body>(?![\s\S]*<\/body>)/i, () => `<script src="files/${name}"></script></body>`); };
    if (!simple) { await films(v); // Many of these pages are built differently on a phone. If it is not the same page, that version is saved too.
      const [p, between] = await Promise.all([visit("phone"), visit("tablet").then(x => x.t.evaluate(asSeen)).catch(() => null)]), other = await p.t.evaluate(asSeen), bare = s => s.replace(/\sdata-lpi="\d+"/g, "").replace(/\s(?:style|srcset|src|sizes|id|aria-\w+|data-[\w-]+)="[^"]*"/gi, "");
      // Between a phone and a computer, some sites build a third page, which is in neither of the two.
      tablet = !between || alike(bare(saved.html), bare(between.html)) >= .97;
      if (alike(saved.html.replace(/\sdata-lpi="\d+"/g, ""), other.html.replace(/\sdata-lpi="\d+"/g, "")) < .99) { phone = true; lost = [...new Set([...lost, ...p.lost])]; await keep(p, false); await films(p); writeFileSync(join(dir, "phone.html"), moving(inHtml(other.html, p.base, p.here, map, true, small), p, "moves-phone.js")); }
    }
    writeFileSync(join(dir, "index.html"), moving(inHtml(saved.html, v.base, v.here, map, !simple, small), v, "moves.js")); for (const [from, name, css] of styles) writeFileSync(join(files, name), inCss(css, from, map, ""));
    // The copy next to the site: if it is not the same, whoever compares with it has to know.
    const like = []; if (sheets) { mkdirSync(sheets, { recursive: true }); const w = await serve(dir, phone && "phone.html"); try { like.push(...await Promise.all(["computer", "phone"].map(async k => ({ screen: k, sheet: join(sheets, `today-${k}.jpg`), ...await same(() => nav.newTab({ ...SCREENS[k], language }), url, w.url, SCREENS[k], join(sheets, `today-${k}.jpg`)) })))); } catch { /* the site did not open again */ } finally { w.close(); } }
    return { like, url: v.here, simple, phone, tablet, lost: lost.slice(0, 6), moves: (v.moves?.tracks.length || 0) + (v.moves?.videos.length || 0), scripts: saved.scripts, files: map.size };
  } finally { await nav.close(); }
}
// How much of one page is in the other, tag by tag.
function alike(a, b) {
  const count = s => { const m = new Map(); for (const t of s.match(/<[a-z][^>]*>/gi) || []) m.set(t, (m.get(t) || 0) + 1); return m; }, x = count(a), y = count(b); let both = 0, total = 0;
  for (const [t, n] of x) { both += Math.min(n, y.get(t) || 0); total += n; } for (const [t, n] of y) total += Math.max(0, n - (x.get(t) || 0)); return total ? both / total : 1;
}

const EXTENSION = { Stylesheet: "css", Script: "js", Font: "woff2" };
export function nameFor({ url, type }) {
  const last = decode(new URL(url).pathname.split("/").pop() || "file").replace(/[^\w.-]+/g, "-").slice(-50), dot = last.match(/\.[a-z0-9]{2,5}$/i)?.[0] || "", ext = EXTENSION[type] && !(type === "Font" && dot) ? "." + EXTENSION[type] : dot;
  return `${last.slice(0, dot ? -dot.length : undefined).replace(/^[.-]+/, "") || "file"}-${createHash("sha1").update(url).digest("hex").slice(0, 6)}${ext}`;
}
const decode = s => { try { return decodeURIComponent(s); } catch { return s; } };
// Points an address at the saved file or, if it was not saved, at the full address of the site.
const point = (u, base, map, folder) => { if (!u || /^(#|data:|blob:|mailto:|tel:|javascript:|about:)/i.test(u)) return u; try { const x = new URL(u, base), k = x.href.split("#")[0], hash = x.hash; return map.has(k) ? folder + map.get(k) + hash : x.href; } catch { return u; } };
export const inCss = (css, base, map, folder) => css.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)'"\s]*))\s*\)/gi, (m, a, b, c) => `url("${point(a ?? b ?? c, base, map, folder)}")`).replace(/@import\s+(?:"([^"]+)"|'([^']+)')/gi, (m, a, b) => `@import "${point(a ?? b, base, map, folder)}"`);
// "only": if one of the sizes of an image was saved, the others are left out, so that the copy does not depend on the site.
// "small": a drawing kept in a variable (--icon: url(…)) is looked for from the file that uses it, not from the page, so it goes written inside.
export function inHtml(html, base, here, map, only = false, small = () => "") {
  const vars = css => css.replace(/(--[\w-]+\s*:\s*)url\("files\/([^"]+)"\)/g, (m, k, name) => { const d = small(name); return d ? `${k}url("${d}")` : m; });
  const amp = s => s.replace(/&amp;/g, "&"), out = s => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;"), to = u => { const p = point(amp(u).trim(), base, map, "files/"); return p.startsWith(here + "#") ? p.slice(here.length) : p; };
  const set = v => { const all = amp(v).split(/,\s+|,(?=https?:|\/)/).map(c => { const [u, ...size] = c.trim().split(/\s+/); return [to(u), ...size].join(" "); }), here = all.filter(c => c.startsWith("files/")); return (only && here.length ? here : all).join(", "); };
  const tag = t => t.replace(/(\s)(src|href|poster|action|srcset|imagesrcset|style)(\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/gi, (m, sp, k, eq, a, b, c) => { const v = a ?? b ?? c, n = k.toLowerCase(); return `${sp}${k}${eq}"${n === "style" ? vars(inCss(v.replace(/&quot;/g, "'"), base, map, "files/")).replace(/"/g, "'") : out(n.endsWith("srcset") ? set(v) : to(v))}"`; }).replace(/\sintegrity\s*=\s*(?:"[^"]*"|'[^']*')/i, "");
  return html.replace(/<!--[\s\S]*?-->|(<script\b[^>]*>)([\s\S]*?<\/script>)|(<style\b[^>]*>)([\s\S]*?)(<\/style>)|<base\b[^>]*>|<[a-z](?:"[^"]*"|'[^']*'|[^>"'])*>/gi, (m, s, code, st, css, end) => s ? tag(s) + code : st ? st + vars(inCss(css, base, map, "files/")) + end : /^<base/i.test(m) || m.startsWith("<!--") ? (m.startsWith("<!--") ? m : "") : tag(m));
}

// Runs inside the page: how much of what people read was already in what the server sent.
function sent(raw) {
  // Text by text: in a page without spaces between its tags, two neighbours would look like one word.
  const words = d => { const w = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT), out = []; while (w.nextNode()) if (!w.currentNode.parentElement?.closest("script,style,template,noscript")) out.push(...(w.currentNode.data.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [])); return out; };
  const had = new Set(words(new DOMParser().parseFromString(raw, "text/html"))), now = words(document); return now.length ? now.filter(w => had.has(w)).length / now.length : 0;
}
// Runs inside the page: the page as it is now, with its styles written down and without its code.
function asSeen() {
  document.documentElement.style.removeProperty("scroll-behavior");
  // A notice that was open leaves the page locked: without scroll, or with an empty strip at the side.
  for (const e of [document.documentElement, document.body]) if (/overflow/.test(e.getAttribute("style") || "")) { for (const k of ["overflow", "overflow-x", "overflow-y", "height", "position", "top", "left", "right", "width", "padding-right", "margin-right", "scrollbar-gutter", "touch-action"]) e.style.removeProperty(k); if (/hidden|clip/.test(getComputedStyle(e).overflowY)) e.style.setProperty("overflow", "visible", "important"); }
   (window.__lazy || []).forEach(i => { i.loading = "lazy"; }); let scripts = 0; const roots = [];
  const sheet = s => { try { return [...s.cssRules].map(r => r.cssText).join("\n"); } catch { return ""; } };
  const clean = root => {
    roots.push(root); for (const e of [...root.querySelectorAll("*")]) if (e.shadowRoot) clean(e.shadowRoot);
    for (const s of root.querySelectorAll("style")) if (!s.textContent.trim() && s.sheet) s.textContent = sheet(s.sheet);
    for (const s of root.adoptedStyleSheets || []) { const e = document.createElement("style"); e.textContent = sheet(s); (root.head || root).append(e); }
    for (const c of root.querySelectorAll("canvas")) try { const i = document.createElement("img"); i.src = c.toDataURL(); i.alt = c.getAttribute("aria-label") || ""; i.className = c.className; i.style.cssText = c.style.cssText; const r = c.getBoundingClientRect(); i.style.width = r.width + "px"; i.style.height = r.height + "px"; c.replaceWith(i); } catch { /* the browser protects it: it stays empty */ }
    for (const e of root.querySelectorAll("script")) if (e.type !== "application/ld+json") { scripts++; e.remove(); }
    // Invisible images and frames only count visits: they do not belong in a copy.
    for (const e of root.querySelectorAll("img,iframe")) { const r = e.getBoundingClientRect(); if ((r.width < 2 || r.height < 2) && (e.tagName === "IFRAME" || (e.complete && e.naturalWidth < 2)) && !(e.getAttribute("src") || "").startsWith("data:")) e.remove(); }
    root.querySelectorAll('noscript,link[rel=modulepreload],link[rel=preload][as=script],link[rel=prefetch],meta[http-equiv="Content-Security-Policy" i]').forEach(e => e.remove());
    for (const e of root.querySelectorAll("*")) for (const a of [...e.attributes]) if (/^on/i.test(a.name)) e.removeAttribute(a.name);
  };
  clean(document); const open = document.documentElement.cloneNode(false).outerHTML.replace(/<\/html>$/i, "");
  return { scripts, html: `<!DOCTYPE html>\n${open}${document.documentElement.getHTML({ shadowRoots: roots.filter(r => r !== document) })}\n</html>\n` };
}
