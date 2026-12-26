import { test } from "node:test"; import assert from "node:assert/strict";
import { isAllowed, findKeys, fileName } from "../src/network.mjs"; import { POINTS, GROUPS } from "../src/points.mjs"; import { SNIPPETS } from "../src/snippets.mjs"; import { RULES, evaluate } from "../src/evaluate.mjs"; import { merge, score, readVisitor, plan, summary } from "../src/score.mjs"; import { report } from "../src/report.mjs";
const all = (status, others = {}) => { const f = t => Object.fromEntries(POINTS.filter(p => p.kind === t).map(p => [p.id, { status, evidence: "e", ...others[p.id] }])); return merge(f("measured"), f("judged")); };
test("there are 80 points, each measured one has a rule and each judged one has criteria", () => { assert.equal(POINTS.length, 80); assert.equal(new Set(POINTS.map(p => p.id)).size, 80); for (const p of POINTS) { assert.ok(GROUPS.some(g => g.id === p.group)); p.kind === "measured" ? assert.ok(RULES[p.id], p.id) : assert.ok(p.criteria.pass && p.criteria.improve && p.criteria.fail, p.id); } for (const id of [...Object.keys(RULES), ...Object.keys(SNIPPETS)]) assert.ok(POINTS.some(p => p.id === id), id); });
test("robots.txt: the longest rule and the robot's own group win", () => { const r = "User-agent: *\nDisallow: /private\nAllow: /private/yes\n\nUser-agent: GPTBot\nDisallow: /"; assert.equal(isAllowed(r, "Googlebot", "/"), true); assert.equal(isAllowed(r, "Googlebot", "/private/x"), false); assert.equal(isAllowed(r, "Googlebot", "/private/yes"), true); assert.equal(isAllowed(r, "GPTBot", "/"), false); assert.equal(isAllowed("User-agent: *\nDisallow: /*.pdf$", "X", "/a.pdf"), false); assert.equal(isAllowed("User-agent: *\nDisallow:", "X", "/"), true); });
test("score: all passing gives 100, and what does not apply does not lower it", () => { assert.ok(score(all("pass")).groups.every(g => g.score === 100)); assert.equal(score(all("pass")).verdict, "Ready to publish"); const r = score(all("pass", { "conversion-form": { status: "na" } })); assert.equal(r.groups.find(g => g.id === "conversion").score, 100); });
test("the advice names only what is missing", () => {
  const h = { "strict-transport-security": "1", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" }, r = evaluate({ url: "https://x.com/", html: "", headers: h, speed: { renderBlocking: ["https://fonts.googleapis.com/css2"] } });
  assert.match(r["technical-headers"].fix, /^Add Content-Security-Policy\./); assert.doesNotMatch(r["technical-headers"].code, /Strict-Transport/); assert.equal(r["speed-render-blocking"].fix, "Load the fonts from your own site."); assert.doesNotMatch(r["speed-render-blocking"].code, /<script/);
});
test("a critical failure caps the score and changes the verdict", () => { const r = score(all("pass", { "technical-resources": { status: "fail" } })); assert.equal(r.groups.find(g => g.id === "technical").score, 40); assert.equal(r.verdict, "Do not publish yet"); assert.equal(r.first[0].id, "technical-resources"); });
test("advice can be replaced without changing the result, and a mostly pending group has no score", () => {
  const p = merge({ "technical-headers": { status: "improve", evidence: "Missing: X.", fix: "Add X.", code: "X: 1" }, "copy-paragraphs": { status: "pass", evidence: "e" } }, { "technical-headers": { fix: "Add X in Caddy." } }), x = p.find(x => x.id === "technical-headers");
  assert.deepEqual([x.status, x.corrected, x.fix, x.code], ["improve", false, "Add X in Caddy.", "X: 1"]); assert.equal(score(p).groups.find(g => g.id === "copy").score, null);
});
test("a judgment without evidence stays pending", () => { const p = merge({}, { "offer-clarity": { status: "pass", evidence: " " } }); assert.equal(p.find(x => x.id === "offer-clarity").status, "pending"); });
test("the report does not run text from the page or repeat keys", () => { const html = report({ url: "https://example.com/", date: "today", dir: ".", points: all("fail", { "copy-headline": { evidence: '<img src=x onerror=alert(1)>' } }) }); assert.ok(!html.includes("<img src=x")); assert.ok(!findKeys("k=AKIA" + "ABCDEFGHIJKLMNOP", "/a.js")[0].includes("ABCDEFGH")); });
test("file names carry no identifiers", () => { assert.equal(fileName("https://x.com/a/photo.webp?uid=123&auto=format"), "photo.webp"); assert.equal(fileName("https://x.com/_next/image?url=%2Fimg%2Fapp.png&w=3840"), "app.png"); assert.equal(fileName("https://x.com/a%2Fb%2Fphoto.webp"), "photo.webp"); assert.equal(fileName("https://x.com/id/f=auto,fit=none"), "an image from x.com"); });
test("the report has a plan, tasks, texts and code to copy", () => {
  const url = "https://example.com/", measured = { "seo-canonical": { status: "fail", evidence: "None." }, "seo-title": { status: "improve", evidence: "Short." } };
  const points = merge(measured, { "seo-title": { texts: [{ where: "the title", before: "Hello", after: "Title <new>" }, { where: "empty", after: " " }] } }, url), p = points.find(x => x.id === "seo-title");
  assert.equal(p.status, "improve"); assert.equal(p.corrected, false); assert.equal(p.texts.length, 1);
  const html = report({ url, date: "today", dir: ".", points });
  for (const t of ['id="plan"', 'id="tasks"', 'id="summary"', "Title &lt;new&gt;", "- [ ] ", '&lt;link rel=&quot;canonical&quot; href=&quot;https://example.com/&quot;&gt;']) assert.ok(html.includes(t), t);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length, "repeated ids"); for (const [, d] of html.matchAll(/data-from="([^"]+)"/g)) assert.ok(ids.includes(d), d);
});
test("the visitor appears in the report and in the copied texts, without changing the scores", () => {
  const url = "https://example.com/", points = all("improve"), v = readVisitor({ who: "Ana <b>, who runs a bakery.", goal: "To get a price.", whoGiven: true, goalGiven: false, result: "leaves", steps: [{ sees: "A slogan.", does: "Scrolls." }, { sees: "", does: "x" }], why: "No price.", change: "Show the price." });
  assert.equal(v.steps.length, 1); const html = report({ url, date: "today", dir: ".", points, visitor: v });
  for (const t of ["They would probably leave without doing anything", "Ana &lt;b&gt;", "(given for this review)", "(proposed by the AI)", "not a test with real people"]) assert.ok(html.includes(t), t);
  assert.match(plan(points, url, "", v), /The visitor to keep in mind: Ana <b>, who runs a bakery\. What they want: To get a price\./); assert.match(summary(score(points), url, "today", 80, v), /leave without doing anything\. No price\./);
  assert.equal(score(merge({}, { visitor: v })).pending, 80);
});
test("an unfinished visitor is left out of the report", () => {
  for (const v of [undefined, {}, { who: "Ana", result: "pending", steps: [{ sees: "a", does: "b" }] }, { who: "Ana", result: "toString", steps: [{ sees: "a", does: "b" }] }, { who: "Ana", result: "acts", steps: [] }]) assert.equal(readVisitor(v), null);
  const points = all("improve"), html = report({ url: "https://example.com/", date: "today", dir: ".", points, visitor: null }); assert.ok(!html.includes("this visitor")); assert.ok(!html.includes("keep in mind"));
});
