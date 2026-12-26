// What a first review used to get wrong: the main button, texts over photos and links left unchecked.
import { test } from "node:test"; import assert from "node:assert/strict"; import { inspect } from "./server.mjs"; import { mainAction } from "../src/action.mjs"; import { evaluate } from "../src/evaluate.mjs";
const b = (t, href, y, o = {}) => ({ t, href, x: 20, y, w: 200, h: 44, solid: true, emphasis: 4, inNav: false, fixed: false, ...o }), screen = (H, W, buttons) => ({ url: "https://x.com/", H, W, buttons });
const status = main => evaluate({ main })["attention-cta-visible"];
test("the main button is the same action on both screens", () => {
  const tour = b("Take a 3-minute tour", "/tour", 160, { w: 292, h: 58, emphasis: 1.2 }), end = [b("Try it free", "https://app.x.com/signup?from=body", 1700), b("Try it free", "https://app.x.com/signup?from=end", 5000)];
  const m = mainAction(screen(900, 1440, [b("Have an account? Sign in", "/login", 28), b("Want an account? Sign up free", "https://app.x.com/signup", 28, { inNav: true }), tour, ...end]), screen(844, 390, [tour, ...end]));
  assert.equal(m.desktop.t, "Want an account? Sign up free"); assert.equal(m.mobile.t, "Try it free"); assert.equal(status(m).status, "improve");
  assert.equal(status(m).evidence, "Main button: “Want an account? Sign up free” (on mobile, “Try it free”). Visible on desktop without scrolling; on mobile the first one is 2.0 screens down.");
});
test("the main button is the one repeated, not the widest", () => {
  const pair = [b("Start free", "#start", 1100, { w: 112 }), b("See examples", "#tour", 1100, { x: 140, w: 140 })];
  assert.equal(mainAction(screen(900, 1440, [b("Start free", "#start", 16, { inNav: true, w: 112 }), ...pair]), screen(844, 390, pair)).mobile.t, "Start free");
});
test("the same words on each product are a list, not the main button", () => {
  const cards = ["a", "b", "c", "d", "e"].map((p, i) => b("See details", `/product/${p}`, 4000 + i * 300)), get = b("Get the app", "/app", 16, { inNav: true, w: 120 });
  const m = mainAction(screen(900, 1440, [get, b("Get the app", "/app", 1200), ...cards]), screen(844, 390, [get, b("Get the app", "/app", 1200), ...cards])); assert.equal(m.desktop.t, "Get the app"); assert.equal(m.mobile.visible, true);
});
test("the main button: a fixed one counts, cards and cookies do not, and the person can name it", () => {
  const buy = b("Buy now", "#buy", 2000), card = b("A long story about a customer", "/story", 200, { w: 380, h: 400 }), cookies = b("Accept all cookies", "", 300), bar = b("Buy now", "#buy", 780, { fixed: true });
  assert.equal(status(mainAction(screen(900, 1440, [b("Buy now", "#buy", 400), card, cookies]), screen(844, 390, [card, cookies, buy, bar]))).status, "pass");
  assert.equal(mainAction(screen(900, 1440, [buy, b("Read more", "/more", 100)]), screen(844, 390, [buy]), "read").desktop.t, "Read more");
  assert.equal(status(mainAction(screen(900, 1440, [buy]), screen(844, 390, [buy]), "nope")).status, "pending"); assert.equal(status(mainAction(screen(900, 1440, []), screen(844, 390, []))).status, "fail");
});
const page = (extra, css = "") => `<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>x</title><style>body{margin:0;font:18px sans-serif;color:#111;background:#fff}.p{padding:40px 20px}.dark{background:linear-gradient(#111,#333)}.light{background:linear-gradient(#eee,#fff)}.w{color:#fff}${css}</style></head><body><h1>Headline</h1>${extra}</body></html>`;
const see = async (html, extra = {}) => inspect(() => ({ "/": ["text/html; charset=utf-8", html], ...extra }));
const svg = encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="300"><rect width="900" height="300" fill="#f4f4f4"/></svg>');
const links = Array.from({ length: 90 }, (_, i) => `<a href="/p${i}">Page ${i}</a> `).join(""), routes = Object.fromEntries(Array.from({ length: 89 }, (_, i) => [`/p${i}`, ["text/html", "ok"]]));
// The three pages are measured at the same time.
const pages = Promise.all([
  see(page('<div class="p dark"><p class="w">White on dark</p></div><div style="height:2000px"></div><div class="p light"><p>Dark on light</p></div>')),
  see(page(`<div style="position:relative;height:300px"><img alt="" src="data:image/svg+xml,${svg}" style="position:absolute;inset:0;width:100%;height:100%"><p class="w" style="position:relative;margin:0;padding:40px">White over a pale photo</p></div><div class="p dark"><p style="color:#fff;opacity:.25">Faded text</p></div>`)),
  see(page(links), routes)]);
test("measures texts over images and gradients", async () => {
  const [good, bad] = (await pages).map(r => r["accessibility-contrast"]);
  assert.equal(good.status, "pass", good.evidence); assert.match(good.evidence, /^3 texts measured, 2 of them over an image or gradient/);
  assert.match(bad.evidence, /White over a pale photo” \(1\.\d+:1 over an image/, bad.evidence); assert.match(bad.evidence, /Faded text” \([12]\.\d+:1 over an image/);
});
test("checks every link, and says how many", async () => { const r = (await pages)[2]["technical-links"]; assert.equal(r.status, "fail"); assert.match(r.evidence, /\/p89 \(404\)/); });
test("contrast that was not fully measured does not pass", () => {
  const t = (t, contrast) => ({ t, contrast, minimum: 4.5, px: 16 }), many = k => Array.from({ length: k }, (_, i) => t("ok " + i, 9)), see = (desktop, mobile = []) => evaluate({ desktop: { texts: desktop }, mobile: { texts: mobile } })["accessibility-contrast"];
  assert.equal(see([...many(5), t("photo", null)]).status, "pending"); assert.match(see([...many(5), t("photo", null)]).evidence, /“photo”/);
  assert.equal(see([...many(5), t("photo", null)], [t("photo", 8)]).status, "pass"); assert.equal(see([...many(30), t("photo", null)]).status, "pass"); assert.match(see([...many(30), t("photo", null)]).evidence, /30 of 31 texts measured.*“photo”/);
});
