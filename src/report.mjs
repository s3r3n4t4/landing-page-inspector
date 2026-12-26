import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { score, tally, instruction, plan, tasks, summary, lowerFirst } from "./score.mjs";
const h = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const NAME = { pass: "Pass", improve: "Can improve", fail: "Fail", na: "Not applicable", pending: "Pending" };

export function report({ url, date, points, dir, before, visitor }) {
  const r = score(points), previous = before && score(before.points);
  const open = p => p.status === "fail" || p.status === "improve", tone = g => g.label.split(" ")[0].toLowerCase();
  const image = f => { const a = join(dir, "screenshots", f); return existsSync(a) ? `data:image/jpeg;base64,${readFileSync(a).toString("base64")}` : ""; };
  const shots = existsSync(join(dir, "screenshots")) ? readdirSync(join(dir, "screenshots")).filter(f => /^(desktop|mobile|open)-(\d\d|menu)\.jpg$/.test(f)).sort() : [];
  // Screenshots named in a piece of evidence link to the image.
  const withShots = t => h(t).replace(/\b(?:desktop|mobile|open)-(?:\d\d|menu)\b/g, n => shots.includes(n + ".jpg") ? `<a href="#shot-${n}">${n}</a>` : n);
  const copy = (id, what, text = "Copy") => `<button type="button" class="copy" data-from="${id}" aria-label="${h(text === "Copy" ? `Copy ${what}` : text)}">${h(text)}</button>`;
  const block = (id, title, note, text) => `<div class="copyable"><div><h3>${title}</h3><p>${note}</p></div>${copy(id, "the " + lowerFirst(title))}<details><summary>View the text</summary><pre id="${id}">${h(text)}</pre></details></div>`;
  const proposals = r.first.filter(p => p.texts.length).concat(points.filter(p => p.texts.length && !open(p)));
  const source = p => p.corrected ? "Corrected by hand" : p.kind === "measured" ? "Measured by the program" : "Opinion with fixed criteria";
  const detail = p => `<article class="point" id="${p.id}"><h4><span class="s ${p.status}">${NAME[p.status]}</span> ${h(p.title)}</h4>
<dl><dt>Evidence</dt><dd>${withShots(p.evidence)}</dd><dt>Why it matters</dt><dd>${h(p.why)}</dd><dt>How to fix it</dt><dd>${h(p.fix)}${p.texts.length ? ` <a href="#t-${p.id}">See the proposed text</a>` : ""}</dd></dl>
${p.code ? `<div class="copyable"><h5>Sample code</h5>${copy("c-" + p.id, "the code")}<pre class="code" id="c-${p.id}">${h(p.code)}</pre></div>` : ""}
<div class="copyable"><h5>Instruction for your AI</h5>${copy("i-" + p.id, "the instruction")}<details><summary>View the text</summary><pre id="i-${p.id}">${h(instruction(p, url, visitor))}</pre></details></div>
<p class="source">${source(p)}</p></article>`;
  const row = p => `<li><span class="s ${p.status}">${NAME[p.status]}</span> <span><b>${h(p.title)}.</b> ${withShots(p.evidence)}<small>${h(p.why)} ${source(p)}.</small></span></li>`;
  const proposal = p => p.texts.map((t, i) => `<article class="point copyable"${i ? "" : ` id="t-${p.id}"`}><h3>${h(t.where ? t.where[0].toUpperCase() + t.where.slice(1) : p.title)}</h3>${copy(`p-${p.id}-${i}`, `the text for ${t.where || lowerFirst(p.title)}`)}${t.before ? `<p class="today">Today it says: ${h(t.before)}</p>` : ""}<pre id="p-${p.id}-${i}">${h(t.after)}</pre><p class="source">${open(p) ? `Solves: <a href="#${p.id}">${h(lowerFirst(p.title))}</a>` : `Optional: ${h(lowerFirst(p.title))}, which already passes`}</p></article>`).join("");
  const origin = given => given ? "(given for this review)" : "(proposed by the AI)";
  const [pc, phone] = [image("desktop-01.jpg"), image("mobile-01.jpg")];
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Review of ${h(new URL(url).host)}</title>
<style>
:root{--t:#14181f;--s:#596273;--l:#dfe3ea;--f:#f4f6f9;--a:#1f4fd8;--good:#0b6b43;--fair:#8a5300;--poor:#b3261e}
*{box-sizing:border-box}body{margin:0;font:16px/1.55 system-ui,"Segoe UI",sans-serif;color:var(--t);background:#fff}main{max-width:1040px;margin:auto;padding:40px 20px 80px}
h1{font-size:clamp(30px,5vw,46px);line-height:1.1;letter-spacing:-.02em;margin:0 0 8px;text-wrap:balance}h2{font-size:26px;letter-spacing:-.01em;margin:56px 0 16px}h3{font-size:20px;margin:40px 0 12px;display:flex;justify-content:space-between;gap:16px;border-top:1px solid var(--l);padding-top:20px}h4{font-size:17px;margin:0 0 10px}
p{max-width:68ch}a{color:var(--a)}.soft,.source{color:var(--s)}.source{font-size:14px;margin:10px 0 0}.views{display:grid;grid-template-columns:1fr 150px;gap:16px;align-items:start;margin-top:28px}.views img{width:100%;border:1px solid var(--l);border-radius:8px;display:block}
.table{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:11px 12px 11px 0;border-bottom:1px solid var(--l);vertical-align:middle}td.n{font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}.b{height:8px;background:var(--f);border-radius:4px;min-width:90px}.b i{display:block;height:100%;border-radius:4px;background:currentColor}
.good,.s.pass{color:var(--good)}.fair,.s.improve{color:var(--fair)}.poor,.s.fail{color:var(--poor)}.no,.s.na,.s.pending{color:var(--s)}.s{font-weight:650;white-space:nowrap}
.result{font-size:20px;font-weight:650;margin:0 0 14px}.path{margin:0;padding-left:20px}.path li{margin:0 0 8px}.path b{display:block}
.first{padding-left:22px}.first li{margin:10px 0}.point{background:var(--f);border-radius:10px;padding:18px 20px;margin:12px 0}dl{margin:0;display:grid;grid-template-columns:140px 1fr;gap:6px 16px}dt{color:var(--s)}dd{margin:0;overflow-wrap:anywhere}
.rows{list-style:none;padding:0}.rows li{display:grid;grid-template-columns:120px 1fr;gap:12px;padding:9px 0;border-bottom:1px solid var(--l);overflow-wrap:anywhere}
.copyable{display:grid;grid-template-columns:1fr auto;gap:8px 16px;align-items:start}.today{color:var(--s);overflow-wrap:anywhere;max-width:none}.copyable>.today,.copyable>details,.copyable>pre,.copyable>.source{grid-column:1/-1;margin:0;min-width:0}.copyable h3{border:0;margin:0;padding:0;font-size:18px;display:block}.copyable h3+p{margin:4px 0 0;color:var(--s);overflow-wrap:anywhere}.point>.copyable{margin-top:16px;border-top:1px solid var(--l);padding-top:14px;align-items:center}h5{font-size:16px;margin:0}.take>.copyable{padding:18px 0;border-bottom:1px solid var(--l)}
.code{font-family:ui-monospace,Consolas,monospace;font-size:14px}.all{margin:0 0 4px}small{display:block;font-size:14px;color:var(--s)}.grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(min(var(--w),100%),1fr));margin-top:14px}figure{margin:0;scroll-margin-top:16px}figure img{width:100%;display:block;border:1px solid var(--l);border-radius:8px}figcaption{font-size:14px;color:var(--s);margin-top:4px}
summary{cursor:pointer;color:var(--a);min-height:28px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:15px;background:#fff;border:1px solid var(--l);border-radius:8px;padding:14px}pre{margin:0}button{font:inherit;padding:9px 16px;min-height:44px;border-radius:8px;border:1px solid var(--a);background:#fff;color:var(--a);cursor:pointer}:focus-visible{outline:3px solid var(--a);outline-offset:2px}
.hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.shots{margin:12px 0}
@media(max-width:640px){dl,.rows li{grid-template-columns:1fr;gap:2px}dd{margin-bottom:8px}.views{grid-template-columns:1fr 90px}.bar{display:none}}
</style></head><body><main>
<p class="soft">Review of <a href="${h(url)}">${h(url)}</a>, ${h(date)}</p><h1>${r.verdict}</h1>
<p>${tally(r, points.length)}</p>
${pc || phone ? `<div class="views">${pc ? `<img src="${pc}" alt="First screen on desktop">` : ""}${phone ? `<img src="${phone}" alt="First screen on mobile">` : ""}</div>` : ""}
${visitor ? `<h2 id="visitor">What this visitor would do</h2><div class="point"><p class="result ${{ acts: "good", explores: "fair", leaves: "poor" }[visitor.result]}">${visitor.title}</p>
<dl><dt>Visitor</dt><dd>${h(visitor.who)} <span class="soft">${origin(visitor.whoGiven)}</span></dd>${visitor.goal ? `<dt>What they want</dt><dd>${h(visitor.goal)} <span class="soft">${origin(visitor.goalGiven)}</span></dd>` : ""}<dt>Step by step</dt><dd><ol class="path">${visitor.steps.map(s => `<li>${withShots(s.sees)} <b>${h(s.does)}</b></li>`).join("")}</ol></dd>${visitor.why ? `<dt>Why</dt><dd>${withShots(visitor.why)}</dd>` : ""}${visitor.change ? `<dt>What would help most</dt><dd>${h(visitor.change)}</dd>` : ""}</dl>
<p class="source">A prediction made by reading the page as this person, not a test with real people. It does not change the scores.</p></div>` : ""}
<h2>What to fix first</h2>${r.first.length ? `<ol class="first">${r.first.slice(0, 5).map(p => `<li>${h(p.fix)} <a href="#${p.id}">See the point: ${h(lowerFirst(p.title))}</a></li>`).join("")}</ol>` : "<p>There is nothing left to fix.</p>"}
${r.first.length ? `<h2>Copy and fix</h2><div class="take">
${block("plan", "Full plan", `${r.first.length === 1 ? "The only fix" : `All ${r.first.length} fixes in order`}, with texts and code. Paste it into Claude Code, Cursor or another AI.`, plan(r.first, url, "", visitor))}
${block("tasks", "Task list", "One checkbox per fix, for Notion, GitHub or your task manager.", tasks(r.first, url))}
${block("summary", "Summary to share", "The result, the scores and the most urgent fixes, for an email or a message.", summary(r, url, date, points.length, visitor))}</div>` : ""}
${proposals.length ? `<h2>Texts ready to paste</h2><p>These are proposals: check that every fact is true before you publish it.</p>${proposals.map(proposal).join("")}` : ""}
<h2>Score by group</h2><div class="table"><table><thead><tr><th>Group</th><th class="bar"></th><th>Score</th>${previous ? "<th>Before</th>" : ""}<th>Status</th></tr></thead><tbody>
${r.groups.map((g, i) => `<tr><td><a href="#g-${g.id}">${g.name}</a></td><td class="bar ${tone(g)}"><div class="b"><i style="width:${g.score ?? 0}%"></i></div></td><td class="n">${g.score ?? "–"}</td>${previous ? `<td class="n">${previous.groups[i].score ?? "–"}</td>` : ""}<td class="s ${tone(g)}">${g.label}${g.pending ? ` (${g.pending} not evaluated)` : ""}</td></tr>`).join("\n")}
</tbody></table></div>
<h2>All ${points.length} points</h2>
<p>Each title says how the page should be; the color says whether it is.</p>
${r.groups.map(g => { const s = points.filter(p => p.group === g.id), m = s.filter(open).sort((a, b) => r.first.indexOf(a) - r.first.indexOf(b)), o = s.filter(p => !open(p)); return `<section id="g-${g.id}"><h3><span>${g.name}</span><span class="${tone(g)}">${g.score ?? "No score"}</span></h3>${m.length > 1 ? `<p class="all">${copy("g-" + g.id + "-plan", "", `Copy the ${m.length} fixes in this group`)}</p><pre id="g-${g.id}-plan" hidden>${h(plan(m, url, g.name, visitor))}</pre>` : ""}${m.map(detail).join("")}${o.length ? `<ul class="rows">${o.map(row).join("")}</ul>` : ""}</section>`; }).join("\n")}
${shots.length ? `<h2>Screenshots</h2>${[["desktop", "Desktop", 420], ["open", "Desktop with collapsed sections open", 420], ["mobile", "Mobile", 190]].map(([t, n, w]) => { const f = shots.filter(x => x.startsWith(t)); return f.length ? `<details class="shots"><summary>${n}: ${f.length} ${f.length === 1 ? "screenshot" : "screenshots"}</summary><div class="grid" style="--w:${w}px">${f.map(x => `<figure id="shot-${x.slice(0, -4)}"><img loading="lazy" src="${image(x)}" alt="${n}, ${x.includes("menu") ? "menu open" : `screen ${+x.slice(-6, -4)}`}"><figcaption>${x.slice(0, -4)}</figcaption></figure>`).join("")}</div></details>` : ""; }).join("")}` : ""}
<h2>How to read this review</h2><p>A program checked the measured points in a browser. An AI or a person gave the opinions, using fixed criteria, and they may vary a little. Speed was measured on a simulated phone, not with real visits. This review finds problems; only your visitors can tell you whether the page converts.</p>
<p id="notice" role="status" class="hidden"></p></main><script>
const notice = document.getElementById("notice");
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch {} a.remove(); return ok;
}
function reveal() { const e = document.getElementById(decodeURIComponent(location.hash.slice(1))), d = e?.closest("details"); if (d && !d.open) { d.open = true; e.scrollIntoView(); } }
addEventListener("hashchange", reveal); reveal();
document.addEventListener("click", async e => {
  const b = e.target.closest(".copy"); if (!b) return;
  const p = document.getElementById(b.dataset.from), label = b.dataset.label ??= b.textContent, ok = await copyText(p.textContent); b.focus();
  if (!ok) { p.hidden = false; const d = p.closest("details"); if (d) d.open = true; getSelection().selectAllChildren(p); }
  b.textContent = ok ? "Copied" : "Select and copy"; notice.textContent = b.textContent;
  clearTimeout(b.timer); b.timer = setTimeout(() => { b.textContent = label; notice.textContent = ""; }, 2500);
});
</script></body></html>`;
}
