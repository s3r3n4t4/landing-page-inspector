import { test } from "node:test"; import assert from "node:assert/strict"; import { createServer } from "node:http"; import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { dirname, join } from "node:path"; import { pathToFileURL } from "node:url";
import * as I from "../src/improve.mjs"; import { inHtml, inCss } from "../src/capture.mjs"; import { view } from "../src/view.mjs"; import { openBrowser, wait } from "../src/browser.mjs";
const c = (title, o = {}) => ({ title, why: "", how: "h", texts: [], points: [], waiting: "", ...o }), x = (where, before, after) => ({ where, before, after });
const folder = files => { const d = mkdtempSync(join(tmpdir(), "lpi-test-")); for (const [f, t] of Object.entries(files)) { mkdirSync(dirname(join(d, f)), { recursive: true }); writeFileSync(join(d, f), t); } return d; };
const review = (url, h1, o = {}) => folder({ "measurements.json": JSON.stringify({ url, page: { title: "Home" }, points: {}, ...o }), "page-text.md": `## Headings\nH1 ${h1}\n` });
const PAGE = `<!DOCTYPE html>\n<html lang="en"><head><title>Home</title><link rel="stylesheet" href="/a.css"><link rel="stylesheet" href="/b.css" crossorigin="anonymous"><script type="module" src="/m.js"></script></head>\n<body>\n<h1>Old &amp; grey</h1>\n<p>One</p>\n<img src="/i.png" alt="">\n<p id="made"></p>\n</body></html>\n`;
const project = () => folder({ "public/index.html": PAGE, "public/a.css": "h1{color:rgb(9,9,9)}\n", "public/b.css": "#made{color:rgb(1,2,3)}\n", "public/m.js": `document.querySelector("#made").textContent = "made by code";\n`, "public/i.png": Buffer.from([137, 80, 0, 1]), ".env": "KEY=1", "node_modules/x.js": "1", "readme.md": "a\r\nb\r\n" });
const edit = (dir, f, g) => { const p = join(dir, "improved/site", f); writeFileSync(p, g(readFileSync(p, "utf8"))); };

