// The before and after of each change: opens the page, marks the place, applies the change in this browser only and captures both.
// The site is never touched. What cannot be seen, such as speed or headers, has no images.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { openBrowser, wait } from "./browser.mjs";
import { scrollThrough } from "./inpage.mjs";
const SCREENS = { phone: { width: 390, height: 844, mobile: true, crop: 390, max: 460 }, desktop: { width: 1440, height: 900, mobile: false, crop: 640, max: 480 } };
const text = v => String(v ?? "").trim();

// What to show for a change: a Google result, the written preview, or its own texts replaced on the page.
export function plan(change, page = {}) {
  const google = {}, rest = [];
  for (const x of change.texts) {
    const k = change.points.some(p => p.id === "seo-title") && (x.before ? x.before === page.title : /title/i.test(x.where)) ? "title" : change.points.some(p => p.id === "seo-description") && (x.before ? x.before === page.description : /description/i.test(x.where)) ? "description" : "";
    if (k) google[k] = x.after; else rest.push(x);
  }
  const p = change.preview || {}, edits = (Array.isArray(p.edits) ? p.edits : rest.filter(x => x.before).map(x => ({ find: x.before, text: x.after })))
    .map(e => Object.fromEntries(["find", "text", "add", "css", "moveBefore"].map(k => [k, text(e?.[k])]).concat([["remove", e?.remove === true]]))).filter(e => e.find);
  if (!Array.isArray(p.edits)) edits.splice(0, 99, ...edits.filter((e, i) => edits.findIndex(o => o.find === e.find) === i)); // the same words in two languages
  if (edits.length) return { screen: Object.hasOwn(SCREENS, p.screen) ? p.screen : "phone", edits, auto: !Array.isArray(p.edits) };
  return google.title || google.description ? { google: { today: { title: page.title || "", description: page.description || "" }, after: { title: google.title || page.title || "", description: google.description || page.description || "" } } } : null;
}

// The whole page on a phone, with the height at which each change goes. A change that cannot be seen there has no place.
async function takeMap(nav, shown, { url, folder, language }) {
  const t = await nav.newTab({ width: 390, height: 844, mobile: true, language, reduceMotion: true });
  try {
    await t.goTo(url); await t.evaluate(scrollThrough); await wait(300); const pins = [];
    for (const p of shown.filter(p => p?.edits)) {
      await t.evaluate(inPage, "find", p.edits); const at = await t.evaluate(() => { const e = window.__preview.found.find(Boolean); if (!e) return null; const r = e.getBoundingClientRect(); return r.right > 0 && r.left < innerWidth ? { y: Math.round(r.top + scrollY + Math.min(r.height, 60) / 2) } : null; });
      if (at) pins.push({ n: p.n, ...at });
    }
    const height = Math.min(16000, await t.evaluate(() => { scrollTo(0, 0); return document.documentElement.scrollHeight; })); await wait(200);
    const { data } = await t.cdp("Page.captureScreenshot", { format: "jpeg", quality: 60, captureBeyondViewport: true, clip: { x: 0, y: 0, width: 390, height, scale: .35 } });
    writeFileSync(join(folder, "map.jpg"), Buffer.from(data, "base64")); return { height, pins: pins.filter(p => p.y < height) };
  } finally { await t.close(); }
}

