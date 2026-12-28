// Two pages do not get the same idea with other colours.
import test from "node:test"; import assert from "node:assert/strict"; import { mkdtempSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { already, formula, lacking, readMark, remember, repeats, sayRepeat, works, fileOf, start, startOf, strays, unruly, worn, RULES, WORDS } from "../src/memory.mjs";
const mark = (image, people, moves, ends, from = "a sentence") => ({ from, image, people, moves, ends }), idea = (id, m, more = {}) => ({ id, title: `Idea ${id}`, place: "opening", leap: false, mark: readMark(m), ...more });
const home = async run => { const d = mkdtempSync(join(tmpdir(), "lpi-memory-")), was = process.env.LPI_HOME; process.env.LPI_HOME = join(d, "home"); try { await run(d); } finally { if (was === undefined) delete process.env.LPI_HOME; else process.env.LPI_HOME = was; rmSync(d, { recursive: true, force: true }); } };
const sun = mark("day and night", "scroll", "falls", "one thing is left");
test("the mark of an idea says where it comes from and uses the words", () => {
  assert.deepEqual(lacking(readMark(sun)), []); assert.deepEqual(lacking(readMark(undefined)), ["from", "image", "people", "moves", "ends"]); assert.match(lacking(readMark({ ...sun, image: "sunset" }))[0], /image \(“sunset” is not one of the words\)/); assert.deepEqual(lacking(readMark({ ...sun, image: " Day and Night " })), []);
});
test("the main idea of another page does not come back with other words around it", () => home(d => {
  assert.equal(already(join(d, "b"), 1), ""); assert.ok(remember(join(d, "a"), 1, "bakery.com", [idea("A", sun, { leap: true }), idea("B", mark("taking apart", "watch", "opens", "the result is ready"))]));
  const other = join(d, "b"), same = repeats([idea("A", mark("day and night", "press", "falls", "everything stops"), { leap: true })], other, 1); assert.equal(same.length, 1); assert.match(sayRepeat(same[0]), /“Idea A”, made for bakery\.com \(image: day and night, moves: falls\)/);
  assert.deepEqual(repeats([idea("A", mark("map", "scroll", "travels", "everything stops"), { leap: true })], other, 1), [], "one thing in common is fine"); assert.deepEqual(repeats([idea("A", mark("map", "scroll", "travels", "one thing is left"), { leap: true })], other, 1), [], "taking part and ending alike is not the same idea");
  assert.deepEqual(repeats([idea("C", mark("taking apart", "watch", "cuts", "everything stops"))], other, 1), [], "a small piece may share two"); assert.equal(repeats([idea("C", mark("taking apart", "watch", "opens", "everything stops"))], other, 1).length, 1);
  assert.deepEqual(repeats([idea("A", sun, { leap: true })], join(d, "a"), 1), [], "its own page does not count"); assert.equal(repeats([idea("A", sun, { leap: true })], join(d, "a"), 2).length, 1, "the other version of the same page does");
  assert.equal(repeats([idea("A", mark("map", "drag", "folds", "everything stops")), idea("B", mark("map", "drag", "folds", "it goes on without you"))], other, 1).length, 1, "nor twice in one page");
  assert.match(already(other, 1), /used up[\s\S]*bakery\.com[\s\S]*\* Idea A\. day and night \/ scroll \/ falls/);
}));
test("it is written once for each page, and a broken file does not stop anything", () => home(d => {
  const a = join(d, "a"); remember(a, 1, "x.com", [idea("A", sun)]); remember(a, 1, "x.com", [idea("A", sun), idea("B", mark("map", "drag", "folds", "everything stops"))]); assert.equal(works().length, 1); assert.equal(works()[0].ideas.length, 2); assert.equal(remember(a, 1, "x.com", [idea("A", {})]), "", "nothing without its mark");
  writeFileSync(fileOf(), "{ broken"); assert.deepEqual(works(), []); assert.deepEqual(repeats([idea("A", sun)], a, 1), []);
}));
test("always the same parts in the same order is also a habit", () => home(d => {
  const l = ["opening", "component", "footer"].map((place, i) => idea("ABC"[i], sun, { place })); remember(join(d, "a"), 1, "a.com", l); assert.equal(formula(l, join(d, "c"), 1), ""); remember(join(d, "b"), 1, "b.com", l);
  assert.match(formula(l, join(d, "c"), 1), /opening, component, footer\. Is it what this page needs/); assert.equal(formula(l.slice(1), join(d, "c"), 1), "");
}));
test("where to start is drawn, stays, and is not the same for everyone", () => home(d => {
  const only = ["The three cuts on the crust", "“Dark, dense, five seeds”", "Two exact hours, 6 pm and 8 am", "The empty line of the order", "The name, which means crumb"], a = join(d, "a"), one = start(a, 1, only); assert.equal(one.things.length, 2); assert.equal(one.people.length, 3); assert.deepEqual(start(a, 1, only), one, "asking twice does not change it");
  const two = start(a, 2, only); assert.ok(!two.things.some(x => one.things.includes(x)), "the second level starts from other things"); assert.ok(!start(a, 1, only, true).things.some(x => one.things.includes(x)), "again is another one"); assert.deepEqual(startOf(a, 2), two);
  const six = [...only, "The smell at six"]; const b = join(d, "b"), had = [1, 2].flatMap(n => start(b, n, six).things), three = start(b, 3, six); assert.equal(new Set([...had, ...three.things]).size, 6, "each version starts from its own things"); assert.equal(three.rules.length, 3); assert.equal(one.rules, undefined); assert.ok(three.rules.every(r => RULES.includes(r)));
  assert.deepEqual(unruly(three.rules[1], three), []); assert.match(unruly(RULES.find(r => !three.rules.includes(r)), three)[0], /has to break one of these/); assert.deepEqual(unruly("x", one), []);
  remember(join(d, "l"), 3, "l.com", [idea("A", mark("map", "hold", "cuts", "everything stops"), { leap: true, rule: RULES[0] })]); assert.deepEqual(worn(a), [RULES[0]]); assert.deepEqual(worn(join(d, "l")), []); assert.match(already(a, 1), /l\.com \(Lava\)[\s\S]*It broke: the page goes down/); for (let i = 0; i < 20; i++) assert.ok(!start(join(d, "z" + i), 3, only).rules.includes(RULES[0]), "the rule of the last page does not come out");
  const all = new Set(Array.from({ length: 40 }, (_, i) => [...start(join(d, "x" + i), 1, only).things].sort().join())); assert.ok(all.size > 4, String(all.size));
  remember(join(d, "old"), 1, "o.com", ["press", "drag"].map((p, i) => idea("AB"[i], mark("map", p, "folds", "everything stops"), { leap: true }))); for (let i = 0; i < 20; i++) assert.ok(!start(join(d, "y" + i), 1, only).people.some(p => p === "press" || p === "drag"), "ways that are used up are not drawn");
  const from = { things: only.slice(0, 2), people: ["watch", "type", "hold"] }; assert.deepEqual(strays(readMark({ ...sun, from: "the three cuts on the crust, all of them", people: "type" }), from), []); assert.equal(strays(readMark({ ...sun, from: only[3], people: "press" }), from).length, 2); assert.equal(strays(readMark({ ...sun, from: only[3], people: "press" }), from, false).length, 1, "a small piece also comes out of the lot, in the way it likes"); assert.deepEqual(strays(readMark(sun), null), []);
}));
