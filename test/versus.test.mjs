// The comparison: business is judged, experience is measured, and nothing is said of a competitor that its page does not say.
import { test } from "node:test"; import assert from "node:assert/strict"; import { createServer } from "node:http"; import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { execFile } from "node:child_process";
import { nameOf, template, readVersus, measuredRows, summary, section } from "../src/versus.mjs"; import { unsourced } from "../src/figures.mjs"; import { POINTS } from "../src/points.mjs";
const fact = o => ({ blocked: false, button: { t: "Start", visible: true, screens: .5 }, next: { kind: "page", fields: 3, unread: false, broken: false }, lcp: 2000, tiny: 0, pale: 0, ...o });
const rivals = [{ name: "acme.com", url: "https://acme.com/", folder: "versus-1", facts: fact() }, { name: "other.com", url: "https://other.com/", folder: "versus-2", facts: fact() }], ids = Object.keys(template(null, rivals).rows);
const filled = (ahead, list = rivals) => { const t = template(null, list); for (const r of Object.values(t.rows)) { r.you = "Not said"; for (const x of list) r[x.name] = "Says it"; r.ahead = ahead; } return t; };
test("names are short and tell two pages of one site apart", () => { assert.equal(nameOf("https://www.acme.com/"), "acme.com"); assert.equal(nameOf("https://acme.com/pricing/?utm=1"), "acme.com/pricing"); });
test("measured lines: ahead only with a clear difference, and never by guessing", () => {
  const by = (...all) => Object.fromEntries(measuredRows(all).map(r => [r.id, r]));
  assert.ok(measuredRows([fact(), fact()]).every(r => !r.ahead.length)); assert.deepEqual(by(fact({ lcp: 2000 }), fact({ lcp: 2450 })).speed.ahead, []); assert.deepEqual(by(fact({ lcp: 4000 }), fact()).speed.ahead, [1]);
  const hidden = { t: "Buy", visible: false, screens: 3.2 }; assert.deepEqual(by(fact({ button: hidden }), fact(), fact()).button, { id: "button", title: "Main button", short: "a button in view", values: ["“Buy”, 3.2 screens down", "“Start”, in view", "“Start”, in view"], ahead: [1, 2] });
  assert.deepEqual(by(fact({ next: { kind: "action", fields: 1 } }), fact()).steps.ahead, []); assert.deepEqual(by(fact(), fact({ next: { kind: "page", fields: 9 } })).steps.ahead, [0]); assert.deepEqual(by(fact(), fact({ blocked: true })).speed, { id: "speed", title: "Main content on a slow phone", short: "speed", values: ["2.0 s", "Could not be read"], ahead: [] });
});
test("what is not filled in is asked for, and a figure from nowhere is caught", () => {
  const empty = readVersus(template(null, rivals), fact()); assert.equal(empty.notes.length, ids.length); assert.equal(empty.business.length, 0); assert.equal(empty.experience.length, 4);
  const t = filled("even"); assert.deepEqual(readVersus(t, fact()).notes, []); t.rows.price["acme.com"] = "From $19 a month"; const said = (i, x) => unsourced([x], "Plans from $29 a month"); assert.match(readVersus(t, fact(), said).notes.join(), /“\$19” is not on the page of acme\.com/);
  t.rows.price["acme.com"] = "Plans from $29 a month"; assert.deepEqual(readVersus(t, fact(), said).notes, []); t.rows.offer.you = "word ".repeat(20); t.rows.proof.ahead = "nobody"; assert.equal(readVersus(t, fact(), said).notes.length, 2); assert.equal(readVersus({ rivals: [] }, fact()), null);
});
test("the summary is fair, one competitor at a time: level is not ahead", () => {
  const s = v => summary(readVersus(v, fact())), none = { theirs: "", yours: "" }; assert.deepEqual(s(filled("even")), rivals.map(r => ({ name: r.name, ...none })));
  const level = s(filled(["you", "acme.com"])); assert.deepEqual([level[0].theirs, level[0].yours, level[1].theirs], ["", "", ""]); assert.match(level[1].yours, /^the offer, price and conditions, .* and the first phone screen$/);
  const acme = s(filled("acme.com")); assert.match(acme[0].theirs, /^the offer/); assert.equal(acme[0].yours, ""); assert.deepEqual(acme[1], { name: "other.com", ...none });
  assert.match(section(readVersus(filled("even"), fact()), tmpdir(), String), /acme\.com is not ahead of you<\/b> in any line\. <b>You are not ahead<\/b> in any line\./);
});
test("the brand is shown instead of the address", () => {
  const t = filled("acme.com"); t.rivals[0].label = "Acme"; const v = readVersus(t, fact()); assert.deepEqual(v.notes, []); assert.equal(summary(v)[0].name, "Acme"); assert.match(section(v, tmpdir(), String), /Next to Acme and other\.com/); assert.equal(template(t, t.rivals).rivals[0].label, "Acme");
});
test("adding a second competitor keeps what was written and asks who is ahead again", () => {
  const one = filled("you", rivals.slice(0, 1)), two = template(one, rivals); assert.equal(two.rows.offer["acme.com"], "Says it"); assert.equal(two.rows.offer["other.com"], ""); assert.equal(two.rows.offer.ahead, "pending"); assert.equal(template(one, rivals.slice(0, 1)).rows.offer.ahead, "you");
});
test("the report escapes what comes from a competitor and has no button of its own", () => {
  const t = filled("acme.com"); t.rows.offer["acme.com"] = "<img src=x onerror=alert(1)>"; const html = section(readVersus(t, fact()), tmpdir(), s => String(s).replace(/</g, "&lt;")); assert.ok(!html.includes("<img src=x")); assert.ok(!html.includes("<button")); assert.ok(html.indexOf("<table") > html.indexOf("<details"), "the lines are folded");
});
const page = (h1, more) => `<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>${h1}</title></head><body style="font:17px sans-serif;margin:20px"><h1>${h1}</h1>${more}</body></html>`;
test("a competitor is added to a finished review without touching it", async () => {
  const s = createServer((q, r) => { const b = { "/": page("Bread", '<a href="/order" style="background:#a00;color:#fff;padding:14px 24px;display:inline-block">Order bread</a>'), "/order": page("Order", '<form><input name="a"><input name="b"></form>') }[q.url]; r.writeHead(b ? 200 : 404, { "content-type": "text/html" }); r.end(b || "no"); }); await new Promise(ok => s.listen(0, "127.0.0.1", ok));
  const at = `127.0.0.1:${s.address().port}`, dir = mkdtempSync(join(tmpdir(), "lpi-test-")), run = (...a) => new Promise(ok => execFile(process.execPath, [join(import.meta.dirname, "../inspect.mjs"), "--report", dir, ...a], (e, o, err) => ok([e?.code || 0, o + err]))), get = f => readFileSync(join(dir, f), "utf8");
  try {
    const points = Object.fromEntries(POINTS.filter(p => p.kind === "measured").map(p => [p.id, { status: "pass", evidence: "e" }])), mine = JSON.stringify({ url: "https://mine.com/", date: "December 26, 2026 at 7:00 PM", runs: 1, facts: fact(), page: {}, points }), judged = JSON.stringify({ summary: "Written before." }); writeFileSync(join(dir, "measurements.json"), mine); writeFileSync(join(dir, "judgments.json"), judged);
    const [[, many], [, same]] = await Promise.all([run("--versus", "a.com", "--versus", "b.com", "--versus", "c.com"), run("--versus", "mine.com")]); assert.match(many, /at most 2/); assert.match(same, /cannot be the same page/); assert.ok(!existsSync(join(dir, "versus.json")));
    const [code, out] = await run("--versus", `http://${at}/`); assert.equal(code, 0, out); assert.match(out, /fill in versus\.json/); assert.equal(get("measurements.json"), mine); assert.equal(get("judgments.json"), judged);
    const v = JSON.parse(get("versus.json")); assert.deepEqual(v.rivals, [{ name: at, label: "", url: `http://${at}/`, folder: "versus-1" }]); const m = JSON.parse(get("versus-1/measurements.json")); assert.equal(m.runs, 1); assert.deepEqual([m.facts.button.t, m.facts.next.fields, m.points], ["Order bread", 2, undefined]); assert.match(get("versus-1/page-text.md"), /Bread/); assert.match(get("report.html"), /id="versus"/);
  } finally { s.closeAllConnections(); s.close(); rmSync(dir, { recursive: true, force: true }); }
});
