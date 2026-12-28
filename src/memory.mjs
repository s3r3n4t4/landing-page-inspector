// What was already made for other pages, so that the next one is not the same idea with other colours.
// It lives on this computer, outside the project, and it is never sent anywhere: it has the names of the sites.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomInt } from "node:crypto";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
const home = () => process.env.LPI_HOME || join(homedir(), ".landing-page-inspector"), LAST = 15;
export const fileOf = () => join(home(), "made.json");
// The words are few on purpose: two ideas told with different words can still be the same one.
export const WORDS = {
  image: ["day and night", "doorway", "journey", "growth", "building", "taking apart", "machine", "transformation", "game", "map", "document", "lettering", "conversation", "collection", "body", "nature", "light", "sound", "scale", "crowd", "handmade", "one object", "texture", "other"],
  people: ["watch", "scroll", "press", "drag", "type", "choose", "draw", "hold"],
  moves: ["falls", "rises", "grows", "passes through", "travels", "turns", "opens", "cuts", "joins", "changes into", "fills", "lights up", "writes itself", "folds", "swings", "multiplies", "gives way", "goes quiet"],
  ends: ["back to the start", "the result is ready", "everything stops", "it is yours to finish", "one thing is left", "it opens the next part", "it goes on without you"],
};
// What every page does without thinking. Lava breaks one of these on purpose, and not the same one as the last pages.
export const RULES = ["the page goes down", "the letters are only for reading", "the background stays behind", "the menu is a list", "everyone sees the same page", "the page waits for people", "one thing comes after another", "the page ends at the edge of the screen", "the button stays in its box", "the pictures stay in their frames", "the page forgets what people did"];
const KEYS = Object.keys(WORDS), t = v => String(v || "").trim(), low = v => t(v).toLowerCase();
export const readMark = x => ({ from: t(x?.from), ...Object.fromEntries(KEYS.map(k => [k, low(x?.[k])])) });
// What is missing in the mark of an idea, or is not one of the words.
export function lacking(m) { return [...(m.from ? [] : ["from"]), ...KEYS.filter(k => !WORDS[k].includes(m[k])).map(k => m[k] ? `${k} (“${m[k]}” is not one of the words)` : k)]; }
export const works = () => { try { const l = JSON.parse(readFileSync(fileOf(), "utf8")); return Array.isArray(l) ? l : []; } catch { return []; } };
const here = (w, dir, level) => resolve(w.folder) === resolve(dir) && w.level === level, others = (dir, level) => works().filter(w => !here(w, dir, level)).slice(-LAST);
// That people take part in the same way and that it ends alike does not make two ideas the same: what they see or what it does has to be the same too.
const alike = same => same.some(k => k === "image" || k === "moves");
const shared = (a, b) => KEYS.filter(k => a[k] && a[k] === b[k] && a[k] !== "other");
// The main idea may share one thing with another main idea; the smaller pieces, up to two. In one page, two pieces are not the same trick either.
export function repeats(ideas, dir, level) {
  const out = []; ideas.forEach((x, i) => {
    if (lacking(x.mark).length) return; for (const w of others(dir, level)) for (const y of w.ideas) { const same = shared(x.mark, y), most = x.leap && y.leap ? 1 : 2; if (same.length > most && alike(same)) { out.push({ id: x.id, title: x.title, with: `“${y.title}”, made for ${w.site}`, same: same.map(k => `${k}: ${x.mark[k]}`) }); return; } }
    for (const y of ideas.slice(0, i)) { const same = shared(x.mark, y.mark); if (same.length > 2) { out.push({ id: x.id, title: x.title, with: `${y.id}, on this same page`, same: same.map(k => `${k}: ${x.mark[k]}`) }); return; } }
  }); return out;
}
// The rule that Lava breaks: the last three pages did not break the same one.
export const worn = dir => works().filter(w => w.level === 3 && resolve(w.folder) !== resolve(dir)).slice(-3).flatMap(w => w.ideas.map(y => y.rule)).filter(Boolean);
export const sayRepeat = r => `${r.id}, “${r.title}”, is too much like ${r.with} (${r.same.join(", ")}). Go back to what only this brand has, and find another one. Changing the words of its mark without changing the idea is cheating the person who asked for it.`;
// The parts of the page that were used, in order. Always the same parts is also a formula.
export function formula(ideas, dir, level) { const shape = l => l.map(x => x.place).join(", "), now = shape(ideas), last = others(dir, level).filter(w => w.level === level).slice(-2); return now && last.length === 2 && last.every(w => shape(w.ideas) === now) ? `The last two pages were made with the same parts in the same order: ${now}. Is it what this page needs, or a habit of yours?` : ""; }
export function remember(dir, level, site, ideas) {
  const l = works().filter(w => !here(w, dir, level)), ready = ideas.filter(x => !lacking(x.mark).length), layout = ideas.find(x => x.layout)?.layout; if (!ready.length) return ""; l.push({ site, folder: resolve(dir), level, date: new Date().toISOString().slice(0, 10), ...(layout && { layout }), ideas: ready.map(x => ({ title: x.title, place: x.place, leap: Boolean(x.leap), ...x.mark, ...(x.rule && { rule: x.rule }) })) });
  try { mkdirSync(home(), { recursive: true }); writeFileSync(fileOf(), JSON.stringify(l.slice(-60), null, 2)); return fileOf(); } catch { return ""; }
}
export function already(dir, level) {
  const l = others(dir, level); if (!l.length) return ""; return `Already made for other pages. None of this is a starting point: it is what is used up.\n${l.map(w => `  ${w.site}${{ 2: " (On fire)", 3: " (Lava)" }[w.level] || ""}${w.layout ? `. Its layout: ${w.layout}` : ""}\n${w.ideas.map(y => `    ${y.leap ? "* " : "- "}${y.title}. ${KEYS.map(k => y[k]).join(" / ")}${y.rule ? `. It broke: ${y.rule}` : ""}`).join("\n")}`).join("\n")}`;
}
// Where to start. The same brand, read twice, takes to the same idea: the first good one is the first good one for everybody.
// So the program draws lots: two of the five things that only this brand has, and three ways of taking part. The main idea comes out of there.
const drawn = dir => join(dir, "brand", "start.json"), deal = (l, n) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
export const startOf = (dir, level) => { try { return JSON.parse(readFileSync(drawn(dir), "utf8"))[level] || null; } catch { return null; } };
export function start(dir, level, only, again) {
  const now = startOf(dir, level); if (now && !again && now.things.every(x => only.includes(x))) return now; const rest = [1, 2, 3].filter(n => n !== level).flatMap(n => startOf(dir, n)?.things || []), had = [...(now?.had || []), ...(now?.things || [])];
  // First what was not drawn before, nor for the other versions of this page; then what only another version used. And the ways that the last main ideas did not use.
  const turn = x => (now?.things.includes(x) ? 4 : 0) + (had.includes(x) ? 2 : 0) + (rest.includes(x) ? 1 : 0), things = deal(only, only.length).sort((a, b) => turn(a) - turn(b)).slice(0, 2);
  const led = others(dir, level).flatMap(w => w.ideas.filter(y => y.leap).map(y => y.people)).slice(-4), quiet = ["watch", "scroll"], hands = WORDS.people.filter(p => !quiet.includes(p)), free = (l, n) => { const left = l.filter(p => !led.includes(p)); return deal(left.length >= n ? left : l, n); }, people = [...free(quiet, 1), ...free(hands, 2)];
  let all = {}; try { all = JSON.parse(readFileSync(drawn(dir), "utf8")); } catch { /* the first time */ } const old = worn(dir), rules = level === 3 && { rules: deal(RULES.filter(r => !old.includes(r) && !now?.rules?.includes(r)), 3) }, made = { things, people, ...rules, had: had.slice(-3), times: (now?.times || 0) + 1 }; mkdirSync(join(dir, "brand"), { recursive: true }); writeFileSync(drawn(dir), JSON.stringify({ ...all, [level]: made }, null, 2)); return made;
}
// Lava also breaks one of the rules that came out.
export const unruly = (rule, begin) => begin?.rules && !begin.rules.includes(rule) ? [`it has to break one of these: ${begin.rules.map(r => `“${r}”`).join(", ")}. Say which one in "rule"`] : [];
const bare = v => low(v).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
// What an idea has that was not drawn: all of them come out of those things, or the one that everybody finds comes back as a small piece. The ways of taking part are for the main one.
export function strays(mark, begin, main = true) {
  if (!begin) return []; const from = bare(mark.from), out = []; if (!begin.things.some(x => { const y = bare(x).slice(0, 24); return from.includes(y) || (from.length > 11 && bare(x).includes(from)); })) out.push(`it has to come out of ${begin.things.map(x => `“${x}”`).join(" or ")}. Copy the one you used in "from"`);
  if (main && !begin.people.includes(mark.people)) out.push(`people have to ${begin.people.join(", ")}`); return out;
}
export const sayStart = b => `Where to start, by lot. Every idea comes out of one of these two:\n${b.things.map(x => `  - ${x}`).join("\n")}\nIn the main one, people ${b.people.join(", or ")}; in the others, as you like.\n${b.rules ? `And the page breaks one of these, which every page obeys without thinking:\n${b.rules.map(r => `  - ${r}`).join("\n")}\n` : ""}If after ten honest ideas nothing here is worth it, draw again: --ideas --again`;
