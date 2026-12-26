import { test } from "node:test"; import assert from "node:assert/strict"; import { inspect } from "./server.mjs";
// Fake key, split so that no key scanner mistakes it for a real one.
const KEY = "sk_" + "live_" + "0".repeat(24);
const page = (field, link) => `<!DOCTYPE html><html><head><title>Hello</title><meta name="robots" content="noindex"><style>.g{color:#bbb}.a{width:900px;height:20px;background:#eee}:focus{outline:none}@media(max-width:600px){nav{display:none}}@keyframes m{to{transform:translateX(90px)}}.m{width:40px;height:40px;background:red;animation:m 1s infinite alternate}</style></head>
<body><header><nav><a href="#nothing">Services</a> <a href="/missing">Pricing</a></nav></header><div class="m"></div><h3>Welcome</h3><p class="g">Pale text that can hardly be read on the page.</p><div class="a"></div>
<details><summary>View project</summary><img src="/missing.jpg"></details><button></button><form><input name="${field}"></form><a href="/x">${link}</a><div id="js"></div>
<script>document.getElementById("js").textContent="Content generated exclusively through programming invisible for certain simple automatic crawlers";const k="${KEY}";throw new Error("broken")</script></body></html>`;
// The rules read pages in English and in Spanish.
for (const [language, field, link] of [["English", "email", "click here"], ["Spanish", "correo", "clic aquí"]]) test(`finds the problems of a broken page in ${language}`, async () => {
  const r = await inspect(() => ({ "/": ["text/html; charset=utf-8", page(field, link)], "/.env": ["text/plain", "SECRET=1"] }));
  for (const id of ["seo-indexable", "seo-canonical", "seo-language", "seo-description", "robots-structured-data", "robots-sharing", "attention-headline", "attention-cta-visible", "mobile-viewport", "conversion-anchors", "conversion-form", "technical-resources", "technical-links", "technical-secrets", "accessibility-names", "accessibility-motion", "legal-privacy"]) assert.equal(r[id].status, "fail", `${id}: ${JSON.stringify(r[id])}`);
  for (const id of ["accessibility-contrast", "accessibility-keyboard", "accessibility-alt-text", "robots-links", "robots-text", "technical-errors", "mobile-keyboard"]) assert.match(r[id].status, /fail|improve/, `${id}: ${JSON.stringify(r[id])}`);
  assert.match(r["technical-secrets"].evidence, /\.env/); assert.ok(!JSON.stringify(r).includes(KEY), "the full key must not appear in the report");
  assert.equal(r["technical-https"].status, "na");
});
