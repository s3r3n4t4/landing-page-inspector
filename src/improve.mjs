// The improved page: a copy where the changes are made one by one, so that the person can see it, leave out what they do not want and then use it.
// Their project is only written in "use", and only with the changes they chose.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { capture } from "./capture.mjs";
import { evaluate } from "./evaluate.mjs";
import { copy, ignored, inside, list, serve, textOf } from "./files.mjs";
import { unsourced } from "./figures.mjs";
import { measure } from "./measure.mjs";
import { film, stuck } from "./film.mjs";
import { walk } from "./walk.mjs";
import { blanks, named, numberOf } from "./score.mjs";
import { authors, carry, compose, forget, needs, record, weave } from "./weave.mjs";
const read = f => JSON.parse(readFileSync(f, "utf8")), hash = b => createHash("sha1").update(b).digest("hex"), NONE = new Set();
// There are three copies, each in its own folder: the page with hot ideas, the page made again around one idea, and the page that stops behaving like a page.
export const LEVELS = { 1: "improved", 2: "on-fire", 3: "lava" }, NAMES = { 1: "Hot", 2: "On fire", 3: "Lava" }, flag = n => n > 1 ? ` --level ${n}` : ""; let level = 1;
export const at = (dir, n = level) => { const top = join(dir, LEVELS[n]); return { top, before: join(top, "before"), site: join(top, "site"), blobs: join(top, "blobs"), file: join(top, "changes.json") }; };
export const pick = n => { if (!LEVELS[n]) throw new Error("the level is 1, the page with hot ideas; 2, the page made again around one idea; or 3, Lava"); level = Number(n); };
export const state = (dir, n = level) => { const { file } = at(dir, n); return existsSync(file) ? read(file) : null; };
const need = dir => { const s = state(dir); if (!s) throw new Error("there is no copy yet. Make it with --improve <folder>" + (flag(level) || ", and --source <project> if you have the code")); return s; };
const save = (dir, s) => writeFileSync(at(dir).file, JSON.stringify(s));
export const everyone = s => [...new Set(Object.values(s.files).flatMap(l => [...authors(l)]))].sort((a, b) => a - b);

