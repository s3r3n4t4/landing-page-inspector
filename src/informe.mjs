import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { puntuar, contar, instruccion, plan, tareas, resumen } from "./puntuar.mjs";
const h = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const NOMBRE = { pasa: "Pasa", mejorable: "Mejorable", falla: "Falla", na: "No aplica", pendiente: "Pendiente" };

export function informe({ url, fecha, puntos, dir, antes }) {
  const r = puntuar(puntos), previo = antes && puntuar(antes.puntos);
  const mal = p => p.estado === "falla" || p.estado === "mejorable";
  const foto = f => { const a = join(dir, "capturas", f); return existsSync(a) ? `data:image/jpeg;base64,${readFileSync(a).toString("base64")}` : ""; };
  const fotos = existsSync(join(dir, "capturas")) ? readdirSync(join(dir, "capturas")).filter(f => /^(computadora|celular)-(\d\d|menu)\.jpg$/.test(f)).sort() : [];
  // Las capturas nombradas en una evidencia llevan a la imagen.
  const conFotos = t => h(t).replace(/\b(?:computadora|celular)-(?:\d\d|menu)\b/g, n => fotos.includes(n + ".jpg") ? `<a href="#cap-${n}">${n}</a>` : n);
  const copiar = (id, que, texto = "Copiar") => `<button type="button" class="copiar" data-de="${id}" aria-label="${h(texto === "Copiar" ? `Copiar ${que}` : texto)}">${h(texto)}</button>`;
  const bloque = (id, titulo, nota, texto) => `<div class="copia"><div><h3>${titulo}</h3><p>${nota}</p></div>${copiar(id, titulo.toLowerCase())}<details><summary>Ver el texto</summary><pre id="${id}">${h(texto)}</pre></details></div>`;
  const propuestas = r.primero.filter(p => p.textos.length).concat(puntos.filter(p => p.textos.length && !mal(p)));
  const origen = p => p.corregido ? "Corregido a mano" : p.tipo === "medido" ? "Medido por el programa" : "Opinión con criterio fijo";
  const detalle = p => `<article class="punto" id="${p.id}"><h4><span class="e ${p.estado}">${NOMBRE[p.estado]}</span> ${h(p.titulo)}</h4>
<dl><dt>Evidencia</dt><dd>${conFotos(p.evidencia)}</dd><dt>Por qué importa</dt><dd>${h(p.porque)}</dd><dt>Cómo arreglarlo</dt><dd>${h(p.arreglo)}${p.textos.length ? ` <a href="#t-${p.id}">Ver el texto propuesto</a>` : ""}</dd></dl>
${p.codigo ? `<div class="copia"><h5>Código de ejemplo</h5>${copiar("c-" + p.id, "el código")}<pre class="codigo" id="c-${p.id}">${h(p.codigo)}</pre></div>` : ""}
<div class="copia"><h5>Instrucción para tu IA</h5>${copiar("i-" + p.id, "la instrucción")}<details><summary>Ver el texto</summary><pre id="i-${p.id}">${h(instruccion(p, url))}</pre></details></div>
<p class="tipo">${origen(p)}</p></article>`;
  const linea = p => `<li><span class="e ${p.estado}">${NOMBRE[p.estado]}</span> <span><b>${h(p.titulo)}.</b> ${conFotos(p.evidencia)}<small>${h(p.porque)} ${origen(p)}.</small></span></li>`;
  const texto = p => p.textos.map((t, i) => `<article class="punto copia"${i ? "" : ` id="t-${p.id}"`}><h3>${h(t.donde ? t.donde[0].toUpperCase() + t.donde.slice(1) : p.titulo)}</h3>${copiar(`p-${p.id}-${i}`, `el texto para ${t.donde || p.titulo.toLowerCase()}`)}${t.antes ? `<p class="hoy">Hoy dice: ${h(t.antes)}</p>` : ""}<pre id="p-${p.id}-${i}">${h(t.despues)}</pre><p class="tipo">${mal(p) ? `Resuelve: <a href="#${p.id}">${h(p.titulo.toLowerCase())}</a>` : `Opcional: ${h(p.titulo.toLowerCase())}, que ya pasa`}</p></article>`).join("");
  const [pc, cel] = [foto("computadora-01.jpg"), foto("celular-01.jpg")];
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Revisión de ${h(new URL(url).host)}</title>
<style>
:root{--t:#14181f;--s:#596273;--l:#dfe3ea;--f:#f4f6f9;--a:#1f4fd8;--ok:#0b6b43;--me:#8a5300;--ma:#b3261e}
*{box-sizing:border-box}body{margin:0;font:16px/1.55 system-ui,"Segoe UI",sans-serif;color:var(--t);background:#fff}main{max-width:1040px;margin:auto;padding:40px 20px 80px}
h1{font-size:clamp(30px,5vw,46px);line-height:1.1;letter-spacing:-.02em;margin:0 0 8px;text-wrap:balance}h2{font-size:26px;letter-spacing:-.01em;margin:56px 0 16px}h3{font-size:20px;margin:40px 0 12px;display:flex;justify-content:space-between;gap:16px;border-top:1px solid var(--l);padding-top:20px}h4{font-size:17px;margin:0 0 10px}
p{max-width:68ch}a{color:var(--a)}.s,.tipo{color:var(--s)}.tipo{font-size:14px;margin:10px 0 0}.vistas{display:grid;grid-template-columns:1fr 150px;gap:16px;align-items:start;margin-top:28px}.vistas img{width:100%;border:1px solid var(--l);border-radius:8px;display:block}
.tabla{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:11px 12px 11px 0;border-bottom:1px solid var(--l);vertical-align:middle}td.n{font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}.b{height:8px;background:var(--f);border-radius:4px;min-width:90px}.b i{display:block;height:100%;border-radius:4px;background:currentColor}
.Bien,.e.pasa{color:var(--ok)}.Mejorable,.e.mejorable{color:var(--me)}.Mal,.e.falla{color:var(--ma)}.Sin,.e.na,.e.pendiente{color:var(--s)}.e{font-weight:650;white-space:nowrap}
.primero{padding-left:22px}.primero li{margin:10px 0}.punto{background:var(--f);border-radius:10px;padding:18px 20px;margin:12px 0}dl{margin:0;display:grid;grid-template-columns:140px 1fr;gap:6px 16px}dt{color:var(--s)}dd{margin:0;overflow-wrap:anywhere}
.lineas{list-style:none;padding:0}.lineas li{display:grid;grid-template-columns:92px 1fr;gap:12px;padding:9px 0;border-bottom:1px solid var(--l);overflow-wrap:anywhere}
.copia{display:grid;grid-template-columns:1fr auto;gap:8px 16px;align-items:start}.hoy{color:var(--s);overflow-wrap:anywhere;max-width:none}.copia>.hoy,.copia>details,.copia>pre,.copia>.tipo{grid-column:1/-1;margin:0;min-width:0}.copia h3{border:0;margin:0;padding:0;font-size:18px;display:block}.copia h3+p{margin:4px 0 0;color:var(--s);overflow-wrap:anywhere}.punto>.copia{margin-top:16px;border-top:1px solid var(--l);padding-top:14px;align-items:center}h5{font-size:16px;margin:0}.llevar>.copia{padding:18px 0;border-bottom:1px solid var(--l)}
.codigo{font-family:ui-monospace,Consolas,monospace;font-size:14px}.grupo{margin:0 0 4px}small{display:block;font-size:14px;color:var(--s)}.fotos{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(min(var(--w),100%),1fr));margin-top:14px}figure{margin:0;scroll-margin-top:16px}figure img{width:100%;display:block;border:1px solid var(--l);border-radius:8px}figcaption{font-size:14px;color:var(--s);margin-top:4px}
summary{cursor:pointer;color:var(--a);min-height:28px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:15px;background:#fff;border:1px solid var(--l);border-radius:8px;padding:14px}pre{margin:0}button{font:inherit;padding:9px 16px;min-height:44px;border-radius:8px;border:1px solid var(--a);background:#fff;color:var(--a);cursor:pointer}:focus-visible{outline:3px solid var(--a);outline-offset:2px}
.oculto{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.capturas{margin:12px 0}
@media(max-width:640px){dl,.lineas li{grid-template-columns:1fr;gap:2px}dd{margin-bottom:8px}.vistas{grid-template-columns:1fr 90px}.barra{display:none}}
</style></head><body><main>
<p class="s">Revisión de <a href="${h(url)}">${h(url)}</a>, ${h(fecha)}</p><h1>${r.veredicto}</h1>
<p>${contar(r, puntos.length)}</p>
${pc || cel ? `<div class="vistas">${pc ? `<img src="${pc}" alt="Primera pantalla en computadora">` : ""}${cel ? `<img src="${cel}" alt="Primera pantalla en celular">` : ""}</div>` : ""}
${r.primero.length ? `<h2>Para copiar y arreglar</h2><div class="llevar">
${bloque("plan", "Plan completo", `Los ${r.primero.length} arreglos en orden, con textos y código. Pégalo en Claude Code, Cursor u otra IA.`, plan(r.primero, url))}
${bloque("tareas", "Lista de tareas", "Una casilla por arreglo, para Notion, GitHub o tu gestor.", tareas(r.primero, url))}
${bloque("resumen", "Resumen para compartir", "El resultado, las notas y lo más urgente, para un correo o un mensaje.", resumen(r, url, fecha, puntos.length))}</div>` : ""}
${propuestas.length ? `<h2>Textos listos para pegar</h2><p>Son propuestas: revisa que cada dato sea cierto antes de publicarlo.</p>${propuestas.map(texto).join("")}` : ""}
<h2>Lo que arreglaría primero</h2>${r.primero.length ? `<ol class="primero">${r.primero.slice(0, 5).map(p => `<li>${h(p.arreglo)} <a href="#${p.id}">Ver el punto: ${h(p.titulo.toLowerCase())}</a></li>`).join("")}</ol>` : "<p>No hay nada pendiente de arreglar.</p>"}
<h2>Calificación por grupo</h2><div class="tabla"><table><thead><tr><th>Grupo</th><th class="barra"></th><th>Score</th>${previo ? "<th>Antes</th>" : ""}<th>Estado</th></tr></thead><tbody>
${r.grupos.map((g, i) => `<tr><td><a href="#g-${g.id}">${g.nombre}</a></td><td class="barra ${g.texto}"><div class="b"><i style="width:${g.score ?? 0}%"></i></div></td><td class="n">${g.score ?? "–"}</td>${previo ? `<td class="n">${previo.grupos[i].score ?? "–"}</td>` : ""}<td class="e ${g.texto}">${g.texto}${g.pendientes ? ` (${g.pendientes} sin evaluar)` : ""}</td></tr>`).join("\n")}
</tbody></table></div>
<h2>Los ${puntos.length} puntos</h2>
${r.grupos.map(g => { const s = puntos.filter(p => p.grupo === g.id), m = s.filter(mal).sort((a, b) => r.primero.indexOf(a) - r.primero.indexOf(b)), o = s.filter(p => !mal(p)); return `<section id="g-${g.id}"><h3><span>${g.nombre}</span><span class="${g.texto}">${g.score ?? "Sin nota"}</span></h3>${m.length > 1 ? `<p class="grupo">${copiar("g-" + g.id + "-plan", "", `Copiar los ${m.length} arreglos de este grupo`)}</p><pre id="g-${g.id}-plan" hidden>${h(plan(m, url, g.nombre))}</pre>` : ""}${m.map(detalle).join("")}${o.length ? `<ul class="lineas">${o.map(linea).join("")}</ul>` : ""}</section>`; }).join("\n")}
${fotos.length ? `<h2>Capturas</h2>${[["computadora", "Computadora", 420], ["celular", "Celular", 190]].map(([t, n, w]) => { const f = fotos.filter(x => x.startsWith(t)); return f.length ? `<details class="capturas"><summary>${n}: ${f.length} capturas</summary><div class="fotos" style="--w:${w}px">${f.map(x => `<figure id="cap-${x.slice(0, -4)}"><img loading="lazy" src="${foto(x)}" alt="${n}, ${x.includes("menu") ? "menú abierto" : `pantalla ${+x.slice(-6, -4)}`}"><figcaption>${x.slice(0, -4)}</figcaption></figure>`).join("")}</div></details>` : ""; }).join("")}` : ""}
<h2>Cómo leer esta revisión</h2><p>Lo medido lo comprobó un programa en un navegador. Las opiniones las dio una IA o una persona con un criterio fijo y pueden variar un poco. La velocidad se midió en un teléfono simulado, no con visitas reales. Esta revisión encuentra problemas; solo tus visitas dicen si la página convierte.</p>
<p id="aviso" role="status" class="oculto"></p></main><script>
const aviso = document.getElementById("aviso");
async function copia(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch {} a.remove(); return ok;
}
function abrir() { const e = document.getElementById(decodeURIComponent(location.hash.slice(1))), d = e?.closest("details"); if (d && !d.open) { d.open = true; e.scrollIntoView(); } }
addEventListener("hashchange", abrir); abrir();
document.addEventListener("click", async e => {
  const b = e.target.closest(".copiar"); if (!b) return;
  const p = document.getElementById(b.dataset.de), antes = b.dataset.antes ??= b.textContent, ok = await copia(p.textContent); b.focus();
  if (!ok) { p.hidden = false; const d = p.closest("details"); if (d) d.open = true; getSelection().selectAllChildren(p); }
  b.textContent = ok ? "Copiado" : "Selecciona y copia"; aviso.textContent = b.textContent;
  clearTimeout(b.reloj); b.reloj = setTimeout(() => { b.textContent = antes; aviso.textContent = ""; }, 2500);
});
</script></body></html>`;
}
