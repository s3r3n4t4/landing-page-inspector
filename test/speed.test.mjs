// The speed findings say where the time goes and which file causes it.
import { test } from "node:test"; import assert from "node:assert/strict"; import { createServer } from "node:http"; import { mkdtempSync, rmSync, statSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { measure, toolsFromCookies } from "../src/measure.mjs"; import { evaluate } from "../src/evaluate.mjs"; import { firstScreenFacts } from "../src/action.mjs";
const speed = o => evaluate({ url: "https://x.com/", speed: { lcp: 5000, runs: [5000], blocking: 0, blockingRuns: [0], renderBlocking: [], ...o } });
test("the advice depends on what takes longest", () => {
  const g = (server, delay, download, paint) => ({ stages: { server, delay, download, paint }, lcpElement: "a.jpg", lcpBytes: 900 * 1024 });
  assert.match(speed(g(3000, 500, 1000, 500))["speed-lcp"].fix, /for the server/); assert.match(speed(g(500, 3000, 1000, 500))["speed-lcp"].fix, /finds this file late/); assert.match(speed(g(500, 500, 3000, 1000))["speed-lcp"].fix, /Compress it/); assert.match(speed(g(500, 500, 1000, 3000))["speed-lcp"].fix, /already arrived/);
  assert.match(speed({ stages: { server: 500, paint: 4500 } })["speed-lcp"].fix, /The text is ready/); assert.match(speed(g(500, 500, 3000, 1000))["speed-lcp"].evidence, /0\.5 s waiting for the server, 0\.5 s before its file starts to download, 3\.0 s downloading it \(900 KB\), 1\.0 s until it is painted\.$/);
});
test("blocking shows its range and its causes", () => {
  const r = speed({ blocking: 939, blockingRuns: [747, 939, 2487], scripts: [{ name: "chat.js (chat.com)", ms: 1200 }, { name: "tiny.js (x.com)", ms: 10 }] })["speed-blocking"];
  assert.equal(r.status, "fail"); assert.match(r.evidence, /939 ms on load \(median of 3; between 747 ms and 2,487 ms\)\. What runs longest: chat\.js \(chat\.com\), 1,200 ms\.$/); assert.match(r.fix, /^Start with chat\.js/);
  assert.match(speed({ blocking: 300, blockingRuns: [100, 300, 700] })["speed-blocking"].evidence, /at the limit/);
});
test("knows an analytics tool by its cookie", () => {
  assert.deepEqual(toolsFromCookies(["session_details", "ph_phc_abc_posthog"]), ["PostHog (by its cookie)"]); assert.deepEqual(toolsFromCookies(["_gat_x", "session"]), []);
});
test("finds the slow image and the slow file on a real page", async () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="400"><rect width="360" height="400" fill="#357"/><!--${"x".repeat(300000)}--></svg>`, busy = "const t=performance.now();while(performance.now()-t<250);";
  const routes = { "/": ["text/html", `<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>x</title></head><body><h1>Hi</h1><div style="position:relative;width:360px"><img src="/hero.svg" width="360" height="400" alt=""><div style="position:absolute;inset:0;background:linear-gradient(#0003,#0006)"></div><a href="#hero" aria-label="See the hero" style="position:absolute;inset:0"></a></div><script src="/slow.js"></script></body></html>`], "/hero.svg": ["image/svg+xml", svg], "/slow.js": ["text/javascript", `setTimeout(()=>{${busy}},50)`] };
  const s = createServer((q, r) => { const x = routes[q.url]; r.writeHead(x ? 200 : 404, { "content-type": x?.[0] || "text/plain" }); r.end(x?.[1] || ""); }); await new Promise(ok => s.listen(0, "127.0.0.1", ok)); const dir = mkdtempSync(join(tmpdir(), "lpi-test-"));
  try {
    const d = await measure(`http://127.0.0.1:${s.address().port}/`, { dir, runs: 1 }), g = d.speed.stages, r = evaluate(d);
    assert.equal(d.speed.lcpElement, "hero.svg"); assert.ok(Math.abs(Object.values(g).reduce((a, b) => a + b, 0) - d.speed.lcp) < 5, JSON.stringify(d.speed)); assert.ok(g.download > 1000 && d.speed.lcpBytes > 290000, JSON.stringify(d.speed));
    assert.ok(d.film.length >= 3 && d.film.length <= 6 && d.film.at(-1).ms >= d.speed.lcp * .7, JSON.stringify(d.film)); assert.ok(statSync(join(dir, d.film.at(-1).file)).size > 500);
    assert.ok(d.mobile.fills.media > 20 && d.mobile.fills.headline > 0, JSON.stringify(d.mobile.fills)); assert.match(firstScreenFacts(d), /### Phone\n- Space: headline \d+%/);
    assert.match(d.speed.scripts[0]?.name || "", /slow\.js/, JSON.stringify(d.speed)); assert.match(r["speed-blocking"].evidence, /What runs longest: slow\.js/);
  } finally { s.closeAllConnections(); s.close(); rmSync(dir, { recursive: true, force: true }); }
});
