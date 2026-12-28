import { test } from "node:test"; import assert from "node:assert/strict";
import { isAllowed, findKeys, fileName } from "../src/network.mjs"; import { POINTS, GROUPS } from "../src/points.mjs"; import { SNIPPETS } from "../src/snippets.mjs"; import { RULES, evaluate } from "../src/evaluate.mjs"; import { merge, score, readVisitor, readChanges } from "../src/score.mjs"; import { report } from "../src/report.mjs";
const all = (status, others = {}) => { const f = t => Object.fromEntries(POINTS.filter(p => p.kind === t).map(p => [p.id, { status, evidence: "e", ...others[p.id] }])); return merge(f("measured"), f("judged")); };
test("there are 80 points, each measured one has a rule and each judged one has criteria", () => { assert.equal(POINTS.length, 80); assert.equal(new Set(POINTS.map(p => p.id)).size, 80); for (const p of POINTS) { assert.ok(GROUPS.some(g => g.id === p.group)); p.kind === "measured" ? assert.ok(RULES[p.id], p.id) : assert.ok(p.criteria.pass && p.criteria.improve && p.criteria.fail, p.id); } for (const id of [...Object.keys(RULES), ...Object.keys(SNIPPETS)]) assert.ok(POINTS.some(p => p.id === id), id); });
test("robots.txt: the longest rule and the robot's own group win", () => { const r = "User-agent: *\nDisallow: /private\nAllow: /private/yes\n\nUser-agent: GPTBot\nDisallow: /"; assert.equal(isAllowed(r, "Googlebot", "/"), true); assert.equal(isAllowed(r, "Googlebot", "/private/x"), false); assert.equal(isAllowed(r, "Googlebot", "/private/yes"), true); assert.equal(isAllowed(r, "GPTBot", "/"), false); assert.equal(isAllowed("User-agent: *\nDisallow: /*.pdf$", "X", "/a.pdf"), false); assert.equal(isAllowed("User-agent: *\nDisallow:", "X", "/"), true); });
test("score: all passing gives 100, and what does not apply does not lower it", () => { assert.ok(score(all("pass")).groups.every(g => g.score === 100)); assert.equal(score(all("pass")).verdict, "Ready to publish"); const r = score(all("pass", { "conversion-form": { status: "na" } })); assert.equal(r.groups.find(g => g.id === "conversion").score, 100); });
test("the advice names only what is missing", () => {
  const h = { "strict-transport-security": "1", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" }, r = evaluate({ url: "https://x.com/", html: "", headers: h, speed: { renderBlocking: ["https://fonts.googleapis.com/css2"] } });
  assert.match(r["technical-headers"].fix, /^Add Content-Security-Policy\./); assert.doesNotMatch(r["technical-headers"].code, /Strict-Transport/); assert.equal(r["speed-render-blocking"].fix, "Load the fonts from your own site."); assert.doesNotMatch(r["speed-render-blocking"].code, /<script/);
});
test("a critical failure caps the score and changes the verdict", () => { const r = score(all("pass", { "technical-resources": { status: "fail" } })); assert.equal(r.groups.find(g => g.id === "technical").score, 40); assert.equal(r.verdict, "Do not publish yet"); assert.equal(r.first[0].id, "technical-resources"); });
test("advice without a status does not change the result, and a mostly pending group has no score", () => {
  const p = merge({ "technical-headers": { status: "improve", evidence: "Missing: X.", fix: "Add X.", code: "X: 1" }, "copy-paragraphs": { status: "pass", evidence: "e" } }, { "technical-headers": { fix: "Add X in Caddy." } }), x = p.find(x => x.id === "technical-headers");
  assert.deepEqual([x.status, x.corrected, x.fix, x.code], ["improve", false, "Add X.", "X: 1"]); assert.equal(score(p).groups.find(g => g.id === "copy").score, null);
});
test("a judgment without evidence stays pending", () => { const p = merge({}, { "offer-clarity": { status: "pass", evidence: " " } }); assert.equal(p.find(x => x.id === "offer-clarity").status, "pending"); });
test("the report does not run text from the page or repeat keys", () => { const html = report({ url: "https://example.com/", date: "today", dir: ".", points: all("fail", { "copy-headline": { evidence: '<img src=x onerror=alert(1)>' } }) }); assert.ok(!html.includes("<img src=x")); assert.ok(!findKeys("k=AKIA" + "ABCDEFGHIJKLMNOP", "/a.js")[0].includes("ABCDEFGH")); });
test("file names carry no identifiers", () => { assert.equal(fileName("https://x.com/a/photo.webp?uid=123&auto=format"), "photo.webp"); assert.equal(fileName("https://x.com/_next/image?url=%2Fimg%2Fapp.png&w=3840"), "app.png"); assert.equal(fileName("https://x.com/a%2Fb%2Fphoto.webp"), "photo.webp"); assert.equal(fileName("https://x.com/id/f=auto,fit=none"), "an image from x.com"); });
const text = (where, before, after) => ({ where, before, after }), url = "https://example.com/";
test("each point goes in one change and each place has one text", () => {
  const first = score(all("pass", { "seo-title": { status: "fail" }, "speed-lcp": { status: "fail" }, "seo-canonical": { status: "improve" } })).first;
  const { changes, notes } = readChanges([{ title: "A", how: "a", points: ["seo-title", "offer-clarity", "nope"], texts: [text("the title", "Hello to everyone who comes in", "One"), text("The Title", "", "Two"), text("the heading", "hello to everyone who comes in", "Three"), text("empty", "", " ")] }, { title: "B", how: "b", points: ["seo-title", "speed-lcp"] }, { title: "no how" }], first);
  assert.deepEqual(changes.map(c => [c.title, c.points.map(p => p.id)]), [["A", ["seo-title"]], ["B", ["speed-lcp"]], ["One smaller fix", ["seo-canonical"]]]);
  assert.deepEqual(changes[0].texts.map(x => x.after), ["One"]); assert.equal(notes.length, 6);
});
test("without written changes, they are grouped by topic, the most urgent first", () => {
  const first = score(all("improve")).first, { changes } = readChanges(undefined, first); assert.equal(changes.length, GROUPS.length); assert.equal(changes.reduce((s, c) => s + c.points.length, 0), 80); assert.equal(changes[0].points[0].id, first[0].id); assert.ok(changes.every(c => c.title && c.how));
});
test("the report has one button, and it copies every change with its texts and code", () => {
  const points = merge({ "seo-canonical": { status: "fail", evidence: "None." } }, {}, url), html = report({ url, date: "today", dir: ".", points, summary: "Good <page>.", changes: [{ title: "Fix Google", why: "w", how: "h", points: ["seo-canonical"], texts: [text("the title", "Hello", "Title <new>")] }] });
  assert.equal(html.match(/<button/g).length, 1); for (const t of ["Good &lt;page&gt;.", "Title &lt;new&gt;", "New text for the title (replaces the whole text that today starts with “Hello”):", '&lt;link rel=&quot;canonical&quot; href=&quot;https://example.com/&quot;&gt;', "Solved by change 1"]) assert.ok(html.includes(t), t);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length, "repeated ids");
  assert.ok(!report({ url, date: "today", dir: ".", points: all("pass") }).includes("<button"));
  const way = more => report({ url, date: "today", dir: ".", points, ...more }).match(/<header>([\s\S]*?)<\/header>/)[1]; assert.match(way({ improved: true, proposals: true }), /<a class="go" href="proposals\.html">See the proposals</, "the way back is on top, where the proposals have the way here"); assert.match(way({ improved: true }), /href="improved\.html"/); assert.ok(!way({}).includes("<a "));
});
test("the visitor appears in the report and in the copied texts, without changing the scores", () => {
  const points = all("improve"), v = readVisitor({ who: "Ana <b>, who runs a bakery.", goal: "To get a price.", result: "leaves", steps: [{ sees: "A slogan.", does: "Scrolls." }, { sees: "", does: "x" }], why: "No price." });
  assert.equal(v.steps.length, 1); const html = report({ url, date: "today", dir: ".", points, visitor: v });
  for (const t of ["This visitor would probably leave without doing anything", "Ana &lt;b&gt;", "not a test with real people"]) assert.ok(html.includes(t), t);
  assert.match(html, /The visitor to keep in mind: Ana &lt;b&gt;, who runs a bakery\. What they want: To get a price\./);
  assert.equal(score(merge({}, { visitor: v })).pending, 80);
});
test("without a visitor or a goal the review is general, and nothing is made up", () => {
  const done = { result: "acts", steps: [{ sees: "a", does: "b" }] };
  for (const v of [undefined, {}, done, { who: " ", goal: "", ...done }, { who: "Ana", result: "pending", steps: done.steps }, { who: "Ana", result: "toString", steps: done.steps }, { who: "Ana", result: "acts", steps: [] }]) assert.equal(readVisitor(v), null);
  const points = all("improve"), html = report({ url, date: "today", dir: ".", points, visitor: null }); assert.ok(html.includes("General review")); assert.ok(!/this visitor|keep in mind/i.test(html));
  const goal = report({ url, date: "today", dir: ".", points, visitor: readVisitor({ goal: "Know the price.", ...done }) }); assert.ok(goal.includes("The visitor to keep in mind: What they want: Know the price.")); assert.ok(!goal.includes("General review"));
});
test("the same words in two languages are two places, and brackets are for the owner", () => {
  const { changes, notes } = readChanges([{ title: "A", how: "a", impact: "high", effort: "minutes", kind: "text", points: ["seo-title"], texts: [text("the button, in English", "WhatsApp", "Write to me at [your hours]"), text("the button, in Spanish", "WhatsApp", "Escríbeme en [tu horario]")] }], merge({ "seo-title": { status: "fail", evidence: "Short (mobile-01, desktop-02) title (really)." } }, {}, url).filter(p => p.status === "fail"));
  assert.equal(notes.length, 0); assert.equal(changes[0].texts.length, 2); const html = report({ url, date: "today", dir: ".", points: merge({ "seo-title": { status: "fail", evidence: "Short (mobile-01, desktop-02) title (really)." } }, {}, url), changes: [{ ...changes[0], points: ["seo-title"] }] });
  assert.ok(html.includes("<b>You fill in:</b> your hours.")); assert.ok(html.includes("- Short title (really).")); assert.match(html, /never publish a bracket/);
});
test("a security policy in report-only mode is on its way", () => { const h = { "strict-transport-security": "1", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "content-security-policy-report-only": "default-src 'self'" }, r = evaluate({ url: "https://x.com/", html: "", headers: h, speed: { renderBlocking: ["https://fonts.googleapis.com/css2"] } }); assert.match(r["technical-headers"].evidence, /report-only/); assert.equal(r["speed-render-blocking"].evidence, "1 file delays the first render, and it comes from another site (fonts.googleapis.com)."); });
test("what is minor goes together at the end, and what works is kept", () => {
  const points = all("pass", { "seo-title": { status: "fail" }, "seo-canonical": { status: "improve" }, "speed-cache": { status: "improve" } }), first = score(points).first, one = { title: "Fix the title", how: "h", impact: "HIGH", effort: "minutes", kind: "text", points: ["seo-title"] };
  const { changes, notes } = readChanges([one], first, [{ how: "Add the address.", points: ["seo-canonical"] }, { how: " " }]); assert.equal(changes.length, 2); assert.equal(changes[1].title, "Smaller fixes"); assert.equal(changes[1].small[0].how, "Add the address."); assert.equal(notes.length, 1); assert.match(notes[0], /speed-cache/);
  assert.match(readChanges([{ ...one, impact: "low" }, { ...one, title: "B", points: [] }], first).notes.join(), /put it first: Fix the title/);
  const html = report({ url, date: "today", dir: ".", points, keep: ["The headline <b>."], changes: [one], small: [{ how: "Add the address.", points: ["seo-canonical", "speed-cache"] }] });
  for (const t of ["High impact", "Takes minutes", "What already works", "One smaller fix", "This already works; leave it as it is: The headline &lt;b&gt;.", "- Add the address."]) assert.ok(html.includes(t), t); assert.equal(html.match(/<button/g).length, 1);
});
test("two buttons with the same words are two places, and a small fix can wait for the owner", () => {
  const { changes, notes } = readChanges([{ title: "A", how: "a", impact: "low", effort: "hours", kind: "text", texts: [{ where: "the first button", before: "Submit", after: "Order" }, { where: "the button of the form", before: "Submit", after: "Send" }] }], [], [{ how: "Add a photo.", waiting: "A photo." }, { how: "Tidy." }]);
  assert.equal(notes.length, 0); assert.deepEqual(changes[0].texts.map(t => t.after), ["Order", "Send"]); assert.equal(changes[1].waiting, "A photo.");
});
