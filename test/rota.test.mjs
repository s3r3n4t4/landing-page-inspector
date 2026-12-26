import { test } from "node:test"; import assert from "node:assert/strict"; import { revisar } from "./servidor.mjs";
// Clave falsa, partida para que ningún buscador de claves la confunda con una real.
const CLAVE = "sk_" + "live_" + "0".repeat(24);
const PAGINA = `<!DOCTYPE html><html><head><title>Hola</title><meta name="robots" content="noindex"><style>.g{color:#bbb}.a{width:900px;height:20px;background:#eee}:focus{outline:none}@media(max-width:600px){nav{display:none}}@keyframes m{to{transform:translateX(90px)}}.m{width:40px;height:40px;background:red;animation:m 1s infinite alternate}</style></head>
<body><header><nav><a href="#nada">Servicios</a> <a href="/no-existe">Precios</a></nav></header><div class="m"></div><h3>Bienvenidos</h3><p class="g">Texto pálido que casi no se lee en la página.</p><div class="a"></div>
<details><summary>Ver proyecto</summary><img src="/falta.jpg"></details><button></button><form><input name="correo"></form><a href="/x">clic aquí</a><div id="js"></div>
<script>document.getElementById("js").textContent="Contenido generado solamente mediante programación invisible para algunos rastreadores automáticos sencillos";const k="${CLAVE}";throw new Error("roto")</script></body></html>`;
test("encuentra los problemas de una página rota", async () => {
  const r = await revisar(() => ({ "/": ["text/html; charset=utf-8", PAGINA], "/.env": ["text/plain", "SECRETO=1"] }));
  for (const id of ["seo-indexable", "seo-canonica", "seo-idioma", "seo-descripcion", "robots-datos", "robots-compartir", "atencion-dominante", "atencion-boton-visible", "celular-pantalla", "conversion-anclas", "conversion-formulario", "tecnica-recursos", "tecnica-enlaces", "tecnica-secretos", "accesibilidad-nombres", "accesibilidad-movimiento", "legal-privacidad"]) assert.equal(r[id].estado, "falla", `${id}: ${JSON.stringify(r[id])}`);
  for (const id of ["accesibilidad-contraste", "accesibilidad-teclado", "accesibilidad-alternativos", "robots-enlaces", "robots-texto", "tecnica-errores", "celular-teclado"]) assert.match(r[id].estado, /falla|mejorable/, `${id}: ${JSON.stringify(r[id])}`);
  assert.match(r["tecnica-secretos"].evidencia, /\.env/); assert.ok(!JSON.stringify(r).includes(CLAVE), "la clave completa no debe salir en el informe");
  assert.equal(r["tecnica-https"].estado, "na");
});
