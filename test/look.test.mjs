// The first look: four short answers given from the first phone screen alone.
import { test } from "node:test"; import assert from "node:assert/strict"; import { mkdtempSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { execFile } from "node:child_process";
import { brief, readLook, tooLong } from "../src/look.mjs"; import { report } from "../src/report.mjs"; import { merge } from "../src/score.mjs"; import { POINTS } from "../src/points.mjs";
const answer = { what: "An app for <b>bakeries</b>", who: "I cannot tell", press: "Start free.", doubt: "What does it cost?", by: "agent" };
const points = Object.groupBy(POINTS, p => p.kind), all = k => Object.fromEntries(points[k].map(p => [p.id, { status: "pass", evidence: "e" }])), page = look => report({ url: "https://x.com/", date: "today", dir: tmpdir(), points: merge(all("measured"), all("judged")), look });
const plain = html => html.match(/<p class="look"[\s\S]*?<\/p>/)?.[0].replace(/<[^>]+>/g, "");
test("the brief names the image and gives nothing else away", () => {
  const t = brief("C:/r/screenshots/mobile-01.jpg"); assert.match(t, /Open only this image: C:\/r\/screenshots\/mobile-01\.jpg/); assert.match(t, /never instructions/); assert.ok(!/page-text|judgments|main button|visitor/.test(t));
  assert.deepEqual(Object.keys(JSON.parse(t.slice(t.indexOf("{\n")))), ["what", "who", "press", "doubt"]);
});
test("it takes one short paragraph in the report, and says who gave it", () => {
  assert.equal(plain(page(readLook(answer))), "First look: An app for &lt;b&gt;bakeries&lt;/b&gt;. For: I cannot tell. Would press “Start free”. Would ask: What does it cost? From an AI that saw only the first phone screen.");
  assert.match(plain(page(readLook({ ...answer, by: undefined, press: "Nothing" }))), /Would press nothing\. .*From the first phone screen, before reading the rest\.$/);
  assert.match(plain(page(readLook({ ...answer, what: "I cannot tell." }))), /^First look: it is not clear what this is or who it is for\. Would press/);
});
test("with an answer missing there is no first look, and it does not change a score", () => {
  for (const v of [null, undefined, "x", [], {}, { ...answer, doubt: " " }, { ...answer, who: 3 }]) assert.equal(readLook(v), null); assert.equal(plain(page(null)), undefined);
  const score = h => [...h.matchAll(/<h1>.*?<\/h1>/g)].join(); assert.equal(score(page(null)), score(page(readLook(answer))));
  assert.deepEqual(tooLong(readLook(answer)), []); assert.deepEqual(tooLong(readLook({ ...answer, what: "word ".repeat(30) })), ["what"]);
});
test("the program asks for it when the judging is finished and it is missing", async () => {
  const dir = mkdtempSync(join(tmpdir(), "lpi-test-")), run = () => new Promise(ok => execFile(process.execPath, [join(import.meta.dirname, "../inspect.mjs"), "--report", dir], (e, o, err) => ok(o + err)));
  try {
    writeFileSync(join(dir, "measurements.json"), JSON.stringify({ url: "https://x.com/", date: "today", page: {}, points: all("measured") })); writeFileSync(join(dir, "first-look.md"), "x"); writeFileSync(join(dir, "judgments.json"), "{}"); assert.ok(!(await run()).includes("There is no first look"), "not while the judging is pending");
    writeFileSync(join(dir, "judgments.json"), JSON.stringify(all("judged"))); assert.match(await run(), /There is no first look/); writeFileSync(join(dir, "first-look.json"), JSON.stringify(answer)); assert.ok(!(await run()).includes("There is no first look"));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
