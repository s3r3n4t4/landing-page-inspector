// The copy next to the site, with the same wheel and in the same places. If "today" is not the page people see, comparing with it means nothing.
import { writeFileSync } from "node:fs";
import { wait } from "./browser.mjs";
import { uncover } from "./inpage.mjs";
const PLACES = [0, .04, .14, .28, .42, .56, .7, .84, 1];

// "open(address)" gives a tab; "url" is the site and "copy" the saved page. Returns how alike they are in each place, from 0 to 100, and leaves a sheet with both.
export async function same(open, url, copy, { width, height, mobile }, sheet) {
  const T = await Promise.all([url, copy].map(async u => { const t = await open(); await t.goTo(u); await wait(2000); await t.evaluate(uncover); await wait(400); return t; }));
  const rest = t => t.evaluate(() => Math.max(0, document.documentElement.scrollHeight - innerHeight)), films = t => t.evaluate(() => [...document.querySelectorAll("video")].filter(v => { const r = v.getBoundingClientRect(); return r.bottom > innerHeight * .2 && r.top < innerHeight * .8 && r.width > 40 && !v.paused; }).length), tall = await Promise.all(T.map(rest)), out = [], shots = [];
  for (const p of PLACES) {
    const y = Math.round(Math.min(...tall) * p); await Promise.all(T.map(async t => { for (let i = 0, held = 0; i < 40 && held < 6; i++) { const at = await t.evaluate(() => Math.round(scrollY)), d = y - at; if (Math.abs(d) < 3) break; const s = Math.sign(d) * Math.min(height * .3, Math.abs(d)); if (mobile) await t.evaluate(d => scrollBy({ top: d, behavior: "instant" }), s); else await t.cdp("Input.dispatchMouseEvent", { type: "mouseWheel", x: width / 2, y: height / 2, deltaX: 0, deltaY: s }); await wait(90); held = await t.evaluate(() => Math.round(scrollY)) === at ? held + 1 : 0; if (held) await wait(150); } })); await wait(1300);
    // What turns without end is stopped in the same place, or it would never look the same.
    await Promise.all(T.map(t => t.evaluate(() => { for (const a of document.getAnimations()) if (a.effect?.getTiming().iterations === Infinity) { a.pause(); a.currentTime = 0; } }))); const f = await Promise.all(T.map(films)), pair = await Promise.all(T.map(t => t.screenshot(null, 60))); shots.push(pair.map(b => b.toString("base64"))); out.push({ y, videos: f });
  }
  const alike = await T[1].evaluate(compare, shots, width, height); out.forEach((o, i) => { o.alike = alike.scores[i]; }); if (sheet) writeFileSync(sheet, Buffer.from(alike.sheet.split(",")[1], "base64")); await Promise.all(T.map(t => t.close?.()));
  return { places: out, alike: Math.min(...alike.scores), tall, differ: out.filter(o => o.alike < 92 || o.videos[1] < o.videos[0]) };
}
// Small grey pictures are enough: a photo that is missing or a scene that did not change is seen, and a different letter edge is not.
async function compare(shots, w, h) {
  const load = b => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = "data:image/jpeg;base64," + b; }), W = 96, H = Math.round(W * h / w), c = Object.assign(document.createElement("canvas"), { width: W, height: H }), x = c.getContext("2d", { willReadFrequently: true }), dots = i => { x.drawImage(i, 0, 0, W, H); return x.getImageData(0, 0, W, H).data; }, scores = [], big = document.createElement("canvas"), n = shots.length, S = 260, K = Math.round(S * h / w); big.width = n * (S + 6); big.height = 2 * K + 6; const g = big.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, big.width, big.height);
  for (const [i, [a, b]] of shots.entries()) { const p = await load(a), q = await load(b), A = dots(p), B = dots(q); let off = 0; for (let k = 0; k < A.length; k += 4) if (Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]) > 90) off++; scores.push(Math.round(1000 - off / (W * H) * 1000) / 10); g.drawImage(p, i * (S + 6), 0, S, K); g.drawImage(q, i * (S + 6), K + 6, S, K); }
  return { scores, sheet: big.toDataURL("image/jpeg", .75) };
}
