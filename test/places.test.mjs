// The copied text says exactly where each problem is: files by their path, elements by something that can be looked for in the code.
import { test } from "node:test"; import assert from "node:assert/strict"; import { createServer } from "node:http"; import { mkdtempSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { execFile } from "node:child_process";
import { measure } from "../src/measure.mjs"; import { evaluate } from "../src/evaluate.mjs"; import { places } from "../src/places.mjs"; import { openBrowser } from "../src/browser.mjs"; import { merge, readChanges, change, score } from "../src/score.mjs"; import { report } from "../src/report.mjs"; import { POINTS } from "../src/points.mjs";
const css = "body{margin:0;font:16px sans-serif;color:#111;background:#fff}.legal a{font-size:10px;display:block;padding:20px}.pale{color:#bbb}.wide{width:700px}button{width:60px;height:40px}";
const html = `<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>x</title>${["a", "b", "c"].map(f => `<link rel="stylesheet" href="/css/${f}.css?v=secret1">`).join("")}<style>${css}</style></head><body><main><h1>Headline</h1><p class="pale md:flex css-1a2b3c">Pale words</p><section id="plans"><div class="wide">Too wide</div><img src="/img/team.png?user=ana" alt="" style="width:50px;height:200px;object-fit:cover"><button class="icon"></button><form><input name="email" type="text" class="field"></form></section><section id="x-82934"><h3>Jump</h3></section><a href="/nothing?token=abc">Old page</a><a class="go" href="/ok">here</a></main><footer class="legal">${["Terms", "Privacy", "Cookies"].map(t => `<a href="/ok">${t} and everything that comes with them for whoever reads it</a>`).join("")}</footer></body></html>`;
test("names each file and element, and the elements exist", async () => {
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  const s = createServer((q, r) => { const p = q.url.split("?")[0], x = p === "/" ? ["text/html", html] : p === "/ok" ? ["text/html", "ok"] : /^\/css/.test(p) ? ["text/css", "i{}"] : p === "/img/team.png" ? ["image/png", png] : null; r.writeHead(x ? 200 : 404, { "content-type": x?.[0] || "text/plain" }); r.end(x?.[1] || "no"); });
  await new Promise(ok => s.listen(0, "127.0.0.1", ok)); const url = `http://127.0.0.1:${s.address().port}/`, dir = mkdtempSync(join(tmpdir(), "lpi-test-")); let nav;
  try {
    const d = await measure(url, { dir, runs: 1 }), r = evaluate(d), at = places(d, r), all = JSON.stringify(at); assert.equal(d.images[0].w, 200, "a cropped photo needs the width it is drawn at, not the one that shows");
    assert.deepEqual(at["speed-render-blocking"], ["/css/a.css", "/css/b.css", "/css/c.css"]); assert.deepEqual(at["mobile-text-size"], ["`footer.legal a` 10 px: “Terms and everything that comes with them for whoe…” and 2 more"]);
    assert.match(at["accessibility-contrast"][0], /^`main p\.pale` 1\.92:1, text rgb\(187, 187, 187\), needs 4\.5:1: “Pale words”$/); assert.deepEqual(at["mobile-overflow"], ["`#plans div.wide`"]); assert.deepEqual(at["mobile-keyboard"], ['`#plans form input.field` (email) has type="text"']);
    assert.deepEqual(at["accessibility-alt-text"] ?? [], []); assert.ok(at["accessibility-names"].includes("`button.icon`")); assert.deepEqual(at["technical-links"], ["“Old page” → /nothing (404)"]); assert.deepEqual(at["robots-links"], ["`main a.go` “here” → /ok"]); assert.match(at["seo-headings"][0], /^H3 “Jump”, after H1/);
    assert.ok(!/secret1|ana|token|82934/.test(all), "nothing that comes after a question mark, and no made-up names"); assert.ok(Object.keys(at).every(id => ["improve", "fail"].includes(r[id].status)));
    nav = await openBrowser(); const t = await nav.newTab({ width: 390, height: 844, mobile: true, language: "en" }); await t.goTo(url); const selectors = [...new Set([...Object.values(at).flat().join("\n").matchAll(/`([^`]+)`/g)].map(m => m[1]))]; assert.ok(selectors.length > 6);
    assert.deepEqual(await t.evaluate(l => l.filter(s => !document.querySelector(s)), selectors), []);
  } finally { await nav?.close(); s.closeAllConnections(); s.close(); rmSync(dir, { recursive: true, force: true }); }
});
const measured = o => Object.fromEntries(POINTS.filter(p => p.kind === "measured").map(p => [p.id, o[p.id] || { status: "pass", evidence: "e" }])), files = Array.from({ length: 57 }, (_, i) => `/css/${i}.css`);
test("the places go in the copied text and not in the report people read", () => {
  const points = merge(measured({ "speed-render-blocking": { status: "fail", evidence: "57 files delay the first render.", places: files.slice(0, 20) } })), written = [{ title: "Join the styles", impact: "high", effort: "hours", kind: "code", how: "Join them.", points: ["speed-render-blocking"], files: ["src/layout.html:4"] }];
  const { changes } = readChanges(written, score(points).first), text = change(changes[0]); assert.match(text, /In this project, look in:\n- src\/layout\.html:4\nExactly where:\nNot met yet: .*\n- \/css\/0\.css/); assert.match(text, /\/css\/19\.css/);
  const seen = report({ url: "https://x.com/", date: "today", dir: tmpdir(), points, changes: written }).replace(/<pre hidden[\s\S]*?<\/pre>/g, ""); assert.ok(!seen.includes("/css/0.css") && !seen.includes("layout.html"));
  const corrected = merge(measured({ "speed-render-blocking": { status: "fail", evidence: "e", places: files } }), { "speed-render-blocking": { status: "improve", evidence: "Seen by hand." } }).find(p => p.id === "speed-render-blocking"); assert.deepEqual(corrected.places, [], "what was corrected by hand does not keep the old places");
});
test("general advice on text sizes is left out when the elements are known", () => {
  const code = places => merge(measured({ "mobile-text-size": { status: "fail", evidence: "e", ...places } })).find(p => p.id === "mobile-text-size").code; assert.equal(code({ places: ["`footer a` 10 px"] }), ""); assert.match(code({}), /font-size/);
});
test("a long list is cut, and a list that cannot be made is left out", () => {
  const fail = { status: "fail" }, d = { url: "https://x.com/", speed: { renderBlocking: files.map(f => "https://x.com" + f) } }, at = places(d, { "speed-render-blocking": fail, "accessibility-names": fail, "mobile-text-size": fail });
  assert.equal(at["speed-render-blocking"].length, 21); assert.equal(at["speed-render-blocking"].at(-1), "and 37 more"); assert.deepEqual(Object.keys(at), ["speed-render-blocking"]);
});
test("prints only the chosen changes", async () => {
  const dir = mkdtempSync(join(tmpdir(), "lpi-test-")), run = n => new Promise(ok => execFile(process.execPath, [join(import.meta.dirname, "../inspect.mjs"), "--report", dir, "--changes", n], (e, o, err) => ok([e?.code || 0, o + err]))), c = title => ({ title, impact: "low", effort: "minutes", kind: "text", how: "Do it.", points: [] });
  try {
    writeFileSync(join(dir, "measurements.json"), JSON.stringify({ url: "https://x.com/", date: "today", page: {}, points: measured({}) })); writeFileSync(join(dir, "judgments.json"), JSON.stringify({ keep: ["The headline."], changes: [c("One"), c("Two"), c("Three")] }));
    const [[ok, some], [bad, none], [, all]] = await Promise.all([run("3,1"), run("1,9"), run("all")]); assert.equal(ok, 0); assert.match(some, /leave it as it is: The headline\.[\s\S]*\n\n1\. One[\s\S]*\n\n3\. Three/); assert.match(some, /Only these were chosen, out of 3: 1, 3\./); assert.ok(!some.includes("Two") && !all.includes("Only these")); assert.equal(bad, 1); assert.match(none, /there are 3 changes/); assert.match(all, /1\. One[\s\S]*2\. Two[\s\S]*3\. Three/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