test("the project is only written when the person asks, and only with what they chose", async () => {
  const source = project(), dir = review("http://localhost:1/", "Old & grey"), get = f => readFileSync(join(source, f), "utf8");
  try {
    const s = await I.start(dir, { source }); assert.equal(s.mode, "site"); assert.equal(s.page, "public/index.html"); assert.equal(s.root, "public"); assert.match(s.notes[0], /\.env/); assert.ok(!existsSync(join(s.folder, ".env")) && !existsSync(join(s.folder, "node_modules")));
    await assert.rejects(I.start(dir, { source }), /already a copy/); assert.throws(() => I.done(dir, 1, 4), /nothing is different/);
    edit(dir, "public/index.html", t => t.replace("Old &amp; grey", "New")); assert.deepEqual(I.done(dir, 1, 4).files, ["public/index.html"]);
    edit(dir, "public/a.css", t => t.replace("9,9,9", "1,1,1")); edit(dir, "readme.md", () => "a\nc\n"); assert.deepEqual(I.done(dir, 2, 4).files.sort(), ["public/a.css", "readme.md"]); assert.equal(readFileSync(join(s.folder, "readme.md"), "utf8"), "a\r\nc\r\n", "the file keeps its line endings");
    writeFileSync(join(s.folder, "public/i.png"), Buffer.from([1, 2, 0, 3])); writeFileSync(join(s.folder, "public/new.txt"), "n"); I.done(dir, 3, 4); assert.throws(() => I.done(dir, 9, 4), /does not exist/);
    edit(dir, "public/index.html", t => t.replace("<h1>New", "<h1>Newer")); I.done(dir, 4, 4); assert.equal(get("public/index.html"), PAGE, "nothing is written yet");
    assert.throws(() => I.use(dir, "4"), /written on top of 1/); assert.throws(() => I.use(dir, "7"), /has changes 1, 2, 3, 4/); assert.throws(() => I.undo(dir, 1), /change 4 is written on top of 1/);
    I.use(dir, "1,3"); assert.match(get("public/index.html"), /<h1>New</); assert.match(get("public/a.css"), /9,9,9/); assert.equal(get("public/new.txt"), "n"); assert.deepEqual([...readFileSync(join(source, "public/i.png"))], [1, 2, 0, 3]);
    I.use(dir, "2"); assert.match(get("public/index.html"), /Old/); assert.match(get("public/a.css"), /1,1,1/); assert.ok(!existsSync(join(source, "public/new.txt"))); assert.deepEqual([...readFileSync(join(source, "public/i.png"))], [137, 80, 0, 1]);
    I.use(dir, "none"); assert.equal(get("public/index.html"), PAGE); assert.equal(get("public/a.css"), "h1{color:rgb(9,9,9)}\n"); assert.equal(get("readme.md"), "a\r\nb\r\n");
    writeFileSync(join(source, "public/a.css"), "mine"); assert.throws(() => I.use(dir, "all"), /changed in the project .*public\/a\.css/); assert.equal(get("public/index.html"), PAGE, "all or nothing"); assert.equal(get("public/a.css"), "mine");
    I.undo(dir, 4); I.undo(dir, 1); assert.equal(readFileSync(join(s.folder, "public/index.html"), "utf8"), PAGE); assert.deepEqual(I.everyone(I.state(dir)), [2, 3]);
  } finally { for (const d of [source, dir]) rmSync(d, { recursive: true, force: true }); }
});
test("says what must not reach the page", async () => {
  const source = project(), dir = review("http://localhost:1/", "Old & grey");
  try {
    await I.start(dir, { source }); edit(dir, "public/index.html", t => t.replace("<p>One</p>", `<p>From $45, by [your name]</p>\n<b style="--x:88px;--y:66px" data-n="55">Hi</b><style>p{margin:77px}</style>`)); I.done(dir, 1, 3);
    const n = I.review(I.state(dir), [c("A", { texts: [x("the line", "", "From $45, by [your name]")] }), c("B"), c("C", { waiting: "a photo" })], "One 30 days"); assert.equal(n.length, 3); assert.match(n[0], /\[your name\]/); assert.match(n[1], /“\$45”/); assert.doesNotMatch(n[1], /77|88|66|55/, "measures inside a tag or a style are not figures that people read"); assert.match(n[2], /Change 2 is not in the copy/);
    edit(dir, "public/index.html", t => t.replace("Hi</b>", `Hi</b><div>${[..."0123456789012"].map(d => `<i>${d}</i>`).join("")}</div>`)); I.done(dir, 1, 3); assert.doesNotMatch(I.review(I.state(dir), [c("A", { texts: [x("the line", "", "From $45, by [your name]")] }), c("B"), c("C", { waiting: "a photo" })], "One 30 days").join(" "), /“\d”/, "a counter has its digits one by one");
  } finally { for (const d of [source, dir]) rmSync(d, { recursive: true, force: true }); }
});
test("in the view, each change goes and comes back, and the links do not leave it", async () => {
  const source = project(), dir = review("http://localhost:1/", "Old & grey"), nav = await openBrowser();
  try {
    await I.start(dir, { source }); edit(dir, "public/index.html", t => t.replace("Old &amp; grey", "New")); I.done(dir, 1, 4); edit(dir, "public/a.css", t => t.replace("9,9,9", "1,1,1")); I.done(dir, 2, 4); edit(dir, "public/index.html", t => t.replace("<title>Home", "<title>Better")); I.done(dir, 3, 4);
    const f = join(dir, "improved.html"); writeFileSync(f, view(I.forView(dir), [c("One </script><b>"), c("Two", { texts: [x("h", "Old & grey", "New")] }), c("Three"), c("Four", { waiting: "Two quotes" }), c("Smaller fixes", { small: [{ how: "Tidy.", waiting: "", points: [] }, { how: "Add a photo.", waiting: "A photo.", points: [] }], waiting: "A photo." })], { url: "https://x.com/", command: "cmd" }));
    const t = await nav.newTab({ width: 1300, height: 800, language: "en" }); await t.goTo(pathToFileURL(f).href); const ready = async () => { for (let i = 0; i < 50 && !await t.evaluate(() => document.documentElement.dataset.ready); i++) await wait(100); await wait(400); }; await ready();
    const see = () => t.evaluate(() => { const p = n => { const d = document.querySelector(n).contentDocument, h = d.querySelector("h1"); return [h.textContent, d.defaultView.getComputedStyle(h).color, d.querySelector("#made").textContent]; }; return { own: ["#today", "#after"].map(n => { const d = document.querySelector(n).contentDocument; return d.defaultView.getComputedStyle(d.querySelector("#made")).color; }), today: p("#today"), after: p("#after"), show: [...document.querySelectorAll(".show")].map(b => b.textContent), use: document.querySelector("#use").textContent, waiting: [...document.querySelectorAll(".left")].map(e => e.textContent) }; });
    assert.deepEqual(await see(), { own: ["rgb(1, 2, 3)", "rgb(1, 2, 3)"], today: ["Old & grey", "rgb(9, 9, 9)", "made by code"], after: ["New", "rgb(1, 1, 1)", "made by code"], show: ["Show me", "Show me", "It cannot be seen on the page"], use: "Use this page", waiting: ["4. FourTwo quotes", "Smaller fixesAdd a photo. Needs: a photo."] });
    await t.evaluate(() => document.querySelector("#c1").click()); await wait(700); let s = await see(); assert.deepEqual([s.after.slice(0, 2), s.show[0], s.use], [["Old & grey", "rgb(1, 1, 1)"], "Left out", "Use 2 changes"]);
    await t.evaluate(() => { document.querySelector("#c1").click(); document.querySelector("#c2").click(); }); await wait(700); s = await see(); assert.deepEqual(s.after.slice(0, 2), ["New", "rgb(9, 9, 9)"]);
    assert.equal(t.events.filter(e => e.method === "Runtime.exceptionThrown").length, 0);
  } finally { await nav.close(); for (const d of [source, dir]) rmSync(d, { recursive: true, force: true }); }
});
test("addresses point at the saved file or at the site", () => {
  const m = new Map([["https://a.com/i.png?w=1&h=2", "i.png"], ["https://a.com/s.css", "s.css"]]), h = t => inHtml(t, "https://a.com/en/", "https://a.com/en/", m);
  assert.equal(h(`<img src="/i.png?w=1&amp;h=2" srcset="/i.png?w=1&amp;h=2 1x, big.png 2x">`), `<img src="files/i.png" srcset="files/i.png 1x, https://a.com/en/big.png 2x">`);
  assert.equal(inHtml(`<img srcset="/i.png?w=1&amp;h=2 1x, big.png 2x">`, "https://a.com/en/", "https://a.com/en/", m, true), `<img srcset="files/i.png 1x">`, "a copy without code does not depend on the site");
  assert.equal(h(`<a href="#x">a</a><a href="/en/#y">b</a><a href="../z">c</a><a href='mailto:a@b.c'>d</a>`), `<a href="#x">a</a><a href="#y">b</a><a href="https://a.com/z">c</a><a href="mailto:a@b.c">d</a>`);
  assert.equal(h(`<base href="/"><script>if (a<b) x = '<img src="/i.png">'</script><div style="background:url('/i.png?w=1&amp;h=2')">`).includes(`x = '<img src="/i.png">'`), true); assert.equal(inCss(`a{b:url(i.png?w=1&h=2)}@import "s.css";c{d:url(data:x)}`, "https://a.com/", m, ""), `a{b:url("i.png")}@import "s.css";c{d:url("data:x")}`);
});