// Takes the images that are missing and returns, for each change, what the report shows. A failure never stops the report.
export async function previews(changes, { url, dir, language = "en-US,en;q=0.9", page }) {
  const folder = join(dir, "previews"), list = join(folder, "previews.json"), notes = [], old = existsSync(list) ? JSON.parse(readFileSync(list, "utf8")) : [];
  const shown = changes.map((c, i) => { const p = plan(c, page); return p && { ...p, key: JSON.stringify([url, p]), n: i + 1 }; });
  const missing = shown.filter(p => p?.edits && !old.some(o => o.n === p.n && o.key === p.key));
  const taken = old.filter(o => shown.some(p => p?.n === o.n && p.key === o.key));
  const mapFile = join(folder, "map.json"), mapKey = JSON.stringify([url, shown.map(p => p?.edits || 0)]), kept = existsSync(mapFile) ? JSON.parse(readFileSync(mapFile, "utf8")) : {}, visible = shown.some(p => p?.edits); let map = visible && kept.key === mapKey ? kept : null;
  if (missing.length || (visible && !map)) {
    mkdirSync(folder, { recursive: true }); let nav;
    try {
      nav = await openBrowser();
      // Two at a time: enough to be quick without loading the computer or the site.
      const next = async () => { for (let p; (p = missing.shift());) { try { taken.push(await take(nav, p, { url, folder, language })); } catch (e) { notes.push(`The preview of change ${p.n} could not be made: ${e.message.split("\n")[0].replace(/^Error: /, "")}`); } } };
      const mapping = async () => { if (visible && !map) try { map = { key: mapKey, ...await takeMap(nav, shown, { url, folder, language }) }; writeFileSync(mapFile, JSON.stringify(map)); } catch (e) { notes.push(`The map of the page could not be made: ${e.message.split("\n")[0]}`); } };
      await Promise.all([next(), mapping().then(next)]);
    } catch (e) { notes.push(`The previews could not be made: ${e.message}`); } finally { await nav?.close(); }
    writeFileSync(list, JSON.stringify(taken.sort((a, b) => a.n - b.n), null, 2));
  }
  // One that was not found, and is not the same place in another language, is a mistake in the quote.
  changes.forEach((c, i) => { const g = taken.find(o => o.n === i + 1 && o.key === shown[i]?.key)?.gone || []; for (const x of c.texts) if (g.includes(x.before) && !/\bin \p{Lu}\p{L}+$/u.test(x.where)) notes.push(`The preview of change ${i + 1} leaves out ${x.where}: “${x.before}” is not on the page like that.`); });
  return { notes: notes.sort(), map: map?.pins.length ? { file: join(folder, "map.jpg"), height: map.height, pins: map.pins } : null, shown: shown.map(p => { if (!p || p.google) return p; const t = taken.find(o => o.n === p.n && o.key === p.key); return t ? { screen: p.screen, today: join(folder, t.today), after: t.after && join(folder, t.after) } : null; }) };
}

async function take(nav, p, { url, folder, language }) {
  const s = SCREENS[p.screen], t = await nav.newTab({ ...s, language, reduceMotion: true });
  try {
    await t.goTo(url); await t.evaluate(scrollThrough); await wait(300);
    let lost = await t.evaluate(inPage, "find", p.edits), edits = p.edits;
    // Texts in another language are not on this page: it is enough to find the ones that are.
    const gone = p.auto && lost.length < edits.length ? lost : [];
    if (gone.length) { edits = edits.filter(e => !lost.includes(e.find)); lost = await t.evaluate(inPage, "find", edits); }
    if (lost.length) throw new Error(`this was not found on the page: “${lost[0]}”. Quote a visible text exactly, or use "css=" and a selector.`);
    const before = await t.evaluate(inPage, "mark", "#b3261e", 0), H = h => Math.round(Math.min(s.max, Math.max(260, h + 180)));
    const crop = async (r, height, lead) => t.cdp("Page.captureScreenshot", { format: "jpeg", quality: 80, captureBeyondViewport: false, clip: { x: r.scrollX + Math.max(0, Math.min(s.width - s.crop, r.x + r.w / 2 - s.crop / 2)), y: r.scrollY + Math.max(0, Math.min(s.height - height, r.y - lead)), width: s.crop, height, scale: 1 } }).then(x => Buffer.from(x.data, "base64"));
    const change = edits.some(e => e.text || e.add || e.css || e.moveBefore || e.remove), first = { n: p.n, key: p.key, today: `change-${p.n}-today.jpg`, gone };
    // The place sits at the same height in both images, so they can be compared at a glance.
    const lead = Math.max(20, (H(before.h) - before.h) / 2); await wait(150); const today = await crop(before, H(before.h), lead);
    if (!change) { writeFileSync(join(folder, first.today), today); return first; }
    await t.evaluate(inPage, "apply", edits); await wait(400); const after = await t.evaluate(inPage, "mark", "#0b6b43", before.y), height = Math.max(H(before.h), H(after.h)); await wait(150);
    const image = await crop(after, height, lead); if (image.equals(today)) throw new Error("the change does not show in the image.");
    writeFileSync(join(folder, first.today), today); writeFileSync(join(folder, `change-${p.n}-after.jpg`), image); return { ...first, after: `change-${p.n}-after.jpg` };
  } finally { await t.close(); }
}

