// Exactly where each measured problem is: every file and every element. The report stays short; this goes in the text that is copied, for whoever edits the page.
import { fileName } from "./network.mjs";
import { wrongKeyboard, emptyAlt } from "./words.mjs";
const MAX = 20, kb = b => b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.round(b / 1024) + " KB", cut = (t, n = 50) => t.length > n ? t.slice(0, n) + "…" : t;
// Files of the site by their path, which is how they are found in the project. Never what comes after the question mark.
const file = (u, d) => { try { let x = new URL(u, d.url); const inner = x.pathname.includes("/_next/image") && x.searchParams.get("url"); if (inner) x = new URL(inner, x); return /^data:/.test(u) ? "an image written inside the page" : x.origin === new URL(d.url).origin ? x.pathname : x.host + x.pathname; } catch { return fileName(u); } };
// Elements that share a selector are one line, because they are fixed in one place.
const group = (items, say) => { const m = new Map(); for (const x of items) { const k = `${x.at}|${say(x)}`; m.get(k)?.push(x) || m.set(k, [x]); } return [...m.values()].sort((a, b) => b.length - a.length).map(g => { const t = [...new Set(g.map(x => x.t).filter(Boolean))]; return `\`${g[0].at}\` ${say(g[0])}${t.length ? `: “${cut(t[0])}”${t.length > 1 ? ` and ${t.length - 1} more` : ""}` : g.length > 1 ? ` ×${g.length}` : ""}`; }); };

const WHERE = {
  "copy-paragraphs": d => d.desktop.paragraphs.filter(p => p.words > 70).map(p => `\`${p.at}\` ${p.words} words: “${cut(p.t)}”`),
  "attention-headline": d => [d.desktop, d.mobile].flatMap((r, i) => r.largestOther ? [`${i ? "Phone" : "Desktop"}: the headline is ${Math.round(r.h1Px)} px and \`${r.largestOther.at}\` is ${Math.round(r.largestOther.px)} px`] : []),
  "attention-cta-visible": d => [["Phone", d.main?.mobile], ["Desktop", d.main?.desktop]].flatMap(([s, b]) => b?.at ? [`${s}: \`${b.at}\` “${b.t}”`] : []),
  "design-type-scale": d => [...new Map(d.desktop.texts.map(x => [Math.round(x.px), x])).entries()].sort((a, b) => a[0] - b[0]).map(([px, x]) => `${px} px: \`${x.at}\``),
  "design-typefaces": d => [...new Map(d.desktop.texts.map(x => [x.family, x])).values()].map(x => `${x.family}: \`${x.at}\``),
  "design-line-length": d => d.desktop.paragraphs.filter(p => p.perLine > 80).map(p => `\`${p.at}\` about ${p.perLine} characters a line: “${cut(p.t)}”`),
  "conversion-form": d => d.desktop.fields.filter(f => f.visible).map(f => `\`${f.at}\`${f.name ? ` (${f.name})` : ""}${f.label ? "" : ": no label"}`),
  "conversion-anchors": d => d.desktop.brokenAnchors,
  "mobile-overflow": d => (d.mobile.overflow > 1 ? d.mobile : d.narrow).overflowingAt?.map(a => `\`${a}\``),
  "mobile-tap-targets": d => group(d.mobile.smallTargetsAt || [], x => `${x.w}×${x.h} px`),
  "mobile-text-size": d => { const x = d.mobile.texts, tiny = x.filter(t => t.px < 12); return group([...tiny, ...x.filter(t => t.n > 60 && t.px < 14 && t.px >= 12)], t => `${+t.px.toFixed(1)} px`); },
  "mobile-keyboard": d => d.mobile.fields.filter(f => f.visible && wrongKeyboard(f)).map(f => `\`${f.at}\` (${f.name}) has type="${f.type}"`),
  "speed-lcp": d => [d.speed.lcpUrl && `The main image: ${file(d.speed.lcpUrl, d)}`],
  "speed-blocking": d => (d.speed.scripts || []).filter(x => x.ms >= 50).map(x => `${x.url ? file(x.url, d) : x.name}: ${Math.round(x.ms)} ms`),
  "speed-weight": d => Object.entries(d.bytesByFile).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([u, b]) => `${file(u, d)}: ${kb(b)}`),
  "speed-images": d => { const v = new Map(); for (const i of d.images) if (!((v.get(i.src)?.w || 0) >= i.w)) v.set(i.src, i); return [...v.values()].filter(i => !i.zoomable && i.w > 0 && i.natural > i.w * 2.5 && (d.bytesByFile[i.src] || 0) > 80 * 1024).map(i => `${file(i.src, d)}: ${i.natural} px wide, shown at ${i.w}, ${kb(d.bytesByFile[i.src])}. ${i.w * 2} px is enough`); },
  "speed-cache": d => d.staticFiles.filter(f => !(+(f.cache.match(/max-age=(\d+)/)?.[1] || 0) >= 604800)).map(f => `${file(f.url, d)}: ${f.cache || "no Cache-Control"}`),
  "speed-render-blocking": d => d.speed.renderBlocking.map(u => file(u, d)),
  "seo-headings": d => { const h = d.desktop.headings; return h.flatMap(([k, t], i) => (k === 1 && h.filter(([x]) => x === 1).length > 1) || (i && k > h[i - 1][0] + 1) ? [`H${k} “${cut(t)}”${i ? `, after H${h[i - 1][0]} “${cut(h[i - 1][1], 30)}”` : ""}`] : []); },
  "robots-links": d => d.desktop.genericLinks,
  "accessibility-contrast": d => { const low = new Map(); for (const x of [...d.desktop.texts, ...d.mobile.texts]) if (!x.disabled && x.contrast !== null && x.contrast < x.minimum && !(low.get(x.t)?.contrast <= x.contrast)) low.set(x.t, x); return group([...low.values()], x => `${x.contrast}:1${x.color ? `, text ${x.color}` : ""}${x.overImage ? " over an image or gradient" : ""}, needs ${x.minimum}:1`); },
  "accessibility-names": d => d.unnamedAt,
  "accessibility-keyboard": d => group(d.focus.filter(f => !f.visible && f.at), () => "shows no change when active"),
  "accessibility-alt-text": d => d.desktop.images.filter(i => !i.hidden && ((i.alt === null && i.w > 3) || emptyAlt(i.alt))).map(i => `${file(i.src, d)} in \`${i.at}\``),
  "accessibility-large-text": d => [...(d.largeText.overflowingAt || []).map(a => `\`${a}\``), ...(d.largeText.cut || []).map(x => `\`${x.at}\` cuts “${cut(x.t)}”`)],
  "technical-resources": d => [...d.images.filter(i => i.broken).map(i => file(i.src, d)), ...d.failed, ...d.thirdParty],
  "technical-links": d => d.links.broken.map(r => `“${cut(r.text || "no text")}” → ${file(r.url, d)} (${r.status || r.error})`),
};
// One list per point that did not pass. A list that cannot be made is left out: it is a help, not a result.
export function places(d, results) {
  const out = {};
  for (const [id, f] of Object.entries(WHERE)) {
    if (!["improve", "fail"].includes(results[id]?.status)) continue;
    try { const all = [...new Set((f(d) || []).filter(Boolean).map(x => String(x).replace(/(https?:\/\/[^\s?]+)\?\S*/g, "$1")))]; if (all.length) out[id] = all.length > MAX ? [...all.slice(0, MAX), `and ${all.length - MAX} more`] : all; } catch { /* without a list */ }
  }
  return out;
}
