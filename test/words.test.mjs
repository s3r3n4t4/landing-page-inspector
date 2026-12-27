import { test } from "node:test"; import assert from "node:assert/strict"; import { inspect } from "./server.mjs";
import * as w from "../src/words.mjs";
test("a title, an image text and structured data have to say something", () => {
  for (const t of ["Home", "Inicio", "Acme", "Welcome to our official website | Acme", "Acme - Página principal"]) assert.ok(w.saysNothing(t, ["Acme"]), t);
  for (const t of ["Bookkeeping for coffee shops", "Acme: facturas para autónomos", "Acme | Invoicing"]) assert.ok(!w.saysNothing(t, ["Acme"]), t);
  for (const t of ["imagen1", "Image 3", "photo.jpg", "IMG_2034", "banner"]) assert.ok(w.emptyAlt(t), t);
  for (const t of ["", "Photo of a red bicycle", "Acme logo", "Image of the bridge at night", null]) assert.ok(!w.emptyAlt(t), String(t));
  assert.deepEqual(w.missingData([{ "@type": "Event", description: "x" }]), ["Event has no name, startDate or location"]);
  assert.deepEqual(w.missingData([{ "@type": "WebSite", url: "x" }, { "@type": ["LocalBusiness", "Store"], name: "A" }, { "@type": "Organization", "@id": "#a" }]), []);
});
test("the language of a text, and only when it is clear", () => {
  const es = "Hacemos las facturas de tu negocio y guardamos los gastos para que no tengas que pensar en ellos. ".repeat(6), en = "We keep the books of your business and explain the numbers to you in one short call every month. ".repeat(6);
  assert.equal(w.languageOf(es), "es"); assert.equal(w.languageOf(en), "en"); assert.equal(w.languageOf(es.slice(0, 90)), ""); assert.equal(w.languageOf("GraphQL Node Rust Docker ".repeat(40)), "");
});
test("fields: the keyboard by what the label says, and one form at a time", () => {
  const f = (type, says, o = {}) => ({ type, says, name: "", mode: "", form: 0, ...o });
  assert.ok(w.wrongKeyboard(f("text", "Correo electrónico"))); assert.ok(w.wrongKeyboard(f("text", "", { name: "phone" })));
  for (const x of [f("email", "Email"), f("text", "Email", { mode: "email" }), f("checkbox", "Send me news by email"), f("text", "Hotel name"), f("text", "Phone", { mode: "tel" })]) assert.ok(!w.wrongKeyboard(x), JSON.stringify(x));
  assert.equal(w.longestForm([f("text", "a"), f("radio", "b", { name: "q" }), f("radio", "c", { name: "q" }), f("email", "d", { form: 1 }), f("search", "e", { form: 2 })]).length, 2);
});
const text = "Hacemos las facturas de tu negocio y guardamos los gastos para que no tengas que pensar en ellos. ".repeat(3);
const careless = o => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Inicio</title><link rel="canonical" href="${o}/vieja"><script type="application/ld+json">{"@context":"https://schema.org","@type":"Event"}</script>
<style>body{margin:0;font:17px/1.5 sans-serif}section{padding:20px;min-height:500px}h1{font-size:40px}.b{display:inline-block;padding:14px 22px;background:#123;color:#fff}.f{height:60px;overflow:hidden}</style></head>
<body><header><a href="/">Klarix</a> <a href="#">Contacto</a></header><section><h1>Tus facturas al día</h1><p>${text}</p><a class="b" href="/alta">Probar gratis</a></section><section><h2>Funciones</h2><img src="/a.svg" width="300" height="200" alt="imagen1"><p class="f">Klarix pone el número y la fecha.</p><a href="/alta">Descubre más</a></section><section><h2>Guías</h2><p>${text}</p><a class="b" href="/guia">Descargar la guía</a></section><footer><a href="/privacidad">Privacidad</a></footer></body></html>`;
test("finds what is there but does not serve", async () => {
  const html = t => ["text/html; charset=utf-8", `<!DOCTYPE html><html lang="es"><title>x</title><body>${t}</body></html>`];
  const r = await inspect(o => ({ "/": ["text/html; charset=utf-8", careless(o)], "/a.svg": ["image/svg+xml", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"/>`], "/privacidad": html("<h1>Privacidad</h1>"), "/guia": html("Guía"), "/alta": html(`<h1>Alta</h1><form>${["Nombre", "Correo electrónico", "Teléfono"].map((t, i) => `<span>${t}</span><input name="c${i}">`).join("")}<button>Enviar</button></form>`) }));
  const says = { "seo-title": /does not say what is offered/, "seo-canonical": /another address/, "seo-language": /written in Spanish/, "robots-structured-data": /Event has no name/, "robots-links": /Descubre más/, "accessibility-alt-text": /imagen1/, "accessibility-large-text": /gets cut/, "trust-contact": /“Contacto” leads nowhere/, "conversion-final-cta": /Descargar la guía.*not the main action/, "conversion-form": /3 of 3 fields on \/alta/, "mobile-keyboard": /Correo electrónico/, "accessibility-names": /3 fields on \/alta/, "legal-privacy": /privacy notice is empty/ };
  for (const [id, re] of Object.entries(says)) { assert.match(r[id].status, /fail|improve/, `${id}: ${JSON.stringify(r[id])}`); assert.match(r[id].evidence, re, id); }
});
test("measures the page under a window that opens on arrival", async () => {
  const r = await inspect(() => ({ "/": ["text/html; charset=utf-8", `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="googlebot" content="noindex"><title>Stock counts for small shops</title><meta name="description" content="Welcome to our website. Here you will find information about our company and all the services that we offer."><style>body{margin:0;font:17px/1.5 sans-serif;color:#111}a{display:inline-block;padding:12px}</style></head><body><h1>Count your stock with your phone</h1><p>${"Scan the shelf and see what is missing. ".repeat(8)}</p><a href="#more">See the plans</a><section id="more"><h2>Plans</h2><p>From $9 a month.</p></section><dialog id="d"><h2>Wait!</h2><form><input aria-label="Email" type="email"><button>Join</button></form></dialog><script>setTimeout(() => d.showModal(), 200)</script></body></html>`] }));
  assert.match(r["conversion-popups"].status, /fail|improve/); for (const id of ["accessibility-contrast", "accessibility-keyboard"]) assert.equal(r[id].status, "pass", `${id}: ${JSON.stringify(r[id])}`);
  assert.equal(r["seo-indexable"].status, "fail"); assert.match(r["seo-description"].evidence, /any site/); assert.equal(r["trust-contact"].status, "fail");
});
test("a page without the viewport tag is shrunk, and hidden options are tapped on their label", async () => {
  const r = await inspect(() => ({ "/": ["text/html; charset=utf-8", `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Canvas backpacks made to last</title><style>body{margin:0;font:16px/1.5 sans-serif;color:#111}.b{display:inline-block;padding:14px 22px;background:#123;color:#fff}section{min-height:900px}</style></head><body><nav><a href="/#gone">Our team</a></nav><section id="buy"><h1>Canvas backpacks</h1><p>${"Made to last ten years. ".repeat(12)}</p><button class="b">Add to bag</button></section><section style="min-height:1500px"><h2>Care</h2></section><section><h2>Ready?</h2><a class="b" href="#buy">Choose yours</a></section></body></html>`] }));
  assert.match(r["mobile-text-size"].evidence, /shrinks the whole page/); assert.match(r["conversion-anchors"].evidence, /#gone/); assert.equal(r["conversion-final-cta"].status, "pass", r["conversion-final-cta"].evidence);
  const q = await inspect(() => ({ "/": ["text/html; charset=utf-8", `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>x</title><style>.s{display:flex;gap:4px}.s label{position:relative;width:18px;height:18px}.s input{position:absolute;inset:0;margin:0;opacity:0}.s span{display:block;width:18px;height:18px;background:#a33}.t{display:none}.big label{display:block;padding:14px}</style></head><body><h1>Colours</h1><div class="s">${["Moss", "Rust"].map(c => `<label><input type="radio" name="c"><span></span><b class="t">${c}</b></label>`).join("")}</div><div class="big">${["Small", "Large"].map(c => `<label><input type="radio" name="z"> ${c}</label>`).join("")}</div></body></html>`] }));
  assert.match(q["mobile-tap-targets"].evidence, /Moss \(18×18 px\); Rust/); assert.doesNotMatch(q["mobile-tap-targets"].evidence, /Small|Large/);
});
