import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { puntuar, instruccion } from "./puntuar.mjs";
const h = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const NOMBRE = { pasa: "Pasa", mejorable: "Mejorable", falla: "Falla", na: "No aplica", pendiente: "Pendiente" };

export function informe({ url, fecha, puntos, dir, antes }) {
  const r = puntuar(puntos), previo = antes && puntuar(antes.puntos);
  const foto = f => { const a = join(dir, "capturas", f); return existsSync(a) ? `data:image/jpeg;base64,${readFileSync(a).toString("base64")}` : ""; };
  const mal = p => p.estado === "falla" || p.estado === "mejorable";
  const detalle = p => `<article class="punto" id="${p.id}"><h4><span class="e ${p.estado}">${NOMBRE[p.estado]}</span> ${h(p.titulo)}</h4>
<dl><dt>Evidencia</dt><dd>${h(p.evidencia)}</dd><dt>Por qué importa</dt><dd>${h(p.porque)}</dd><dt>Cómo arreglarlo</dt><dd>${h(p.arreglo)}</dd></dl>
<details><summary>Instrucción para tu IA</summary><pre>${h(instruccion(p, url))}</pre><button type="button" class="copiar">Copiar instrucción</button></details>
<p class="tipo">${p.corregido ? "Corregido a mano" : p.tipo === "medido" ? "Medido por el programa" : "Opinión con criterio fijo"}</p></article>`;
  const linea = p => `<li><span class="e ${p.estado}">${NOMBRE[p.estado]}</span> <span><b>${h(p.titulo)}.</b> ${h(p.evidencia)}${p.corregido ? " <i>Corregido a mano.</i>" : p.tipo === "juicio" ? " <i>Opinión.</i>" : ""}</span></li>`;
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
summary{cursor:pointer;color:var(--a);margin-top:12px;min-height:28px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:15px;background:#fff;border:1px solid var(--l);border-radius:8px;padding:14px}button{font:inherit;padding:9px 16px;min-height:44px;border-radius:8px;border:1px solid var(--a);background:#fff;color:var(--a);cursor:pointer}:focus-visible{outline:3px solid var(--a);outline-offset:2px}
@media(max-width:640px){dl,.lineas li{grid-template-columns:1fr;gap:2px}dd{margin-bottom:8px}.vistas{grid-template-columns:1fr 90px}.barra{display:none}}
</style></head><body><main>
<p class="s">Revisión de <a href="${h(url)}">${h(url)}</a>, ${h(fecha)}</p><h1>${r.veredicto}</h1>
<p>De ${puntos.length} puntos, ${r.cuenta.pasa} pasan, ${r.cuenta.mejorable} se pueden mejorar, ${r.cuenta.falla} fallan y ${r.cuenta.na} no aplican.${r.pendientes ? ` Faltan ${r.pendientes} por evaluar.` : ""}</p>
${pc || cel ? `<div class="vistas">${pc ? `<img src="${pc}" alt="Primera pantalla en computadora">` : ""}${cel ? `<img src="${cel}" alt="Primera pantalla en celular">` : ""}</div>` : ""}
<h2>Lo que arreglaría primero</h2>${r.primero.length ? `<ol class="primero">${r.primero.slice(0, 5).map(p => `<li>${h(p.arreglo)} <a href="#${p.id}">Ver el punto: ${h(p.titulo.toLowerCase())}</a></li>`).join("")}</ol>` : "<p>No hay nada pendiente de arreglar.</p>"}
<h2>Calificación por grupo</h2><div class="tabla"><table><thead><tr><th>Grupo</th><th class="barra"></th><th>Score</th>${previo ? "<th>Antes</th>" : ""}<th>Estado</th></tr></thead><tbody>
${r.grupos.map((g, i) => `<tr><td><a href="#g-${g.id}">${g.nombre}</a></td><td class="barra ${g.texto}"><div class="b"><i style="width:${g.score ?? 0}%"></i></div></td><td class="n">${g.score ?? "–"}</td>${previo ? `<td class="n">${previo.grupos[i].score ?? "–"}</td>` : ""}<td class="e ${g.texto}">${g.texto}${g.pendientes ? ` (${g.pendientes} sin evaluar)` : ""}</td></tr>`).join("\n")}
</tbody></table></div>
<h2>Los ${puntos.length} puntos</h2>
${r.grupos.map(g => { const s = puntos.filter(p => p.grupo === g.id), m = s.filter(mal).sort((a, b) => r.primero.indexOf(a) - r.primero.indexOf(b)), o = s.filter(p => !mal(p)); return `<section id="g-${g.id}"><h3><span>${g.nombre}</span><span class="${g.texto}">${g.score ?? "Sin nota"}</span></h3>${m.map(detalle).join("")}${o.length ? `<ul class="lineas">${o.map(linea).join("")}</ul>` : ""}</section>`; }).join("\n")}
<h2>Cómo leer esta revisión</h2><p>Lo medido lo comprobó un programa en un navegador. Las opiniones las dio una IA o una persona con un criterio fijo y pueden variar un poco. La velocidad se midió en un teléfono simulado, no con visitas reales. Esta revisión encuentra problemas; solo tus visitas dicen si la página convierte.</p>
</main><script>document.addEventListener("click",async e=>{const b=e.target.closest(".copiar");if(!b)return;const p=b.previousElementSibling;try{await navigator.clipboard.writeText(p.textContent);b.textContent="Copiada"}catch{const s=getSelection();s.selectAllChildren(p);b.textContent="Selecciona y copia"}setTimeout(()=>b.textContent="Copiar instrucción",2500)})</script></body></html>`;
}
