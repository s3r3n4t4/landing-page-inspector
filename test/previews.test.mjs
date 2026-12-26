import { test } from "node:test"; import assert from "node:assert/strict"; import { createServer } from "node:http"; import { mkdtempSync, rmSync, existsSync, readFileSync, statSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { plan, previews } from "../src/previews.mjs"; import { report } from "../src/report.mjs"; import { merge } from "../src/score.mjs";
const c = (o = {}) => ({ title: "T", why: "", how: "h", texts: [], points: [], ...o }), x = (where, before, after) => ({ where, before, after });
test("the preview comes from the texts, from what was written, or is a Google result", () => {
  assert.deepEqual(plan(c({ texts: [x("the headline", "Old", "New"), x("a new line", "", "Added")] })).edits.map(e => [e.find, e.text]), [["Old", "New"]]);
  assert.equal(plan(c()), null); assert.equal(plan(c({ preview: { screen: "toString", edits: [{ find: "A", css: "color:red" }] } })).screen, "phone");
  const g = plan(c({ points: [{ id: "seo-title" }], texts: [x("the page title", "Old", "New")] }), { title: "Old", description: "D" }).google; assert.deepEqual([g.today.title, g.after.title, g.after.description], ["Old", "New", "D"]);
});
test("takes the before and after, keeps the site intact and does not repeat the work", async () => {
  let visits = 0; const html = `<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>x</title><style>body{margin:0;font:16px sans-serif}.bar{position:fixed;inset:auto 0 0;height:500px;background:#ccc}</style></head><body><div style="height:1500px">Top</div><h2>Our <b>old</b>\n headline</h2><div style="display:flex"><a href="#">Buy now</a><a href="#">More</a></div><details><summary>Q</summary><p>Folded answer</p></details><div style="height:1500px"></div><div class="bar">We use cookies</div></body></html>`;
  const s = createServer((q, r) => { if (q.url === "/") visits++; r.writeHead(200, { "content-type": "text/html" }); r.end(html); }); await new Promise(ok => s.listen(0, "127.0.0.1", ok)); const dir = mkdtempSync(join(tmpdir(), "lpi-test-")), at = { url: `http://127.0.0.1:${s.address().port}/`, dir };
  try {
    const changes = [c({ texts: [x("the headline, in English", "Our old headline", "<img src=x onerror=alert(1)>"), x("the headline, in Spanish", "Nuestro titular", "Otro")] }), c({ preview: { edits: [{ find: "Buy now", add: "30 days free" }] } }), c({ preview: { edits: [{ find: "Folded answer", css: "font-size:30px" }] } }), c({ preview: { edits: [{ find: "Not on the page", text: "y" }] } }), c({ preview: { screen: "desktop", edits: [{ find: "css=details" }] } }), c()];
    const a = await previews(changes, at); assert.equal(visits, 5); assert.equal(a.notes.length, 1); assert.match(a.notes[0], /change 4 .*Not on the page/);
    assert.deepEqual(a.shown.map(p => p && !!p.after), [true, true, true, null, false, null]); for (const p of a.shown.filter(p => p?.after)) { assert.ok(existsSync(p.today)); assert.ok(!readFileSync(p.today).equals(readFileSync(p.after))); assert.ok(statSync(p.after).size > 3000); }
    const again = await previews(changes.filter((_, i) => i !== 3), at); assert.equal(visits, 6, "only the change that moved to another number is taken again"); assert.equal(again.notes.length, 0);
    const out = report({ url: at.url, date: "today", dir, points: merge({ "seo-title": { status: "fail", evidence: "e" } }, {}), changes: [{ title: "T", how: "h", points: ["seo-title"], texts: [x("the headline", "Our old headline", "New")] }], previews: a.shown }); assert.equal(out.match(/<figure>/g).length, 2); assert.ok(out.includes("<summary>The new text</summary>"));
  } finally { s.closeAllConnections(); s.close(); rmSync(dir, { recursive: true, force: true }); }
});