// 1. The copy. "before" stays as it was; "site" is where the changes are made.
export async function start(dir, { source, page, language }) {
  const p = at(dir), m = read(join(dir, "measurements.json")); if (state(dir)) throw new Error(`there is already a copy in ${p.site}. Go on with it, or delete the folder “improved” to start again`);
  rmSync(p.top, { recursive: true, force: true }); mkdirSync(p.before, { recursive: true }); const s = { url: m.url, files: {} }, notes = [];
  try {
    if (source) {
      source = resolve(source); if (!existsSync(source)) throw new Error(`there is no folder ${source}`);
      const { files, left } = list(source, { avoid: resolve(dir) }); copy(source, p.before, files); s.source = source;
      if (left.length) notes.push(`These files may hold keys, so they were not copied: ${left.slice(0, 8).join(", ")}.`);
      const found = page ? page.replace(/\\/g, "/") : findPage(p.before, files, m, dir); if (page && !files.includes(found)) throw new Error(`${page} is not in ${source}`);
      if (found) { s.mode = "site"; s.page = found; s.root = rootOf(found, m.url); } else s.mode = "project";
    } else {
      const c = await capture(m.url, p.before, { language: language || m.language, sheets: join(p.top, "check") }); Object.assign(s, { mode: "address", page: "index.html", root: "", simple: c.simple, phone: c.phone && "phone.html", scripts: c.scripts, tablet: c.tablet });
      if (c.lost.length) notes.push(`These parts only appear while people scroll and something else takes their place, so the copy does not show them: ${c.lost.map(t => `“${t}”`).join(", ")}. If one matters, make it by hand, still, in “before” and in “site” before the first change.`);
      notes.push(...likeness(c));
      if (!c.tablet) notes.push("On a tablet the site builds a different page, which is not in the copy: the changes are made and checked for computers and phones. Say so when you deliver.");
    }
    copy(p.before, p.site, inside(p.before));
  } catch (e) { rmSync(p.top, { recursive: true, force: true }); throw e; }
  save(dir, s); return { ...s, notes, folder: p.site };
}
// The other two levels start from the page of today with the corrections, and without the hot ideas: each one is another answer, not the same one with more on top.
export function further(dir) {
  const one = at(dir, 1), p = at(dir), s = state(dir, 1); if (!s || !everyone(s).some(n => n < 100)) throw new Error("make the improved page first, with its changes written down: the other levels start from them");
  if (state(dir)) throw new Error(`there is already a copy in ${p.site}. Go on with it, or delete the folder “${LEVELS[level]}” to start again`);
  const files = {}; for (const [f, l] of Object.entries(s.files)) { let rest = l; for (const n of authors(l)) if (n > 100) rest = forget(rest, n); if (authors(rest).size) files[f] = rest; }
  const { check, used, ...same } = s, next = { ...same, files }, all = new Set(everyone(next)); rmSync(p.top, { recursive: true, force: true });
  try { copy(one.before, p.before, inside(one.before)); copy(one.before, p.site, inside(one.before)); if (existsSync(one.blobs)) copy(one.blobs, p.blobs, inside(one.blobs)); for (const [f, l] of Object.entries(files)) put(p, p.site, f, compose(l, all)); }
  catch (e) { rmSync(p.top, { recursive: true, force: true }); throw e; }
  const kept = join(one.top, "check", "before.json"); if (existsSync(kept)) { mkdirSync(join(p.top, "check"), { recursive: true }); writeFileSync(join(p.top, "check", "before.json"), readFileSync(kept)); }
  save(dir, next); return { ...next, folder: p.site, changes: [...all] };
}
// Says how close the copy is to the site, in numbers, and where it is not.
const likeness = c => (c.like || []).map(l => `On a ${l.screen}, the copy is ${l.alike}% like the site in its worst place${l.differ.length ? `. Look at ${l.sheet}, where the site is above and the copy below: it is different ${l.differ.map(d => `${d.y} px down${d.videos[1] < d.videos[0] ? " (a video does not play)" : ""}`).join(", ")}. If it only appears a little earlier or later, leave it. If something is missing, correct it before the first change, in “before” and in “site”, or say it when you deliver` : `, with its movement and its videos: ${l.sheet}`}.`);
// The page of today, saved again: for a copy made some time ago, or when the site has changed. The changes stay where they are.
export async function again(dir, { language } = {}) {
  const m = read(join(dir, "measurements.json")), to = join(dir, "today"), s = state(dir); if (s?.mode === "project") throw new Error("this project is seen where it runs: check it again with --url"); const next = to + "-new"; rmSync(next, { recursive: true, force: true }); mkdirSync(next, { recursive: true });
  try { const c = await capture(m.url, next, { language: language || m.language, sheets: join(dir, "today-check") }); rmSync(to, { recursive: true, force: true }); copy(next, to, inside(next)); for (const f of existsSync(join(dir, "proposals")) ? inside(join(dir, "proposals")) : []) if (f.startsWith("today-")) rmSync(join(dir, "proposals", f)); return { ...c, folder: to, notes: likeness(c) }; } finally { rmSync(next, { recursive: true, force: true }); }
}
const plain = t => String(t || "").replace(/<[^>]*>/g, " ").replace(/&(?:amp|#38);/g, "&").replace(/&(?:quot|#34);/g, '"').replace(/&(?:#0?39|apos|rsquo);/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, "").toLowerCase();
// The file that is the page: it has its main headline written in it, not made by a program.
function findPage(folder, files, m, dir) {
  const text = join(dir, "page-text.md"), h1 = plain(existsSync(text) && readFileSync(text, "utf8").match(/^H1 (.*)$/m)?.[1]), title = plain(m.page?.title), path = new URL(m.url).pathname.replace(/\/$/, "/index.html").slice(1);
  return files.filter(f => /\.html?$/i.test(f)).map(f => { const t = plain(readFileSync(join(folder, f), "utf8")); return { f, n: (h1 ? t.includes(h1) : title && t.includes(title)) ? 1 + (title && t.includes(title) ? 1 : 0) + (f === path || f.endsWith("/" + path) || f.replace(/\.html?$/i, "") === path ? 2 : 0) : 0 }; }).filter(x => x.n).sort((a, b) => b.n - a.n || a.f.length - b.f.length)[0]?.f || "";
}
const rootOf = (page, url) => { const path = new URL(url).pathname.replace(/\/$/, "/index.html").slice(1); return page === path ? "" : page.endsWith("/" + path) ? page.slice(0, -path.length - 1) : page.includes("/") ? page.slice(0, page.lastIndexOf("/")) : ""; };

// 2. What differs from what was written down belongs to change n.
export function done(dir, n, count, bold = 0) {
  const s = need(dir), p = at(dir); if (!(n >= 1 && n <= count) && !(n > 100 && n <= 100 + bold)) throw new Error(`there ${count === 1 ? "is 1 change" : `are ${count} changes`}, so ${named(n)} does not exist`);
  const all = new Set(everyone(s)), now = inside(p.site), skip = ignored(s.source, now), had = inside(p.before), builds = new Set(["dist", "build", "out", "coverage"].filter(d => !had.some(f => f.startsWith(d + "/")))), touched = [];
  const left = s.phone ? toPhone(p, s, all) : [], tied = () => needs(Object.values(s.files)), were = tied(), after = new Set(Object.keys(were).filter(k => were[k].includes(n)).map(Number)); s.when = (s.when || 0) + 1;
  // Two ideas written down together could not be told apart later. A new picture that nobody uses yet waits for the one that uses it.
  const texts = now.filter(f => /\.(html?|css|m?js|svg|json)$/i.test(f)).map(f => readFileSync(join(p.site, f), "utf8")), other = s.mode === "project" ? null : texts.flatMap(t => [...t.matchAll(/\sdata-motion\s*=\s*["']?([A-Z])\b/g)].map(m => m[1])).find(k => numberOf(k) !== n && !all.has(numberOf(k))), unused = [];
  if (other) throw new Error(`the copy also has idea ${other}, which is not written down yet. ${n > 100 ? `Take it out for a moment, write down ${named(n)} and then put it back` : `Write it down first with --done ${other}`}: one at a time is what lets people leave out only one`);
  for (const f of new Set([...now.filter(f => !skip.has(f) && !builds.has(f.split("/")[0])), ...had, ...Object.keys(s.files)])) {
    const path = join(p.site, f), old = join(p.before, f), base = existsSync(old) ? readFileSync(old) : null, known = s.files[f]; let b = existsSync(path) ? readFileSync(path) : null;
    const expected = known ? compose(known, all) : null; if (known ? same(expected, b) : base && b ? base.equals(b) : base === b) continue;
    let text = b && textOf(b); const baseText = base && textOf(base);
    // The file keeps its own line endings, whatever the editor that made the change prefers.
    if (text && baseText && /\r\n/.test(baseText) && !/(^|[^\r])\n/.test(baseText) && /(^|[^\r])\n/.test(text)) { text = text.replace(/\r?\n/g, "\r\n"); b = Buffer.from(text); writeFileSync(path, b); if (known ? same(expected, b) : base.equals(b)) continue; }
    if (!known && !base && b && text === null && s.mode !== "project" && ![f.split("/").at(-1), encodeURI(f.split("/").at(-1))].some(k => texts.some(t => t.includes(k)))) { unused.push(f); continue; }
    const from = known || (base ? baseText === null ? [[keep(p, base), 0, 0]] : weave(baseText) : []); s.files[f] = record(from, b ? text ?? keep(p, b) : "", n, s.when, after); touched.push(f);
  }
  if (!touched.length) throw new Error(`nothing${unused.length ? ` that the page uses` : ""} is different in ${p.site} since the last change. Make ${n > 100 ? "idea" : "change"} ${named(n)} there first`);
  delete s.check; save(dir, s); return { files: touched, left, ties: Object.entries(tied()).flatMap(([k, l]) => l.filter(m => !were[k]?.includes(m)).map(m => [named(+k), named(m)])), code: n > 100 ? piece(p, s, n) : "", shared: borrowed(s, n), unused };
}
// A picture that belongs to one change and that another one uses: it would disappear with the first.
function borrowed(s, n) {
  const mine = Object.values(s.files).flatMap(l => l.filter(t => t[1] === n && !t[2] && !t[0].startsWith(BLOB)).map(t => t[0])).join(""), owner = l => l.length && l.every(t => t[1] && t[1] !== n) && l.some(t => t[0].startsWith(BLOB)) && l.find(t => !t[2])?.[1];
  return Object.entries(s.files).filter(([f, l]) => owner(l) && mine.includes(f.split("/").at(-1))).map(([f, l]) => [f, named(owner(l))]);
}
// The code of a hot idea, alone, for a page that is built somewhere else.
function piece(p, s, n) {
  const to = join(p.top, "pieces", `${named(n)}.txt`), out = Object.entries(s.files).filter(([f, l]) => f !== s.phone && l.some(t => t[1] === n && !t[2] && !t[0].startsWith(BLOB))).map(([f, l]) => { let text = "", gap = false; for (const [t, by, gone] of l) { if (by === n && !gone) { text += (gap && text ? "\n\n" : "") + t; gap = false; } else gap = true; } return `==== ${f} ====\n${text.trim()}\n`; }); if (!out.length) return "";
  mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, out.join("\n")); return to;
}
// The page of a computer and the one of a phone are two files: what was done in one is done in the other, unless that one was touched by hand too.
function toPhone(p, s, all) {
  const old = f => s.files[f] ? compose(s.files[f], all) : readFileSync(join(p.before, f), "utf8"), now = f => readFileSync(join(p.site, f), "utf8"), moved = [s.page, s.phone].filter(f => old(f) !== now(f)); if (moved.length !== 1) return [];
  const [f] = moved, other = f === s.page ? s.phone : s.page, r = carry(old(f), now(f), old(other)); if (r.made) writeFileSync(join(p.site, other), r.text); return r.left.map(text => ({ file: other, text }));
}
// Whatever is not text, such as an image, is kept whole and named by its content.
const BLOB = "\0", keep = (p, b) => { const h = hash(b); mkdirSync(p.blobs, { recursive: true }); writeFileSync(join(p.blobs, h), b); return BLOB + h; };
const same = (text, b) => !b ? !text : text.startsWith(BLOB) ? text === BLOB + hash(b) : text === b.toString("utf8");
function put(p, folder, f, text) { const to = join(folder, f); if (!text) return rmSync(to, { force: true }); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, text.startsWith(BLOB) ? readFileSync(join(p.blobs, text.slice(1))) : text); }

export function undo(dir, n) {
  const s = need(dir), p = at(dir), all = everyone(s); if (!all.includes(n)) throw new Error(`change ${named(n)} is not in the copy`); const on = Object.entries(needs(Object.values(s.files))).filter(([, l]) => l.includes(n)).map(([k]) => k); if (on.length) throw new Error(`change ${on.map(named).join(", ")} is written on top of ${named(n)}. Undo it first`);
  for (const [f, l] of Object.entries(s.files)) if (authors(l).has(n)) { const rest = forget(l, n); put(p, p.site, f, compose(rest, new Set(all))); if (authors(rest).size) s.files[f] = rest; else delete s.files[f]; }
  delete s.check; save(dir, s);
}

// 3. The chosen changes, in the person's project. Everything is checked before anything is written.
export function use(dir, wanted) {
  const s = need(dir), p = at(dir), all = everyone(s), on = needs(Object.values(s.files)), none = /^none$/i.test(wanted.trim()), n = none ? [] : /^all$/i.test(wanted.trim()) ? all : [...new Set(wanted.split(/[\s,]+/).filter(Boolean).map(numberOf))].sort((a, b) => a - b);
  const wrong = n.filter(k => !all.includes(k)); if (wrong.length || (!n.length && !none)) throw new Error(all.length ? `the copy has changes ${all.map(named).join(", ")}. Say which ones, as in --use ${all.slice(0, 2).map(named).join(",")}` : "the copy has no changes yet");
  for (const k of n) { const missing = (on[k] || []).filter(m => !n.includes(m)); if (missing.length) throw new Error(`change ${named(k)} is written on top of ${missing.map(named).join(", ")}: choose both, or neither`); }
  const other = Object.keys(LEVELS).map(Number).find(n => n !== level && state(dir, n)?.used?.length); if (s.mode !== "address" && other) throw new Error(`the project has another version now, ${NAMES[other]}. Take it out first with --improve <folder>${flag(other)} --use none`);
  const set = new Set(n), before = new Set(s.used || []), to = s.mode === "address" ? join(p.top, "page") : s.source;
  if (s.mode === "address") { rmSync(to, { recursive: true, force: true }); copy(p.before, to, inside(p.before)); }
  else {
    const moved = Object.entries(s.files).filter(([f, l]) => { const path = join(to, f), b = existsSync(path) ? readFileSync(path) : null; return !same(compose(l, before), b); }).map(([f]) => f);
    if (moved.length) throw new Error(`these files changed in the project after the copy was made, so nothing was written: ${moved.join(", ")}. Make the chosen changes there by hand, or start a new copy`);
  }
  const written = Object.entries(s.files).filter(([, l]) => compose(l, set) !== compose(l, s.mode === "address" ? NONE : before)).map(([f, l]) => { put(p, to, f, compose(l, set)); return f; });
  s.used = n; save(dir, s); return { to, files: written, chosen: n.map(named) };
}

// 4. The copy is measured like the page was, and in the same conditions, so what is different is due to the changes.
const RANK = { fail: 0, improve: 1, pass: 2 }, SERVER = /^(speed-|technical-|analytics-|legal-|robots-access|seo-sitemap|seo-canonical|seo-indexable)/;
export async function check(dir, changes, { url, said = "", language, runs = 3, bold = [], button = "", log = () => {} }) {
  const s = need(dir), p = at(dir), m = read(join(dir, "measurements.json")), all = everyone(s); if (!all.length) throw new Error("the copy has no changes yet. Make one in the copy and write it down with --done");
  const look = async (address, name) => { log(`Measuring the page ${name === "before" ? "as it was" : "with the changes"}`); const folder = join(p.top, "check", name); rmSync(folder, { recursive: true, force: true }); mkdirSync(folder, { recursive: true }); return evaluate(await measure(address, { dir: folder, runs, language: language || m.language, log: t => log("· " + t) })); };
  const remade = bold.some(x => x.place === "page" && all.includes(x.n)); let then, now, filmed = null, locked = [], toured = null; const ideas = bold.filter(x => all.includes(x.n)), shoot = async (address, phone) => { if (ideas.length) { log("Filming the hot ideas"); filmed = await film(address, phone || address, join(p.top, "check", "motion"), ideas.map(x => ({ id: x.id, place: x.place === "page" ? "opening" : x.place, tries: x.tries })), { language: language || m.language, button, tablet: s.tablet !== false, live: level > 1 }); } };
  // The whole page, from the first screen to the last, as people go through it. Those photos are also what the person sees first.
  const tour = async address => {
    const to = join(dir, "proposals"), own = { frames: to, language: language || m.language }; if (!existsSync(join(to, "today-computer-1.jpg"))) { const fresh = join(dir, "today"), has = existsSync(join(fresh, "index.html")); log("Going down the page of today"); const w = s.mode === "project" ? null : has ? await serve(fresh, existsSync(join(fresh, "phone.html")) && "phone.html") : await serve(join(p.before, s.root), s.phone); try { await walk(w ? w.url + (has ? "" : s.page.slice(s.root ? s.root.length + 1 : 0).replace(/(^|\/)index\.html$/, "$1")) : m.url, { ...own, name: "today", look: false }); } finally { w?.close(); } }
    log("Going down the whole page"); toured = await walk(address, { ...own, name: LEVELS[level], sheets: join(p.top, "check"), button, far: level > 1 || remade, tries: ideas.flatMap(x => x.tries || []) });
  };
  if (s.mode === "project") {
    if (!url) throw new Error(`this project has to be running to be measured. Start it from ${p.site} and give its address with --url`);
    now = await look(url, "after"); locked = await stuck({ computer: url, phone: url }, { language: language || m.language }); await shoot(url); await tour(url); const local = u => /^(localhost|127\.|\[::1\])/.test(new URL(u).hostname); then = m.points; if (local(url) !== local(m.url)) then = Object.fromEntries(Object.entries(then).filter(([id]) => !SERVER.test(id)));
    log("Saving both pages for the view"); await Promise.all([["today", m.url], ["after", url]].map(async ([name, u]) => { const to = join(p.top, "view", name); rmSync(to, { recursive: true, force: true }); mkdirSync(to, { recursive: true }); await capture(u, to, { language: language || m.language }); }));
  } else {
    const kept = join(p.top, "check", "before.json"), path = s.page.slice(s.root ? s.root.length + 1 : 0).replace(/(^|\/)index\.html$/, "$1"), open = async (folder, name) => { const w = await serve(join(folder, s.root), s.phone); try { return await look(w.url + path, name); } finally { w.close(); } };
    if (existsSync(kept)) then = read(kept); else { then = await open(p.before, "before"); writeFileSync(kept, JSON.stringify(then)); } now = await open(p.site, "after");
    { const w = await serve(join(p.site, s.root), s.phone); try { locked = await stuck({ computer: w.url + path, phone: w.url + path }, { language: language || m.language }); if (ideas.length) await shoot(w.url + path); await tour(w.url + path); } finally { w.close(); } }
  }
  const rank = r => RANK[r?.status], solved = [], better = [], worse = [], still = [], unsure = [];
  for (const id of Object.keys(now)) { const a = rank(then[id]), b = rank(now[id]); if (a !== undefined && now[id].status === "pending") unsure.push({ id, evidence: now[id].evidence }); if (a === undefined || b === undefined) continue; if (b > a) (b === 2 ? solved : better).push(id); // The copy of a page saved without its code is lighter than the real one: the speed is compared with the real one too.
    if (b < a && !(s.mode === "address" && /^speed-/.test(id) && rank(m.points?.[id]) <= b)) worse.push({ id, evidence: now[id].evidence }); }
  const answered = new Set(changes.flatMap(c => c.small ? c.small.filter(x => x.waiting).flatMap(x => x.points.map(p => p.id)) : c.waiting ? c.points.map(p => p.id) : []));
  changes.forEach((c, i) => { if (all.includes(i + 1)) for (const x of c.points) if (!answered.has(x.id) && x.kind === "measured" && then[x.id] && rank(now[x.id]) < 2 && !worse.some(w => w.id === x.id)) still.push({ n: i + 1, id: x.id, evidence: now[x.id].evidence }); });
  s.check = { solved, better, worse, still, unsure, passes: Object.values(now).filter(r => r.status === "pass").length, motion: [...locked, ...(filmed?.notes || []), ...toured.notes, ...echoes(p, s, toured.again, level > 1 || remade), ...(level > 1 || remade ? gone(p, s) : [])] }; save(dir, s); return { ...s.check, notes: review(s, changes, said, bold), film: filmed?.sheets || [], speeds: filmed?.speeds || [], walk: toured.sheets, shots: join(p.top, "check", "after", "screenshots") };
}
// What the page says more than once. The message can be one, but the words change: to read again what was already read is what spoils a design.
// In a new design nothing is said twice, not even what today's page repeats; the corrections alone only answer for what they add.
export function echoes(p, s, again = [], remade = false) {
  if (!again.length) return []; const flat = t => t.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, "").toLowerCase(), today = s.page ? [s.page, s.phone].filter(Boolean).map(f => flat(readFileSync(join(p.before, f), "utf8"))) : [], times = t => Math.max(0, ...today.map(x => x.split(t.replace(/\s+/g, "").toLowerCase()).length - 1));
  const more = again.filter(x => x.times > (remade ? 1 : Math.max(1, times(x.text)))); return more.length ? [`The page says the same thing twice: ${more.slice(0, 5).map(x => `“${x.text.slice(0, 60)}”${x.like ? ` and “${x.like.slice(0, 60)}”` : ""}`).join(", ")}${more.length > 5 ? ` and ${more.length - 5} more` : ""}. Each thing has one place. Leave the one that is told best; in the other place, say the next thing that people need to know, or nothing.`] : [];
}
// A page can be told in another way, but nobody may arrive and not find what was there: every link of the page is still somewhere.
export function gone(p, s) {
  if (!s.page) return []; const linksOf = html => new Map([...html.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, "").matchAll(/<a\b[^>]*?\shref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a>/gi)].map(m => [(m[1] ?? m[2]).replace(/&amp;/g, "&").trim(), m[3].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()]).filter(([u]) => u && u[0] !== "#"));
  const out = []; for (const f of [s.page, s.phone].filter(Boolean)) { const now = linksOf(readFileSync(join(p.site, f), "utf8")), fixes = new Set(everyone(s).filter(n => n < 100)), lost = [...linksOf(s.files[f] ? compose(s.files[f], fixes) : readFileSync(join(p.before, f), "utf8"))].filter(([u]) => !now.has(u)); if (lost.length) out.push(`These links of today are no longer ${f === s.phone ? "on the phone" : "on the page"}: ${lost.slice(0, 12).map(([u, t]) => t ? `“${t.slice(0, 40)}”` : u).join(", ")}${lost.length > 12 ? ` and ${lost.length - 12} more` : ""}. Give each one a place.`); }
  return out;
}
// What must not reach the page: a bracket that only the owner can fill in, or a figure that nobody gave.
export function review(s, changes, said, bold = []) {
  const all = everyone(s), notes = [], source = `${said} ${[...changes, ...bold].flatMap(c => c.texts.filter(t => t.source).map(t => t.after)).join(" ")}`;
  [...changes, ...bold].forEach((c, i) => {
    const n = c.n || i + 1; if (!all.includes(n)) { if (!c.small && !c.waiting) notes.push(`Change ${named(n)} is not in the copy: make it, or say in "waiting" what it needs. ${c.title}.`); return; }
    const added = Object.values(s.files).flatMap(l => l.filter(t => t[1] === n && !t[2]).map(t => t[0])).join(""), open = blanks(c).filter(b => added.includes(`[${b}]`)); if (open.length) notes.push(`Change ${named(n)} leaves a bracket on the page: [${open.join("], [")}]. Ask the person, or leave that text as it is today.`);
    if (s.page && s.files[s.page] && said) { const wrote = words(s.files[s.page], n), rolls = (wrote.join(" ").match(/(?<![\d.,])\d(?![\d.,])/g) || []).length > 9, loose = unsourced(wrote, source).filter(f => !(rolls && /^\d$/.test(f))); /* a counter has its digits one by one: its whole figure is in "texts" */ if (loose.length) notes.push(`Change ${named(n)} writes ${loose.map(f => `“${f}”`).join(", ")}, which ${loose.length > 1 ? "are" : "is"} not on the page or where its button leads. If it is written inside one of its pictures, say so in the "source" of that text.`); }
  });
  return notes;
}
// The words that change n puts on the page, without code or styles.
function words(list, n) {
  // A tag can be in several pieces, because its styles are cut at each ";": until it closes, nothing of it is read by people.
  const out = []; let raw = "", tag = false; for (const [t, by, gone] of list) {
    if (gone) continue; const open = !tag && t.match(/^<(script|style)\b/i); if (open) raw = open[1].toLowerCase(); else if (raw) { if (new RegExp(`^</${raw}`, "i").test(t)) raw = ""; continue; }
    const start = !tag && /^<[a-z!/]/i.test(t), was = tag || start; if (was) { tag = !t.trimEnd().endsWith(">"); continue; } if (by === n && t.trim()) out.push(t);
  }
  return out;
}

// 5. What the view needs: the page and the files it uses that some change touches.
export function forView(dir) {
  const s = state(dir), p = at(dir); if (!s) return null; const all = everyone(s), on = needs(Object.values(s.files));
  if (s.mode === "project") { const get = n => { const f = join(p.top, "view", n, "index.html"); return existsSync(f) ? readFileSync(f, "utf8") : ""; }, today = get("today"), after = get("after"); return today && after ? { ...s, all, on, today, after, base: { today: `${LEVELS[level]}/view/today/`, after: `${LEVELS[level]}/view/after/` } } : null; }
  const folder = s.page.includes("/") ? s.page.slice(0, s.page.lastIndexOf("/") + 1) : "", woven = f => s.files[f] || weave(readFileSync(join(p.before, f), "utf8")), used = {};
  for (const [f, l] of Object.entries(s.files)) if (/\.(css|js|mjs)$/i.test(f) && !l.some(t => t[0].startsWith(BLOB))) used[f] = l;
  // A page opened as a file cannot load modules: they go written inside it.
  for (const [, src] of readFileSync(join(p.site, s.page), "utf8").matchAll(/<script\b(?=[^>]*type\s*=\s*["']?module)[^>]*\ssrc\s*=\s*["']?([^"'\s>]+)/gi)) { const f = local(src, folder, s.root); if (f && !used[f] && existsSync(join(p.before, f))) used[f] = woven(f); }
  // What the changes took out of the copy is still in the page of today, for whoever leaves them out.
  const kept = Object.entries(s.files).filter(([f, l]) => l.some(t => !t[1]) && !compose(l, new Set(all))).map(([f]) => f);
  const fresh = f => { const x = join(dir, "today", f); return existsSync(x) ? readFileSync(x, "utf8") : undefined; };
  return { ...s, all, on, kept, fresh: fresh("index.html"), freshSmall: fresh("phone.html"), page: s.page, html: woven(s.page), small: s.phone ? woven(s.phone) : undefined, used, folder, base: { today: `${LEVELS[level]}/before/${folder}`, after: `${LEVELS[level]}/site/${folder}` }, roots: { today: `${LEVELS[level]}/before/${s.root ? s.root + "/" : ""}`, after: `${LEVELS[level]}/site/${s.root ? s.root + "/" : ""}` } };
}
export const local = (u, folder, root) => { if (/^([a-z][\w+.-]*:|\/\/|#)/i.test(u)) return ""; const x = new URL(u.split(/[?#]/)[0], "http://x/" + (u.startsWith("/") ? "" : folder)).pathname.slice(1); return decodeURI(u.startsWith("/") && root ? `${root}/${x}` : x); };

