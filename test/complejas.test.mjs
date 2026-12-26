// Casos que dieron avisos falsos en landings reales.
import { test } from "node:test"; import assert from "node:assert/strict"; import { revisar } from "./servidor.mjs"; import { duenio } from "../src/red.mjs"; import { juntar } from "../src/puntuar.mjs";
const P = `<!DOCTYPE html><html lang="es"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>x</title><style>body{margin:0;font:16px sans-serif}.cta{display:inline-block;padding:12px 20px;background:#0a3;color:#000}.demo{display:inline-block;padding:12px 20px;background:#fff;border:1px solid #ccc}
.caja{position:relative;height:120px}.fondo{position:absolute;inset:0;background:#111;pointer-events:none}.caja p{position:relative;color:#fff;margin:0;padding:20px}.chat{position:fixed;right:8px;bottom:8px;background:#25d366;color:#000;padding:14px;width:220px}.palido{color:oklch(0.85 0 0);background:oklch(1 0 0)}.fija{position:sticky;top:0;height:800px}
.panel{display:none}.panel.si{display:block;position:fixed;inset:0;background:#fff;z-index:9}@media(min-width:601px){.icono{display:none}}@media(max-width:600px){nav.pc{display:none}}</style></head><body>
<header><nav class="pc"><a href="#a">Uno</a> <a href="#a">Dos</a> <a href="#a">Tres</a></nav><button class="icono"><svg width="24" height="24"></svg></button></header>
<div class="panel"><a href="#a">Uno</a><br><br><a href="#b">Dos</a><br><br><a href="#c">Tres</a></div>
<h1 id="a">Un título grande</h1><a class="demo" href="#b">Ver la demo ahora</a> <a class="cta" href="#c">Empezar gratis hoy</a><div class="caja" id="b"><div class="fondo"></div><p>Texto blanco sobre un fondo superpuesto</p></div>PALIDO<section class="fija" id="c">Sección pegajosa</section><button class="chat">¿Hablamos por aquí?</button>
<img src="https://bat.bing.invalid/pixel" alt="" hidden><script>document.querySelector(".icono").addEventListener("click",()=>document.querySelector(".panel").classList.add("si"))</script></body></html>`;
test("páginas complejas sin avisos falsos", async () => {
  const r = await revisar(() => ({ "/": ["text/html; charset=utf-8", P.replace("PALIDO", "")] })), ver = id => `${id}: ${JSON.stringify(r[id])}`;
  assert.equal(r["celular-menu"].estado, "pasa", ver("celular-menu")); assert.equal(r["conversion-ventanas"].estado, "pasa", ver("conversion-ventanas"));
  assert.equal(r["accesibilidad-contraste"].estado, "pasa", ver("accesibilidad-contraste")); assert.match(r["atencion-boton-visible"].evidencia, /Empezar gratis/); assert.notEqual(r["tecnica-recursos"].estado, "falla", ver("tecnica-recursos"));
  assert.equal(r["accesibilidad-nombres"].estado, "falla", "el icono de menú sin nombre solo se ve en celular"); assert.equal(r["atencion-dominante"].estado, "pasa", ver("atencion-dominante"));
});
test("mide el contraste de colores modernos", async () => { const r = await revisar(() => ({ "/": ["text/html; charset=utf-8", P.replace("PALIDO", '<p class="palido">Texto pálido en oklch</p>')] })); assert.match(r["accesibilidad-contraste"].evidencia, /Texto pálido en oklch/); });
test("dominios del mismo dueño y corrección a mano", () => {
  assert.equal(duenio("static.linear.app"), duenio("linear.app")); assert.equal(duenio("www.ejemplo.com.mx"), "ejemplo.com.mx"); assert.notEqual(duenio("a.com.mx"), duenio("b.com.mx"));
  const p = juntar({ "celular-menu": { estado: "falla", evidencia: "x" } }, { "celular-menu": { estado: "pasa", evidencia: "Lo abrí a mano." } }).find(x => x.id === "celular-menu"); assert.equal(p.estado, "pasa"); assert.ok(p.corregido);
});
