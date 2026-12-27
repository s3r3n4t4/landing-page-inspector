// Where the main button leads, and the figures of the new texts.
import { test } from "node:test"; import assert from "node:assert/strict"; import { createServer } from "node:http"; import { mkdtempSync, rmSync, existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { execFile } from "node:child_process";
import { openBrowser } from "../src/browser.mjs"; import { destination, nextStep, describe, amounts } from "../src/next.mjs"; import { figures, unsourced } from "../src/figures.mjs"; import { POINTS } from "../src/points.mjs";
const at = (to, t = "Start") => ({ mobile: { t, to }, desktop: null }), base = "https://x.com/";
test("knows what kind of step it is before opening anything", () => {
  const kind = to => destination(at(to), base).kind;
  assert.deepEqual(["/pricing", "https://app.x.com/signup?plan=a", "#contact", "/#contact", "#", "", "javascript:void 0", "mailto:me@x.com", "tel:+525512345678", "https://wa.me/525512345678"].map(kind), ["page", "page", "section", "section", "action", "action", "action", "contact", "contact", "contact"]);
  assert.equal(destination({ mobile: { t: "Menu", to: "#" }, desktop: { t: "Buy", to: "/buy" } }, base).href, "https://x.com/buy"); assert.equal(destination(null, base), null); assert.equal(destination({ missing: "x" }, base), null);
  const text = describe(destination(at("https://wa.me/525512345678"), base)); assert.ok(!text.includes("5255"), "the phone number is not saved"); assert.match(text, /messaging app/);
});
test("reads the next page without filling in or sending anything", async () => {
  const sent = [], page = b => `<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>Plans</title></head><body style="margin:0;font:18px sans-serif">${b}</body></html>`;
  const routes = { "/plans": page('<h1>Pick a plan</h1><p>From $29 a month. 30 days free.</p><form action="/send" method="post"><label>Email <input type="email" name="email"></label><button>Start</button></form><div style="height:3000px"></div>'), "/": page('<h1>Home</h1><div style="height:1500px"></div><section><h2 id="contact">Write to us</h2><p>We answer the same day, from Monday to Friday, in English or Spanish. Tell us what you need.</p></section>') };
  const s = createServer((q, r) => { if (q.method !== "GET") sent.push(q.url); const path = q.url.split("?")[0]; if (path === "/go") { r.writeHead(302, { location: "/plans?user=ana" }); return r.end(); } const wall = path === "/wall"; r.writeHead(routes[path] ? 200 : wall ? 403 : 404, { "content-type": "text/html" }); r.end(routes[path] || page(wall ? "Verify you are human" : "Not here")); });
  await new Promise(ok => s.listen(0, "127.0.0.1", ok)); const url = `http://127.0.0.1:${s.address().port}/`, dir = mkdtempSync(join(tmpdir(), "lpi-test-")); mkdirSync(join(dir, "screenshots")); const nav = await openBrowser();
  const go = to => nextStep(nav, { url, main: at(to), mobile: { fields: [{ visible: true, name: "cpf", type: "text" }] } }, { language: "en", dir });
  try {
    const [plans, lost, wall, action] = await Promise.all([go("/go?ref=home"), go("/nothing"), go("/wall"), go("")]);
    assert.equal(plans.heading, "Pick a plan"); assert.deepEqual(plans.fields, ["email (email)"]); assert.equal(plans.status, 200); assert.equal(plans.arrives, url + "plans"); assert.ok(existsSync(join(dir, "screenshots", "next-01.jpg")));
    const text = describe(plans); assert.match(text, /Amounts of money in view: “.*From \$29 a month/); assert.ok(!text.includes("ana"), "the address is saved without what comes after the question mark"); assert.match(text, /30 days free/);
    assert.match(describe(lost), /404\. It is an error page/); assert.equal(wall.blocked, true); assert.match(describe(wall), /did not let the program read it/); assert.match(describe(action), /not a link.*\n- Fields to fill in: 1 \(cpf \(text\)\)/);
    const [here, gone] = [await go("#contact"), await go("#prices")]; assert.match(here.text, /We answer the same day/); assert.ok(!here.text.includes("Home")); assert.match(describe(gone), /does not exist/); assert.deepEqual(sent, []);
    assert.match(describe(await nextStep(nav, { url, main: at("http://127.0.0.1:1/x"), mobile: { fields: [] } }, { language: "en", dir })), /could not be opened/);
  } finally { await nav.close(); s.closeAllConnections(); s.close(); rmSync(dir, { recursive: true, force: true }); }
});
test("finds amounts and figures however they are written", () => {
  assert.deepEqual(amounts("Pay $29 a month"), ["Pay $29 a month"]); assert.equal(amounts("Now $12 a week, and the first box costs $5").length, 1); const f = t => figures(t).map(x => `${x.kind} ${x.value}`);
  assert.deepEqual(f("From US$1,200.50 or 1.200 MXN, 4,9 of 5, 35% off, 10k users, 3x faster, €9.00"), ["money 1200.5", "money 1200", "number 4.9", "number 5", "percent 35", "number 10000", "times 3", "money 9"]);
  assert.deepEqual(f("B2B, MP3, H1, 30days, 1,200abc"), []);
});
test("a figure needs the same kind of figure behind it", () => {
  const page = "Trusted by 1,200 teams. $29 a month, 30 days free, 20% less.";
  assert.deepEqual(unsourced(["Join 1.200 teams from $29.00", "Try it 30 days, save 20%", "[your price: $99] a month"], page), []);
  assert.deepEqual(unsourced(["$30 a month", "Save 30%", "Join 5,000 teams"], page), ["$30", "30%", "5,000 teams"]);
});
test("the build warns about a figure that is not on the site", async () => {
  const dir = mkdtempSync(join(tmpdir(), "lpi-test-")), text = (after, more) => ({ where: "the line " + after, before: "", after, ...more }), change = (title, ...texts) => ({ title, impact: "low", effort: "minutes", kind: "text", how: "h", points: [], texts });
  try {
    writeFileSync(join(dir, "measurements.json"), JSON.stringify({ url: "http://127.0.0.1:1/", date: "today", page: {}, points: Object.fromEntries(POINTS.filter(p => p.kind === "measured").map(p => [p.id, { status: "pass", evidence: "e" }])) }));
    writeFileSync(join(dir, "page-text.md"), "Title: x\nDescription: y\n\n## The first screen, measured\n- Space: 77%\n\n## Headings\nH1 Hello\n\n## Full text\nHello"); writeFileSync(join(dir, "next-step.md"), "- Amounts: “$88”\n\n## What it says\nFrom $29 a month");
    writeFileSync(join(dir, "judgments.json"), JSON.stringify({ changes: [change("Good", text("From $29 a month"), text("Since 1999", { source: "the owner told me" })), change("Bad", text("Save 77%, only $88"))] }));
    const out = await new Promise((ok, no) => execFile(process.execPath, [join(import.meta.dirname, "../inspect.mjs"), "--report", dir], (e, o) => e ? no(e) : ok(o)));
    assert.match(out, /“77%”, “\$88” are not on the page or where its button leads: Bad/); assert.ok(!/button leads: Good/.test(out)); assert.match(readFileSync(join(dir, "report.html"), "utf8"), /The figure comes from: the owner told me/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
