import { test } from "node:test"; import assert from "node:assert/strict";
import { weave, compose, record, forget, needs, carry } from "../src/weave.mjs";
const S = (...n) => new Set(n);
test("each change can be left out, in any combination", () => {
  const base = `<html>\n<h1>Old</h1>\n<p>One</p>\n<p>Two</p>\n<a href="#">More</a>\n</html>`, edits = [t => t.replace("Old", "New"), t => t.replace("<p>Two</p>", "<p>Extra</p>\n<p>Two</p>"), t => t.replace(`<a href="#">More</a>\n`, ""), t => t.replace("One", "Uno")];
  let w = weave(base), text = base; edits.forEach((f, i) => { text = f(text); w = record(w, text, i + 1); });
  for (let m = 0; m < 16; m++) { const on = [1, 2, 3, 4].filter(n => m & 1 << n - 1); assert.equal(compose(w, S(...on)), on.reduce((t, n) => edits[n - 1](t), base), `with ${on}`); }
  assert.deepEqual(needs([w]), {});
});
test("a change that is written over another one, or inside it, says that it needs it", () => {
  let w = record(weave("<a>x</a><b>y</b>"), "<a>x</a><i>1</i><b>y</b>", 1); w = record(w, "<a>x</a><i>2</i><b>y</b>", 2); assert.deepEqual(needs([w]), { 2: [1] });
  w = record(weave("<a>x</a>"), "<a>x</a><div><i>1</i></div>", 1); w = record(w, "<a>x</a><div><b>n</b><i>1</i></div>", 2); assert.deepEqual(needs([w]), { 2: [1] });
});
test("a change can be corrected after the next ones, or forgotten", () => {
  let w = record(record(weave("a\nb\nc\n"), "A\nb\nc\n", 1), "A\nb\nC\n", 2); w = record(w, "AA\nb\nC\n", 1);
  assert.equal(compose(w, S(1, 2)), "AA\nb\nC\n"); assert.equal(compose(w, S(2)), "a\nb\nC\n"); assert.equal(compose(w, S(1)), "AA\nb\nc\n");
  assert.equal(compose(forget(w, 1), S(1, 2)), "a\nb\nC\n"); assert.equal(w.length, 5, "what a change wrote and took back itself is not kept");
});
test("nothing is lost with long random texts", () => {
  let r = 7; const n = k => (r = (r * 48271) % 2147483647) % k, texts = [Array.from({ length: 400 }, () => `<p>${n(9)}</p>\n`)];
  for (let k = 1; k <= 5; k++) { const t = [...texts.at(-1)]; for (let i = 0; i < 12; i++) t.splice(n(t.length), n(4), ...Array.from({ length: n(4) }, () => `<p>${n(9)}</p>\n`)); texts.push(t); }
  let w = weave(texts[0].join("")); texts.slice(1).forEach((t, i) => { w = record(w, t.join(""), i + 1); assert.equal(compose(w, S(1, 2, 3, 4, 5)), t.join("")); assert.equal(compose(w, S()), texts[0].join("")); });
});
test("a file rewritten from top to bottom is replaced whole", () => {
  const a = Array.from({ length: 4000 }, (_, i) => `a${i}\n`).join(""), b = Array.from({ length: 4000 }, (_, i) => `b${i}\n`).join(""), w = record(weave(a), b, 1); assert.equal(compose(w, S(1)), b); assert.equal(compose(w, S()), a);
});
test("a change made in one version of the page is made in the other", () => {
  const a = `<head></head><nav><a>Menu</a></nav><h1 style="x:1">Old</h1><p>Go</p><ul><li>Go</li></ul><i>only here</i>`, b = `<head></head><button></button><h1 style="x:2">Old</h1><p>Go</p><ul><li>Go</li></ul>`;
  const go = f => carry(a, f(a), b); assert.equal(go(t => t.replace(`<h1 style="x:1">Old`, `<h1 class="n" style="x:1">New`)).text, b.replace(`<h1 style="x:2">Old`, `<h1 class="n" style="x:2">New`), "it keeps its own measures");
  assert.equal(go(t => t.replace("<li>Go", "<li>Stop")).text, b.replace("<li>Go", "<li>Stop")); assert.equal(go(t => t.replace("</head>", "<style>a{}</style></head>")).text, b.replace("</head>", "<style>a{}</style></head>"));
  const r = go(t => t.replace("only here", "changed").replace("<p>Go", "<p>Now")); assert.equal(r.text, b.replace("<p>Go", "<p>Now")); assert.deepEqual(r.left, ["changed"]);
});
test("a block of style between two of another change holds by itself", () => {
  let w = record(weave("<head></head>"), "<head><style>.a{top:0}</style><style>.b{top:0}</style></head>", 1); w = record(w, "<head><style>.a{top:0}</style><style>.c{top:0}</style><style>.b{top:0}</style></head>", 2); assert.deepEqual(needs([w]), {}); assert.equal(compose(w, S(2)), "<head><style>.c{top:0}</style></head>");
});
test("two buttons that look alike are not the same place", () => {
  const button = "<div><a>Get the app</a></div>", a = `<h1>Bank and more</h1><p>For people here</p>${button}<h2>Your money</h2><p>Buy and send</p><h2>Join us today</h2>${button}<h2>Choose a plan</h2>`, b = `<h1>Bank and more</h1><p>For people here</p><section><i></i><a>Get the app</a></section><h2>Your money</h2><p>Buy and send</p><h2>Join us today</h2>${button}<h2>Choose a plan</h2>`;
  const r = carry(a, a.replace("</a></div>", "</a><b>4.7 of 5</b></div>"), b); assert.ok(!/Join us today<\/h2><div><a>Get the app<\/a><b>/.test(r.text), "not in the other button"); assert.ok(r.left.length === 1 || /more<\/h1>.*4\.7 of 5.*Your money/.test(r.text));
});

test("a piece can be corrected and written down again without tying it to the ones that live in it", () => {
  const A = new Set([101, 102]), l = record(weave("<body>\n</body>"), "<body>\n<main>\n<h1>One</h1>\n</main>\n</body>", 101, 1), two = record(l, "<body>\n<main>\n<h1>One</h1>\n<i>Moves</i>\n<b>More</b>\n</main>\n</body>", 102, 2); assert.deepEqual(needs([two]), { 102: [101] });
  const text = "<body>\n<main>\n<h1>Other</h1>\n<i>Goes</i>\n<b>More</b>\n</main>\n</body>", loop = record(two, text, 101, 3), good = record(two, text, 101, 3, new Set([102])); assert.deepEqual(needs([loop])[101], [102], "this is what tied them"); assert.deepEqual(needs([good]), { 102: [101] });
  assert.equal(compose(good, A), text); assert.equal(compose(good, new Set([101])), "<body>\n<main>\n<h1>Other</h1>\n</main>\n</body>");
});
