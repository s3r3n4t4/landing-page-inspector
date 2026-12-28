// Goes through the whole page with the wheel of a mouse, stops every half screen and looks: an empty screen, a stretch where nothing
// happens, words on top of other words. A photo of the first screen does not show any of that. The photos are kept to compare the versions.
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { openBrowser, wait } from "./browser.mjs";
import { SCREENS, hand, sheet } from "./film.mjs";
export const FRAMES = 8; const STOPS = 46, tight = s => String(s || "").replace(/\s+/g, "").toLowerCase(), round = n => Math.round(n * 10) / 10;

// What the bars of the browser leave on a phone: the tall screen of the photos is the best case, not the usual one.
export const SHORT = { width: 390, height: 600, mobile: true };
// "far" is for the versions that tell the page in another way: there, the way out and the rhythm matter too.
export async function walk(address, { frames, name, sheets, language, button = "", far = false, look = true, tries = [] }) {
  const nav = await openBrowser(), notes = [], files = [], again = []; mkdirSync(frames, { recursive: true }); if (sheets) mkdirSync(sheets, { recursive: true });
  try {
    await Promise.all(Object.entries(SCREENS).map(async ([screen, size]) => {
      const eye = await nav.newTab({ width: 800, height: 600 }), t = await nav.newTab({ ...size, language }), H = size.height, on = `on a ${screen}`, say = x => notes.push(x); await t.goTo(address); await wait(2600);
      const where = () => t.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight]), stops = [];
      const stop = async text => { const src = (await t.screenshot(null, 64)).toString("base64"), seen = await t.evaluate(measure, tight(button)), [y, end] = await where(), was = stops.at(-1); stops.push({ src, y, end, ...seen, text, ...await eye.evaluate(compare, src, was?.src || "") }); };
      // Waits until the page is still, or for a moment if it never is.
      const roll = async to => { let last = (await where())[0], idle = 0; for (let i = 0; i < 160 && idle < 12; i++) { const [y, end] = await where(); if (to > last ? y >= Math.min(to, end) - 4 : y <= to + 4) break; await t.cdp("Input.dispatchMouseEvent", { type: "mouseWheel", x: size.width / 2, y: H * .6, deltaX: 0, deltaY: to > y ? Math.min(120, Math.max(40, to - y)) : -Math.min(900, Math.max(40, y - to)) }); await wait(30); const now = (await where())[0]; idle = Math.abs(now - y) < 1 ? idle + 1 : 0; } for (let i = 0, y = -1; i < 12; i++) { const now = (await where())[0]; if (now === y) break; y = now; await wait(60); } };
      await stop(); const first = stops[0], [, long] = await where();
      if (long < 100) { for (const x of tries.slice(0, FRAMES - 1)) { const r = await hand(t, x).catch(() => ({ error: true })); if (r.error) continue; if (r.drop) await r.drop(); await wait(1200); await stop(r.what); } }
      else { const step = Math.max(H * .5, long / STOPS); for (let to = step; stops.length < STOPS + 8; to += step) { await roll(to); await wait(420); const y = stops.at(-1).y; await stop(); const now = stops.at(-1); if (now.y >= now.end - 5) break; if (now.y <= y + 4) { if (look) say(`The wheel stops at ${Math.round(100 * now.y / now.end)}% of the page ${on}: people cannot reach the end.`); stops.pop(); break; } } }
      const last = stops.at(-1), at = s => `${round(s.y / H)} screens down`;
      // The photos to compare the versions: the same number for all of them.
      for (const f of readdirSync(frames)) if (f.startsWith(`${name}-${screen}-`)) rmSync(join(frames, f)); const n = Math.min(FRAMES, stops.length);
      for (let i = 0; i < n; i++) writeFileSync(join(frames, `${name}-${screen}-${i + 1}.jpg`), Buffer.from(await eye.evaluate(small, stops[n === 1 ? 0 : Math.round(i * (stops.length - 1) / (n - 1))].src, screen === "phone" ? 390 : 900), "base64"));
      if (sheets) { const file = join(sheets, `walk-${screen}.jpg`); await sheet(nav, stops.map(s => ({ src: `data:image/jpeg;base64,${s.src}`, text: `${s.text || round(s.y / H)} · ${s.words} words` })), file, screen === "phone" ? 138 : 280); files.push(file); }
      if (look) {
        const error = t.events.find(e => e.method === "Runtime.exceptionThrown"); if (error) say(`The page has an error in its code ${on}: ${(error.params.exceptionDetails.exception?.description?.split("\n")[0] || error.params.exceptionDetails.text).slice(0, 160)}`);
        const runs = test => { const out = []; let from = -1; stops.forEach((s, i) => { const yes = test(s, i); if (yes && from < 0) from = i; if (from >= 0 && (!yes || i === stops.length - 1)) { out.push([stops[from], stops[yes ? i : i - 1], (yes ? i : i - 1) - from + 1, from]); from = -1; } }); return out; };
        for (const [a, b, n] of runs(s => s.ground > (s.words ? .985 : .95) && !s.text)) if (n > 1) say(`Empty ${on}, from ${round(a.y / H)} to ${round(b.y / H)} screens down: there is almost nothing to see. Fill it, or make it shorter.`);
        // A screen that is held has to give something new in each turn of the wheel.
        for (const [a, b, , i] of runs((s, i) => i > 0 && !s.text && s.moved < .006)) { const from = stops[i - 1]; if (b.y - from.y >= H * .95) say(`Nothing changes ${on} from ${round(from.y / H)} to ${round(b.y / H)} screens down: people turn the wheel and think that it is stuck.`); }
        const crash = stops.filter(s => s.over); if (crash.length) say(`Words on top of other words ${on}, ${at(crash[0])}: “${crash[0].over[0]}” and “${crash[0].over[1]}”${crash.length > 1 ? `, and in ${crash.length - 1} more ${crash.length === 2 ? "place" : "places"}` : ""}. If people stop there, they cannot read either.`);
        const deaf = stops.filter(s => s.blocked); if (deaf.length) say(`The main button can be seen but not pressed ${on}, ${at(deaf[0])}: “${deaf[0].blocked}” is on top of it, invisible.`);
        if (far) {
          if (button && first.out !== null) for (const [a, b, n] of runs(s => !s.out)) if (n > 2) { say(`The main button cannot be seen ${on} from ${round(a.y / H)} to ${round(b.y / H)} screens down. There is always a way out.`); break; }
          const wall = stops.filter(s => s.wall > 60).sort((a, b) => b.wall - a.wall)[0]; if (wall) say(`A wall of text ${on}, ${at(wall)}: ${wall.wall} words in one piece. Nobody reads that in a design that moves. Show a few at a time, and let a picture or a shape carry the rest.`);
          if (stops.length > 5 && Math.min(...stops.map(s => s.words)) > 25) say(`Every screen ${on} has more than 25 words. Leave one almost empty: it is what makes the others look big.`);
          const big = stops.map(s => s.big).filter(Boolean); if (stops.length > 5 && Math.max(...big) < Math.min(...big) * 1.35) say(`The biggest letters are the same size in every screen ${on}. Without a change of scale, it reads as a list.`);
        }
        // And back: what was opened on the way down has to be right on the way up.
        if (long >= 100 && last.y > H) { await roll(0); await wait(1300); const back = await t.evaluate(measure, tight(button)), [y] = await where(); if (y > 5) say(`Going back up ${on}, the page does not return to the beginning.`); else if (first.head && !back.head) say(`Going back up ${on}, the headline is not there any more.`); }
      }
      if (look) for (const x of await t.evaluate(twice)) if (!again.some(a => a.text === x.text)) again.push(x);
      await t.close(); await eye.close();
    }));
    if (look) notes.push(...await short(nav, address, language, tight(button), sheets && join(sheets, "walk-short-phone.jpg"), files, notes.some(n => n.startsWith("Words on top of other words on a phone"))));
    return { again, notes: notes.sort(), sheets: files.sort() };
  } finally { await nav.close(); }
}
// The same way down on a short phone, only to read: what fits in a tall one collides or stays under the button here.
async function short(nav, address, language, button, file, files, known) {
  const t = await nav.newTab({ ...SHORT, language }), H = SHORT.height, on = `on a short phone (${SHORT.width} × ${H}, what the bars of the browser leave)`, crash = [], under = [], photos = []; await t.goTo(address); await wait(2600);
  const where = () => t.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight]); let [y, end] = await where();
  for (let i = 0; i < 60; i++) {
    const s = await t.evaluate(measure, button), at = round(y / H); if (s.over) crash.push([at, s.over]); if (s.under) under.push([at, s.under]); if (file) photos.push({ src: `data:image/jpeg;base64,${(await t.screenshot(null, 60)).toString("base64")}`, text: String(at) }); if (y >= end - 5) break;
    const to = Math.min(end, y + Math.max(H * .5, end / 58)), was = y; for (let j = 0; j < 40 && y < to - 4; j++) { await t.cdp("Input.dispatchMouseEvent", { type: "mouseWheel", x: 195, y: H * .5, deltaX: 0, deltaY: Math.min(120, Math.max(40, to - y)) }); await wait(30); [y, end] = await where(); } await wait(700); [y, end] = await where(); if (y <= was + 4) break;
  }
  await t.close(); if (file) { await sheet(nav, photos, file, 138); files.push(file); } const more = l => l.length > 1 ? `, and in ${l.length - 1} more ${l.length === 2 ? "place" : "places"}` : "", out = [];
  if (crash.length && !known) out.push(`Words on top of other words ${on}, ${crash[0][0]} screens down: “${crash[0][1][0]}” and “${crash[0][1][1]}”${more(crash)}.`);
  if (under.length) out.push(`The main button covers words that do not move away ${on}, ${under[0][0]} screens down: “${under[0][1]}”${more(under)}. Nobody can read them.`);
  return out;
}
// Runs inside the page: the sentences that people find in two places. A new design gives each thing one place, and does not tell everything again as a list.
export function twice() {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), done = new Set(), all = [];
  while (w.nextNode()) {
    const e = w.currentNode.parentElement?.closest("p,li,h1,h2,h3,h4,h5,h6,dt,dd,blockquote,figcaption,td,th,summary,a,button,div,span"); if (!e || done.has(e) || e.closest("script,style,noscript,template,[aria-hidden=true]") || !e.checkVisibility({ visibilityProperty: true })) continue; done.add(e);
    const t = e.textContent.replace(/\s+/g, " ").trim(), k = t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(), words = k.split(" "), head = e.closest("h1,h2,h3"); if (t.length > 900 || !(t.length >= 28 || (head && words.length >= 3 && t.length >= 12))) continue; all.push({ t, k, words: new Set(words), e, figures: (k.match(/\d+/g) || []).join() });
  }
  // The same words, one inside the other, or almost the same ones. With other figures it is another thing.
  const same = (a, b) => a.k === b.k || (Math.min(a.t.length, b.t.length) >= 28 && ` ${a.k} `.includes(` ${b.k} `)) || (Math.min(a.t.length, b.t.length) >= 28 && ` ${b.k} `.includes(` ${a.k} `)) || (Math.min(a.words.size, b.words.size) >= 6 && a.figures === b.figures && (n => n / (a.words.size + b.words.size - n) >= .8)([...a.words].filter(x => b.words.has(x)).length)), groups = [];
  for (const x of all) { const g = groups.find(g => same(g[0], x)); if (!g) groups.push([x]); else if (!g.some(o => o.e.contains(x.e) || x.e.contains(o.e))) g.push(x); }
  return groups.filter(g => g.length > 1).map(g => { const other = g.find(x => x.k !== g[0].k); return { text: g[0].t, times: g.length, ...(other && { like: other.t }) }; });
}
// The photos of each version that are already taken, for the first page that the person opens.
export const framesOf = (dir, name) => { const to = join(dir, "proposals"), all = existsSync(to) ? readdirSync(to) : []; return Object.fromEntries(Object.keys(SCREENS).map(screen => [screen, all.filter(f => f.startsWith(`${name}-${screen}-`)).sort((a, b) => parseInt(a.split("-").at(-1)) - parseInt(b.split("-").at(-1))).map(f => `proposals/${f}`)])); };

