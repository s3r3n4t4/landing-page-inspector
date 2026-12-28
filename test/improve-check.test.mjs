import { test } from "node:test"; import assert from "node:assert/strict"; import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import * as I from "../src/improve.mjs";
test("the copy is measured in the same conditions: it says what was solved, what got worse and what is still open", async () => {
  const source = mkdtempSync(join(tmpdir(), "lpi-test-")), dir = mkdtempSync(join(tmpdir(), "lpi-test-")), PAGE = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Home</title></head><body style="background:#fff;color:#111"><h1>Fresh bread</h1><p class="line">We bring it to your door every morning.</p><a href="#order" style="display:block;padding:14px">Order bread</a><h2 id="order">Order</h2></body></html>`, p = (id, kind = "measured") => ({ id, kind });
  try {
    writeFileSync(join(source, "index.html"), PAGE); writeFileSync(join(dir, "measurements.json"), JSON.stringify({ url: "http://localhost:1/", page: { title: "Home" }, points: {} })); writeFileSync(join(dir, "page-text.md"), "H1 Fresh bread\n");
    const x = await I.start(dir, { source }), f = join(x.folder, "index.html"), edit = (a, b) => writeFileSync(f, readFileSync(f, "utf8").replace(a, b));
    edit("<title>Home", `<meta name="description" content="Bread"><title>Miga Bakery: fresh bread at your door`); I.done(dir, 1, 3); edit(`<p class="line">`, `<p class="line" style="color:#ddd">`); I.done(dir, 2, 3);
    const r = await I.check(dir, [{ title: "A", texts: [], points: [p("seo-title"), p("seo-description")] }, { title: "B", texts: [], points: [p("robots-structured-data")], waiting: "Your address." }, { title: "C", texts: [], points: [], waiting: "x" }], { runs: 1 });
    assert.deepEqual(r.solved, ["seo-title"]); assert.deepEqual(r.better, ["seo-description"], "better is not solved"); assert.deepEqual(r.worse.map(w => w.id), ["accessibility-contrast"]); assert.deepEqual(r.still.map(w => [w.n, w.id]), [[1, "seo-description"]], "what already says what it needs is not repeated"); assert.deepEqual(r.notes, []);
    I.undo(dir, 2); assert.equal(I.state(dir).check, undefined, "the measurement no longer matches the copy");
  } finally { for (const d of [source, dir]) rmSync(d, { recursive: true, force: true }); }
});
