// Some pages go down inside a box, and the page itself never moves: they have to be seen whole.
import { test } from "node:test"; import assert from "node:assert/strict"; import { mkdtempSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { pathToFileURL } from "node:url";
import { openBrowser, wait } from "../src/browser.mjs";
test("a page that goes down inside a box is seen whole, and its bar stays on top", async () => {
  const d = mkdtempSync(join(tmpdir(), "lpi-box-")), b = await openBrowser(), css = "*{margin:0}html,body,#app{height:100%;overflow:hidden}#app{position:fixed;inset:0;display:flex;flex-direction:column}#bar{height:64px;flex:none;background:#222}#box{flex:1;overflow-y:auto}section{height:700px}#side{position:fixed;right:0;top:100px;width:200px;height:200px;overflow:auto}", page = (name, more) => { writeFileSync(join(d, name), `<!DOCTYPE html><meta name="viewport" content="width=device-width"><style>${css}</style><div id="app"><div id="bar">Bar</div><div id="box">${"<section>Part</section>".repeat(5)}</div></div>${more}`); return pathToFileURL(join(d, name)).href; };
  const see = async (url, more) => { const t = await b.newTab({ width: 1200, height: 800, ...more }); await t.goTo(url); await wait(700); await t.evaluate(() => scrollTo({ top: 1500, behavior: "instant" })); await wait(200); return t.evaluate(() => ({ high: document.documentElement.scrollHeight, y: Math.round(scrollY), bar: Math.round(document.querySelector("#bar").getBoundingClientRect().top) })); };
  try {
    const [whole, phone, own, timed] = await Promise.all([see(page("a.html", "")), see(page("b.html", ""), { width: 390, height: 844, mobile: true }), see(page("c.html", '<i data-motion="A"></i>')), see(page("d.html", ""), { slow: true })]);
    assert.deepEqual(whole, { high: 3564, y: 1500, bar: 0 }); assert.deepEqual(phone, { high: 3564, y: 1500, bar: 0 });
    assert.equal(own.y, 0, "a new design that moves in its own way is left alone"); assert.equal(timed.y, 0, "and nothing is touched while the speed is measured");
  } finally { await b.close(); rmSync(d, { recursive: true, force: true }); }
});
