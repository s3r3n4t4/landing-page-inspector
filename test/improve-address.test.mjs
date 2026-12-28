import { test } from "node:test"; import assert from "node:assert/strict"; import { createServer } from "node:http"; import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import * as I from "../src/improve.mjs"; import { view } from "../src/view.mjs";
const site = async routes => { const s = createServer((q, r) => { const x = routes[q.url.split("?")[0]]; r.writeHead(x ? 200 : 404, { "content-type": x?.[0] || "text/plain" }); r.end(x?.[1]); }); await new Promise(ok => s.listen(0, "127.0.0.1", ok)); return { url: `http://127.0.0.1:${s.address().port}/`, close: () => { s.closeAllConnections(); s.close(); } }; };
const review = url => { const d = mkdtempSync(join(tmpdir(), "lpi-test-")); writeFileSync(join(d, "measurements.json"), JSON.stringify({ url, page: { title: "Home" }, points: { "seo-title": { status: "fail", evidence: "e" } } })); return d; };
const head = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Home</title><link rel="stylesheet" href="/a.css">`, svg = ["image/svg+xml", `<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>`], css = ["text/css", "body{background:url(/b.svg)}"], c = (title, points = []) => ({ title, why: "", how: "h", texts: [], waiting: "", points });
const SIMPLE = `${head}<script src="/m.js" defer></script></head><body><h1>Hello bread people</h1><img src="/i.svg" alt="loaf"><a href="/about">About</a></body></html>`;
const BUILT = `${head}<script>window.__NEXT_DATA__={}</script></head><body><div id="root"></div><script>setTimeout(()=>{document.querySelector("#root").innerHTML='<h1 onclick="x()">Hello built people</h1><img src="/i.svg" alt="loaf"><p style="background:url(/b.svg)">Text</p>';const s=new CSSStyleSheet();s.replaceSync("h1{color:red}");document.adoptedStyleSheets=[s];const e=document.createElement("style");document.head.append(e);e.sheet.insertRule("p{margin:3px}")},50)</script></body></html>`;
const routes = html => ({ "/": ["text/html", html], "/a.css": css, "/i.svg": svg, "/b.svg": svg, "/m.js": ["text/javascript", "document.title += '!'"] });

test("a simple page is saved as it is, and the result can replace it", async () => {
  const s = await site(routes(SIMPLE)), dir = review(s.url);
  try {
    const x = await I.start(dir, {}), file = join(x.folder, "index.html"), html = readFileSync(file, "utf8"); assert.deepEqual([x.mode, x.simple], ["address", true]); assert.match(html, /<script src="files\/m-\w+\.js" defer>/); assert.match(html, /href="files\/a-\w+\.css"/); assert.ok(html.includes(`href="${s.url}about"`)); assert.equal(readdirSync(join(x.folder, "files")).length, 4);
    writeFileSync(file, html.replace("Hello bread people", "Fresh bread")); I.done(dir, 1, 1); const r = I.use(dir, "all"); assert.ok(readFileSync(join(r.to, "index.html"), "utf8").includes("<h1>Fresh bread</h1>")); assert.ok(existsSync(join(r.to, "files")));
  } finally { s.close(); rmSync(dir, { recursive: true, force: true }); }
});
test("a page that a framework builds is saved as people see it, without its code", async () => {
  const s = await site(routes(BUILT)), dir = review(s.url);
  try {
    const x = await I.start(dir, {}), html = readFileSync(join(x.folder, "index.html"), "utf8"); assert.equal(x.simple, false); assert.equal(x.scripts, 2); assert.match(html, /<h1>Hello built people<\/h1>/); assert.doesNotMatch(html, /<script|onclick/); assert.match(html, /h1 \{ color: red; \}/); assert.match(html, /p \{ margin: 3px; \}/); assert.match(html, /style="background: ?url\('files\/b-\w+\.svg'\)/);
  } finally { s.close(); rmSync(dir, { recursive: true, force: true }); }
});
test("a project that has to be run is measured where it runs, and the view shows both pages", async () => {
  const a = await site(routes(BUILT)), b = await site(routes(BUILT.replace("<title>Home", "<title>Fresh bread at your door by 8 am").replace("Hello built people", "Fresh bread"))), dir = review(a.url), source = mkdtempSync(join(tmpdir(), "lpi-test-"));
  try {
    writeFileSync(join(source, "App.jsx"), "export default () => <h1>{t.title}</h1>\n"); const x = await I.start(dir, { source }); assert.equal(x.mode, "project"); writeFileSync(join(x.folder, "App.jsx"), "export default () => <h1>Fresh bread</h1>\n"); I.done(dir, 1, 1);
    const changes = [c("A", [{ id: "seo-title", kind: "measured" }])]; await assert.rejects(I.check(dir, changes, {}), /--url/); assert.equal(I.forView(dir), null);
    const r = await I.check(dir, changes, { url: b.url, runs: 1 }); assert.deepEqual([r.solved, r.worse, r.still, r.notes], [["seo-title"], [], [], []]); const v = I.forView(dir); assert.match(v.today, /Hello built people/); assert.match(v.after, /<h1>Fresh bread/); assert.match(view(v, changes, { url: "https://x.com/", command: "c" }), /1 problem solved and nothing got worse/);
  } finally { a.close(); b.close(); for (const d of [dir, source]) rmSync(d, { recursive: true, force: true }); }
});
test("what appears while people scroll is saved, and what takes the place of another thing is not", async () => {
  const icon = ["image/svg+xml", `<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><path d="M0 0h9v9z"/></svg>`], body = `<style>section{height:900px}.f{opacity:0;transition:opacity .2s}.f.on{opacity:1}#hero{position:relative}#one,#two{position:absolute;top:740px;left:50px}#two{opacity:0}</style><div id="hero" style="height:900px"><h1 id="one">The first headline</h1><h2 id="two">What comes after it, in the same place</h2></div><section><p class="f">Words that fade in</p></section><section><p class="f">And these too</p><i class="i" style="--icon:url(/i2.svg)"></i></section>`;
  const page = `${head}<script>window.__NEXT_DATA__={}</script></head><body><div id="root"></div><script>setTimeout(()=>{document.querySelector("#root").innerHTML=${JSON.stringify(body).replace(/<\//g, "<\\/")};document.documentElement.style.cssText="overflow:hidden;height:100%;scrollbar-gutter:stable";const o=new IntersectionObserver(l=>l.forEach(x=>x.target.classList.toggle("on",x.isIntersecting)));document.querySelectorAll(".f").forEach(e=>o.observe(e));const go=()=>{const k=scrollY>300;document.querySelector("#one").style.opacity=k?0:1;document.querySelector("#two").style.opacity=k?1:0};addEventListener("scroll",go)},50)</script></body></html>`;
  const s = await site({ ...routes(page), "/i2.svg": icon, "/a.css": ["text/css", ".i{display:block;width:30px;height:30px;background:#000;mask-image:var(--icon)}"] }), dir = review(s.url);
  try {
    const x = await I.start(dir, {}), html = readFileSync(join(x.folder, "index.html"), "utf8"); for (const t of ["Words that fade in", "And these too"]) assert.match(html, new RegExp(`<p class="f"[^>]*style="[^"]*opacity: 1[^>]*>${t}`)); assert.match(html, /<h1 id="one"[^>]*>The first/); assert.doesNotMatch(html.match(/<h2 id="two"[^>]*>/)[0], /opacity: 1/); assert.match(x.notes.join(" "), /only appear while people scroll.*“What comes after it/);
    assert.doesNotMatch(html.match(/<html[^>]*>/)[0], /scrollbar-gutter|height|hidden/); assert.match(html, /--icon: ?url\('data:image\/svg\+xml;base64,/);
  } finally { s.close(); rmSync(dir, { recursive: true, force: true }); }
});
