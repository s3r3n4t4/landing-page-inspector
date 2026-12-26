// Cases that gave false alarms on real landing pages.
import { test } from "node:test"; import assert from "node:assert/strict"; import { inspect } from "./server.mjs"; import { owner } from "../src/network.mjs"; import { merge } from "../src/score.mjs";
const P = `<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>x</title><style>body{margin:0;font:16px sans-serif}.cta{display:inline-block;padding:12px 20px;background:#0a3;color:#000}.demo{display:inline-block;padding:12px 20px;background:#fff;border:1px solid #ccc}
.box{position:relative;height:120px}.back{position:absolute;inset:0;background:#111;pointer-events:none}.box p{position:relative;color:#fff;margin:0;padding:20px}.chat{position:fixed;right:8px;bottom:8px;background:#25d366;color:#000;padding:14px;width:220px}.pale{color:oklch(0.85 0 0);background:oklch(1 0 0)}.sticky{position:sticky;top:0;height:800px}
.panel{display:none}.panel.on{display:block;position:fixed;inset:0;background:#fff;z-index:9}@media(min-width:601px){.icon{display:none}}@media(max-width:600px){nav.wide{display:none}}</style></head><body>
<header><nav class="wide"><a href="#a">One</a> <a href="#a">Two</a> <a href="#a">Three</a></nav><button class="icon"><svg width="24" height="24"></svg></button></header>
<div class="panel"><a href="#a">One</a><br><br><a href="#b">Two</a><br><br><a href="#c">Three</a></div>
<h1 id="a">A large headline</h1><a class="demo" href="#b">Watch the demo now</a> <a class="cta" href="#c">Start free today</a><div class="box" id="b"><div class="back"></div><p>White text over an overlapping background</p></div>PALE<section class="sticky" id="c">Sticky section</section><button class="chat">Chat with us here?</button>
<img src="https://bat.bing.invalid/pixel" alt="" hidden><script>document.querySelector(".icon").addEventListener("click",()=>document.querySelector(".panel").classList.add("on"))</script></body></html>`;
test("complex pages without false alarms", async () => {
  const r = await inspect(() => ({ "/": ["text/html; charset=utf-8", P.replace("PALE", "")] })), show = id => `${id}: ${JSON.stringify(r[id])}`;
  assert.equal(r["mobile-menu"].status, "pass", show("mobile-menu")); assert.equal(r["conversion-popups"].status, "pass", show("conversion-popups"));
  assert.equal(r["accessibility-contrast"].status, "pass", show("accessibility-contrast")); assert.match(r["attention-cta-visible"].evidence, /Start free/); assert.notEqual(r["technical-resources"].status, "fail", show("technical-resources"));
  assert.equal(r["accessibility-names"].status, "fail", "the unnamed menu icon is only visible on mobile"); assert.equal(r["attention-headline"].status, "pass", show("attention-headline"));
});
test("measures the contrast of modern colors", async () => { const r = await inspect(() => ({ "/": ["text/html; charset=utf-8", P.replace("PALE", '<p class="pale">Pale text in oklch</p>')] })); assert.match(r["accessibility-contrast"].evidence, /Pale text in oklch/); });
test("domains with the same owner, and corrections by hand", () => {
  assert.equal(owner("static.linear.app"), owner("linear.app")); assert.equal(owner("www.example.com.mx"), "example.com.mx"); assert.notEqual(owner("a.com.mx"), owner("b.com.mx"));
  const p = merge({ "mobile-menu": { status: "fail", evidence: "x" } }, { "mobile-menu": { status: "pass", evidence: "I opened it by hand." } }).find(x => x.id === "mobile-menu"); assert.equal(p.status, "pass"); assert.ok(p.corrected);
});
test("the hidden field that traps bots is not a field without a label", async () => {
  const form = trap => `<form><div ${trap}><input type="text" name="b_1"></div><input type="email" name="email" aria-label="Your email"><button>Subscribe</button></form>`;
  for (const trap of ['aria-hidden="true" style="position:absolute;left:0"', 'style="position:absolute;left:-5000px"']) { const r = await inspect(() => ({ "/": ["text/html; charset=utf-8", P.replace("PALE", form(trap))] })); assert.equal(r["conversion-form"].status, "pass", JSON.stringify(r["conversion-form"])); }
});