// Runs inside the page: what people can read in this screen, how big, whether the words cover each other and whether the button is there.
export function measure(button) {
  const W = innerWidth, H = innerHeight, solid = new Map(), alpha = e => { if (!e || e === document.documentElement) return 1; if (!solid.has(e)) solid.set(e, alpha(e.parentElement) * +getComputedStyle(e).opacity); return solid.get(e); };
  // The main button can be seen, but what is under the pointer there is another thing: people press and nothing happens.
  const main = button ? [...document.querySelectorAll("a,button,input[type=submit],[role=button]")].filter(e => (e.textContent || e.value || "").replace(/\s+/g, "").toLowerCase().startsWith(button)) : [], hits = main.map(e => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (r.width < 5 || x < 0 || x > W || y < 0 || y > H || alpha(e) < .9 || !e.checkVisibility({ visibilityProperty: true })) return null; const o = document.elementFromPoint(x, y); return o && !e.contains(o) && !o.contains(e) && !o.closest("header,nav") ? { e, x, y, o } : null; }).filter(Boolean);
  // What lets the pointer through is also seen.
  const all = document.createElement("style"); all.textContent = "*{pointer-events:auto!important}"; document.head.append(all);
  const covers = e => { const s = getComputedStyle(e), c = s.backgroundColor.match(/[\d.]+/g) || []; return alpha(e) > .6 && (/^(IMG|VIDEO|CANVAS|PICTURE)$/.test(e.tagName) || s.backgroundImage !== "none" || (c.length === 3 || +c[3] > .6)); }, stack = (x, y) => document.elementsFromPoint(x, y);
  const seen = (e, x, y) => { const l = stack(x, y), i = l.indexOf(e); return i >= 0 && !l.slice(0, i).some(o => !e.contains(o) && !o.contains(e) && covers(o)); };
  try {
    const lines = [], blocks = new Map(); let words = 0, letters = 0, big = 0; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const text = w.currentNode.data.replace(/\s+/g, " ").trim(), e = w.currentNode.parentElement; if (!text || !/[\p{L}\p{N}]/u.test(text) || e.closest("script,style,noscript,template,option") || !e.checkVisibility({ visibilityProperty: true }) || alpha(e) < .5) continue;
      const r = document.createRange(); r.selectNodeContents(w.currentNode); const boxes = [...r.getClientRects()].filter(b => b.width > 2 && b.height > 2 && b.bottom > 4 && b.top < H - 4 && b.right > 4 && b.left < W - 4); if (!boxes.length) continue;
      const size = parseFloat(getComputedStyle(e).fontSize), b = boxes[0]; if (!seen(e, Math.min(W - 2, Math.max(2, b.left + b.width / 2)), Math.min(H - 2, Math.max(2, b.top + b.height / 2)))) continue;
      // A big word that is split in letters to move them is still one word.
      const many = /^\p{L}$/u.test(text) ? (letters++, 0) : Math.round(text.split(" ").length * boxes.length / Math.max(1, r.getClientRects().length)); words += many; if (many && !e.closest("footer,nav")) { let k = e; while (k.parentElement && /^(inline|contents)$/.test(getComputedStyle(k).display)) k = k.parentElement; blocks.set(k, (blocks.get(k) || 0) + many); }
      if (size > big) big = size; if (!e.closest("[aria-hidden=true]") && size >= 11 && /\p{L}{2}|\d/u.test(text)) for (const b of boxes) lines.push({ e, text, l: b.left, r: b.right, t: b.top + b.height * .2, b: b.bottom - b.height * .2 });
    }
    let over = null; for (let i = 0; i < lines.length && !over; i++) for (let j = i + 1; j < lines.length && !over; j++) {
      const a = lines[i], b = lines[j]; if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue; const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (x < 6 || y < 4 || x * y < .3 * Math.min((a.r - a.l) * (a.b - a.t), (b.r - b.l) * (b.b - b.t))) continue;
      const px = Math.max(a.l, b.l) + x / 2, py = Math.max(a.t, b.t) + y / 2; if (px > 0 && px < W && py > 0 && py < H && seen(a.e, px, py) && seen(b.e, px, py)) over = [a.text.slice(0, 40), b.text.slice(0, 40)];
    }
    // The main button, also with a small line inside it, or anything that leads to the same place.
    const same = button ? [...document.querySelectorAll("a,button,input[type=submit],[role=button]")].filter(e => { const x = (e.textContent || e.value || "").replace(/\s+/g, "").toLowerCase(); return x === button || (x.startsWith(button) && x.length < button.length + 40); }) : [], to = new Set(same.map(e => e.getAttribute("href")).filter(h => h && h !== "#")), ways = [...new Set([...same, ...[...document.querySelectorAll("a[href]")].filter(e => to.has(e.getAttribute("href")))])];
    const visible = e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.bottom > 8 && r.top < H - 8 && r.right > 8 && r.left < W - 8 && e.checkVisibility({ visibilityProperty: true }) && alpha(e) > .5; }, h1 = document.querySelector("h1");
    // Words that stay still under a button that also stays: they never come out from under it.
    const fixed = e => { for (; e && e !== document.body; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) return true; return false; }, lids = ways.filter(e => visible(e) && fixed(e) && !e.closest("header,nav")); let under = null;
    if (lids.length) { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode() && !under) { const e = w.currentNode.parentElement, text = w.currentNode.data.replace(/\s+/g, " ").trim(); if (!/\p{L}{2}/u.test(text) || e.closest("script,style,noscript,template,option") || lids.some(l => l.contains(e)) || !fixed(e) || !e.checkVisibility({ visibilityProperty: true }) || alpha(e) < .5) continue;
      const r = document.createRange(); r.selectNodeContents(w.currentNode); for (const b of r.getClientRects()) { const x = b.left + b.width / 2, y = b.top + b.height / 2; if (b.width < 3 || x < 0 || x > W || y < 0 || y > H) continue; const l = stack(x, y), i = l.indexOf(e), top = l.findIndex(o => lids.some(k => k === o || k.contains(o))); if (i > 0 && top >= 0 && top < i && !l.slice(0, i).some(o => !lids.some(k => k === o || k.contains(o) || o.contains(k)) && !e.contains(o) && !o.contains(e) && covers(o))) { under = text.slice(0, 60); break; } } } }
    const deaf = hits.find(h => seen(h.e, h.x, h.y)), blocked = deaf ? deaf.o.tagName.toLowerCase() + (deaf.o.id ? `#${deaf.o.id}` : deaf.o.classList[0] ? `.${deaf.o.classList[0]}` : "") : null;
    return { blocked, under, words: words + Math.round(letters / 5), wall: Math.max(0, ...blocks.values()), big, over, out: ways.length ? ways.some(visible) : null, head: Boolean(h1 && visible(h1)) };
  } finally { all.remove(); }
}
// Runs in a blank page: how much of the screen is only its background, and how much changed since the last stop.
async function compare(now, was) {
  const read = async b => { const i = new Image(); i.src = "data:image/jpeg;base64," + b; await i.decode(); const c = document.createElement("canvas"); c.width = Math.round(i.naturalWidth / 5); c.height = Math.round(i.naturalHeight / 5); const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0, c.width, c.height); return x.getImageData(0, 0, c.width, c.height).data; }, a = await read(now), n = a.length / 4;
  // A background that fades is still a background: each point is compared with its neighbour, not with one colour.
  let plain = 0; for (let i = 4; i < a.length; i += 4) if (Math.abs(a[i] - a[i - 4]) + Math.abs(a[i + 1] - a[i - 3]) + Math.abs(a[i + 2] - a[i - 2]) < 14) plain++;
  if (!was) return { ground: plain / n, moved: 1 }; const b = await read(was); let moved = 0; if (b.length !== a.length) return { ground: plain / n, moved: 1 }; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 45) moved++;
  return { ground: plain / n, moved: moved / n };
}
async function small(src, width) { const i = new Image(); i.src = "data:image/jpeg;base64," + src; await i.decode(); const c = document.createElement("canvas"); c.width = width; c.height = Math.round(i.naturalHeight * width / i.naturalWidth); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .74).split(",")[1]; }