// Runs inside the page. Everything it writes goes in as plain text or as style, never as HTML.
function inPage(step, a, b) {
  const S = window.__preview ??= {}, tight = s => s.replace(/\s+/g, "").toLowerCase(), seen = e => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getClientRects().length > 0;
  const find = q => {
    if (q.startsWith("css=")) { try { return [...document.querySelectorAll(q.slice(4))].find(seen) || null; } catch { return null; } }
    const w = tight(q), all = [...document.body.querySelectorAll("*")].filter(e => !e.closest("script,style,noscript,template,svg") && tight(e.textContent).includes(w)).sort((x, y) => x.textContent.length - y.textContent.length || (x.contains(y) ? 1 : -1));
    // A button is marked whole, not only the word inside it.
    const e = all.find(seen), button = e?.closest("a,button,[role=button]"); if (e) return button && tight(button.textContent) === tight(e.textContent) ? button : e;
    const folded = all.find(e => e.closest("details:not([open])")); if (folded) { for (let d = folded.closest("details"); d; d = d.parentElement.closest("details")) d.open = true; return seen(folded) ? folded : null; } return null;
  };
  if (step === "find") { S.found = a.map(e => find(e.find)); S.targets = a.map(e => e.moveBefore ? find(e.moveBefore) : null); S.marks = [...S.found, ...S.targets].filter(Boolean); return a.flatMap((e, i) => [S.found[i] ? "" : e.find, e.moveBefore && !S.targets[i] ? e.moveBefore : ""]).filter(Boolean); }
  if (step === "apply") {
    S.box?.remove(); S.marks = [];
    a.forEach((e, i) => {
      const x = S.found[i], css = e.css.replace(/url\s*\([^)]*\)/gi, "none");
      if (e.remove) { x.style.setProperty("display", "none", "important"); return; }
      if (e.moveBefore) S.targets[i].before(x);
      if (e.text) x.textContent = e.text;
      S.marks.push(x); if (e.moveBefore) S.marks.push(S.targets[i]);
      if (!e.add) { x.style.cssText += ";" + css; return; }
      // The new line goes below: if its neighbour sits in a row, it goes under the whole row.
      let at = x; for (let k = 0; k < 3; k++) { const s = getComputedStyle(at.parentElement); if (/flex/.test(s.display) && s.flexDirection.startsWith("row") && at.parentElement !== document.body) at = at.parentElement; else break; }
      const n = document.createElement("p"); n.textContent = e.add; n.style.cssText = `margin:10px 0;font-size:15px;line-height:1.4;text-align:${getComputedStyle(at.parentElement).textAlign};` + css; at.after(n); S.marks.push(n);
    });
    return true;
  }
  // step "mark": draws the frame around the first place, and around the others if they fit with it.
  S.box?.remove(); const marks = S.marks.filter(seen), rect = e => { const r = document.createRange(); r.selectNodeContents(e); const c = e.getBoundingClientRect(), t = r.getBoundingClientRect(), own = getComputedStyle(e), tight = e.childElementCount === 0 && own.backgroundImage === "none" && /rgba\(0, 0, 0, 0\)|transparent/.test(own.backgroundColor) && t.width; return tight ? t : c; };
  const first = marks[0] || S.last; if (!first) return { x: 0, y: b, w: 390, h: 40, scrollX, scrollY };
  if (marks[0]) { S.last = marks[0].nextElementSibling || marks[0].parentElement; scrollTo({ top: scrollY + rect(first).top - (b || (innerHeight - Math.min(rect(first).height, innerHeight - 80)) / 2), behavior: "instant" }); }
  let r = rect(first), box = { l: r.left, t: r.top, r: r.right, b: r.bottom };
  for (const e of marks.slice(1)) { const q = rect(e), u = { l: Math.min(box.l, q.left), t: Math.min(box.t, q.top), r: Math.max(box.r, q.right), b: Math.max(box.b, q.bottom) }; if (u.b - u.t <= 300) box = u; }
  // A fixed banner that hides the place is taken away, unless it is the place itself.
  for (let k = 0; k < 4; k++) { let e = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, (box.l + box.r) / 2)), Math.min(innerHeight - 2, Math.max(1, (box.t + box.b) / 2))); while (e && !/fixed|sticky/.test(getComputedStyle(e).position)) e = e.parentElement; if (!e || marks.some(m => e.contains(m))) break; e.style.setProperty("visibility", "hidden", "important"); }
  const l = Math.max(4, box.l - 8), top = box.t - 8, w = Math.min(innerWidth - 4, box.r + 8) - l, h = box.b + 8 - top;
  if (marks.length) { const d = S.box = document.createElement("div"); d.style.cssText = `all:initial;position:fixed;box-sizing:border-box;left:${l}px;top:${top}px;width:${w}px;height:${h}px;border:4px solid ${a};border-radius:8px;box-shadow:0 0 0 2px #fff;z-index:2147483647;pointer-events:none`; document.documentElement.append(d); }
  return { x: l, y: top, w, h, scrollX, scrollY };
}
