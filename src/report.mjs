import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { section } from "./versus.mjs";
import { score, tally, readChanges, estimate, intro, change, blanks } from "./score.mjs";
const h = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const NAME = { pass: "Pass", improve: "Can improve", fail: "Fail", na: "Not applicable", pending: "Pending" };

// The report answers three questions in this order: how is the page, what do I do, and how do you know.
// It has a single button. Everything that is not needed to act is folded.
export function report({ url, date, points, dir, before, visitor, look, versus, summary, keep = [], film = [], map, changes: written, small, previews = [] }) {
  const r = score(points), previous = before && score(before.points), { changes } = readChanges(written, r.first, small), many = changes.length !== 1, main = changes.filter(c => !c.small).length;
  const image = f => { const a = join(dir, "screenshots", f); return existsSync(a) ? `data:image/jpeg;base64,${readFileSync(a).toString("base64")}` : ""; };
  const shots = existsSync(join(dir, "screenshots")) ? readdirSync(join(dir, "screenshots")).filter(f => /^(desktop|mobile|open|next)-(\d\d|menu)\.jpg$/.test(f)).sort() : [];
  // Screenshots named in a piece of evidence link to the image.
  const withShots = t => h(t).replace(/\b(?:desktop|mobile|open|next)-(?:\d\d|menu)\b/g, n => shots.includes(n + ".jpg") ? `<a href="#shot-${n}">${n}</a>` : n);
  const unsure = t => /^i (cannot|can't) tell\W*$/i.test(t), ended = t => h(/[.?!]$/.test(t) ? t : t + ".");
  const tone = g => g.label.split(" ")[0].toLowerCase(), cover = image("desktop-01.jpg");
  const number = Object.fromEntries(changes.flatMap((c, i) => c.points.map(p => [p.id, i + 1])));
  const source = p => p.corrected ? "Corrected by hand" : p.kind === "measured" ? "Measured" : "Opinion";
  const text = x => `<div class="text"><p class="where">${h(x.where[0].toUpperCase() + x.where.slice(1))}</p>${x.before ? `<p class="today"><span>Today</span><span>${h(x.before)}</span></p>` : ""}<p class="new"><span>New</span><b>${h(x.after)}</b></p></div>`;
  const file = f => `data:image/jpeg;base64,${readFileSync(f).toString("base64")}`, result = g => `<div class="google"><span>${h(new URL(url).host)}</span><b>${h(g.title || "(no title)")}</b><p>${h(g.description || "(no description)")}</p></div>`;
  const pair = (p, c) => !p ? "" : `<div class="pair">${[["Today", "poor", p.google ? result(p.google.today) : `<img loading="lazy" src="${file(p.today)}" alt="The page today, with the place marked: ${h(c.title)}">`], ["After", "good", p.google ? result(p.google.after) : p.after && `<img loading="lazy" src="${file(p.after)}" alt="The page with the change made: ${h(c.title)}">`]].map(([t, k, x]) => x ? `<figure><figcaption class="${k}">${t}</figcaption>${x}</figure>` : "").join("")}</div>`;
  // With a before and after, the texts are folded: the image already shows the main one.
  const texts = (c, p) => !c.texts.length ? "" : p || c.texts.length > 2 ? `<details class="fold"><summary>${c.texts.length === 1 ? "See the new text" : `See the ${c.texts.length} new texts`}</summary>${c.texts.map(text).join("")}</details>` : c.texts.map(text).join("");
  // Slowness is shown with what people see at each moment. Without a picture, the screen was still blank.
  const frames = film.map(f => ({ ...f, path: f.file && join(dir, f.file) })), slow = changes.findIndex(c => c.points.some(p => p.id === "speed-lcp") && !c.small), seconds = ms => `${ms / 1000} s`;
  const strip = i => i !== slow || !frames.length ? "" : `<div class="film" role="group" aria-label="What a phone on a slow connection shows while the page loads">${frames.map(f => `<figure>${f.path && existsSync(f.path) ? `<img loading="lazy" src="${file(f.path)}" alt="The page after ${seconds(f.ms)}">` : `<div class="blank">Blank</div>`}<figcaption>${seconds(f.ms)}</figcaption></figure>`).join("")}</div>`;
  // The page in one row of slices, with a number where each change goes.
  const columns = map ? Math.min(9, Math.max(3, Math.ceil(Math.sqrt(map.height / 160)))) : 0, slice = map ? map.height / columns : 0;
  const pins = k => { let last = -99; return map.pins.filter(p => Math.floor(p.y / slice) === k).sort((a, b) => a.y - b.y).map(p => { const at = Math.min(92, Math.max(last + 9, 100 * (p.y - k * slice) / slice)); last = at; return `<a href="#change-${p.n}" style="top:${at.toFixed(1)}%" aria-label="Change ${p.n}: ${h(changes[p.n - 1].title)}">${p.n}</a>`; }).join(""); };
  const unseen = map ? changes.map((c, i) => c.small || map.pins.some(p => p.n === i + 1) ? 0 : i + 1).filter(Boolean) : [], all = l => l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l.at(-1)}` : l[0];
  const where = !map ? "" : `<div class="map" style="--n:${columns};--m:${Math.ceil(columns / 2)}">${Array.from({ length: columns }, (_, k) => `<div style="aspect-ratio:390/${slice.toFixed(1)};background-position:0 ${(100 * k / Math.max(1, columns - 1)).toFixed(2)}%">${pins(k)}</div>`).join("")}</div><p class="soft">Your page on a phone, from top to bottom, with the place of each change.${unseen.length ? ` ${unseen.length > 1 ? "Changes" : "Change"} ${all(unseen)} ${unseen.length > 1 ? "have" : "has"} no single place to point at.` : ""}</p>`;
  const card = (c, i) => `<li class="change" id="change-${i + 1}"><input type="checkbox" checked id="use-${i + 1}" aria-label="Include change ${i + 1}: ${h(c.title)}"><div><h3><label for="use-${i + 1}">${i + 1}. ${h(c.title)}</label></h3>${estimate(c).length ? `<p class="estimate">${estimate(c).map((t, k) => k ? t : `<b class="${{ high: "poor", medium: "fair", low: "no" }[c.impact] || "no"}">${t}</b>`).join(" · ")}</p>` : ""}
${c.why ? `<p class="why">${withShots(c.why)}</p>` : ""}${c.small ? `<details class="fold"><summary>${c.small.length === 1 ? "See it" : `See the ${c.small.length} fixes`}</summary><ul class="found">${c.small.map(x => `<li>${withShots(x.how)}</li>`).join("")}</ul></details>` : `<p>${withShots(c.how)}</p>`}${blanks(c).length ? `<p><b>You fill in:</b> ${h(blanks(c).join("; "))}.</p>` : ""}${pair(previews[i], c)}${strip(i)}${texts(c, previews[i])}
${c.points.length ? `<details class="fold"><summary>See the evidence</summary><ul class="found">${c.points.map(p => `<li>${withShots(p.evidence)}</li>`).join("")}</ul></details>` : ""}<pre hidden>${h(change(c))}</pre></div></li>`;
  const row = p => `<li id="${p.id}"><span class="s ${p.status}">${NAME[p.status]}</span> <span><b>${h(p.title)}.</b> ${withShots(p.evidence)}<small>${source(p)}${number[p.id] ? `. <a href="#change-${number[p.id]}">Solved by change ${number[p.id]}</a>` : ""}</small></span></li>`;
  // Every fold looks like a button and says what the next click does.
  const more = `<span class="more"><span class="see">See details</span><span class="hide">Hide details</span></span>`;
  const state = g => { const n = s => points.filter(p => p.group === g.id && p.status === s).length, l = [n("fail") && `${n("fail")} to fix`, n("improve") && `${n("improve")} to improve`, g.pending && `${g.pending} not evaluated`].filter(Boolean); return l.length ? l.join(", ") : g.score == null ? "Does not apply" : "Nothing to change"; };
  const group = (g, i) => `<details class="group" id="g-${g.id}"><summary><span>${g.name}<small>${state(g)}</small></span><span class="b ${tone(g)}"><i style="width:${g.score ?? 0}%"></i></span><span class="n ${tone(g)}">${g.score ?? "–"}</span>${previous ? `<span class="was">before ${previous.groups[i].score ?? "–"}</span>` : ""}${more}</summary><ul class="rows">${points.filter(p => p.group === g.id).sort((a, b) => (number[a.id] || 99) - (number[b.id] || 99)).map(row).join("")}</ul></details>`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Review of ${h(new URL(url).host)}</title>
<style>
:root{--t:#14181f;--s:#596273;--l:#dfe3ea;--f:#f4f6f9;--a:#1f4fd8;--good:#0b6b43;--fair:#8a5300;--poor:#b3261e}
*{box-sizing:border-box}body{margin:0;font:17px/1.55 system-ui,"Segoe UI",sans-serif;color:var(--t);background:#fff}main{max-width:820px;margin:auto;padding:40px 20px 80px}
h1{font-size:clamp(30px,5vw,42px);line-height:1.1;letter-spacing:-.02em;margin:0 0 12px;text-wrap:balance}h2{font-size:26px;line-height:1.2;letter-spacing:-.01em;margin:56px 0 8px}h3{font-size:20px;line-height:1.3;margin:0 0 6px}h3 label{cursor:pointer}
p{margin:0 0 10px;overflow-wrap:anywhere}a{color:var(--a)}small,.soft,.why,.was{color:var(--s)}small{font-size:14px}.soft{font-size:15px}
.top{display:grid;grid-template-columns:1fr 250px;gap:32px;align-items:start}.top img{width:100%;border:1px solid var(--l);border-radius:8px;display:block}.lead{font-size:20px;line-height:1.45}
.good{color:var(--good)}.fair{color:var(--fair)}.poor{color:var(--poor)}.no{color:var(--s)}
.versus p>span{display:block;margin-bottom:6px}.screens{display:grid;grid-template-columns:repeat(var(--n),minmax(0,200px));gap:16px;margin:16px 0}.versus figcaption{overflow-wrap:anywhere}
.versus table{width:100%;border-collapse:collapse;font-size:15px;margin:12px 0;table-layout:fixed}.versus th,.versus td{text-align:left;vertical-align:top;padding:9px 10px 9px 0;overflow-wrap:anywhere}.versus tbody tr{border-top:1px solid var(--l)}.versus th[colspan]{font-size:17px;padding-top:18px}.versus tbody th[scope=row]{font-weight:600}.versus td b{color:var(--good);white-space:nowrap}
@media(max-width:640px){.versus thead{display:none}.versus tr,.versus th,.versus td{display:block;padding:0}.versus tbody tr{padding:10px 0}.versus td::before{content:attr(data-page) ": ";color:var(--s)}}
.look{border-top:1px solid var(--l);margin-top:28px;padding-top:20px}.visitor{border-top:1px solid var(--l);margin-top:28px;padding-top:20px}.visitor ol{padding-left:22px}.visitor li{margin:0 0 10px}.visitor li b{display:block;font-weight:600}
.changes{list-style:none;margin:20px 0 0;padding:0}.change{display:grid;grid-template-columns:24px minmax(0,1fr);gap:0 16px;padding:26px 0;border-top:1px solid var(--l);scroll-margin-top:12px}.change>input{width:22px;height:22px;margin:2px 0 0;accent-color:var(--a)}.change:has(>input:not(:checked)) div{opacity:.5}
.text{background:var(--f);border-radius:8px;padding:14px 16px;margin:12px 0}.text p{margin:0}.where{font-weight:600;margin-bottom:6px!important}.today,.new{display:grid;grid-template-columns:52px minmax(0,1fr)}.text span{color:var(--s)}.today{color:var(--s)}.new b{font-weight:600;user-select:all}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:14px 0}.pair figcaption{font-weight:600;margin:0 0 6px}.pair .poor{color:var(--poor)}.pair .good{color:var(--good)}.google{background:var(--f);border-radius:8px;padding:14px 16px;font-size:15px;overflow-wrap:anywhere}.google span{color:var(--s);font-size:14px}.google b{display:block;font-size:18px;line-height:1.3;font-weight:500;color:#1a0dab;margin:2px 0 4px}.google p{margin:0;color:var(--s)}
.found{padding-left:20px;margin:8px 0 0}.found li{margin:0 0 6px;overflow-wrap:anywhere}
.estimate{font-size:15px;color:var(--s);margin:0 0 8px}.keep{border-top:1px solid var(--l);margin-top:28px;padding-top:20px}.keep h2{font-size:17px;letter-spacing:0;margin:0 0 6px}.keep ul{margin:0;padding-left:20px}.keep li{margin:0 0 4px}
.map{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:8px;margin:20px 0 10px}.map div{position:relative;background-size:100% auto;border:1px solid var(--l);border-radius:6px}.map a{position:absolute;right:4px;transform:translateY(-50%);width:28px;height:28px;border-radius:50%;background:var(--poor);color:#fff;border:2px solid #fff;font-size:14px;font-weight:700;line-height:24px;text-align:center;text-decoration:none}
.film{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin:14px 0}.film figcaption{text-align:center}.blank{aspect-ratio:390/844;border:1px solid var(--l);border-radius:8px;display:grid;place-items:center;color:var(--s);font-size:14px}
.bar{position:sticky;bottom:0;background:#fff;border-top:1px solid var(--l);padding:14px 0;display:flex;gap:10px 20px;align-items:center;flex-wrap:wrap}.bar p{margin:0;flex:1 1 280px;font-size:15px;color:var(--s)}
button{font:inherit;font-weight:600;padding:12px 22px;min-height:48px;border-radius:8px;border:0;background:var(--a);color:#fff;cursor:pointer}button:disabled{background:var(--l);color:var(--s);cursor:default}:focus-visible{outline:3px solid var(--a);outline-offset:2px}
summary{cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}
.more,.fold>summary{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:6px 14px;border:1px solid #8b94a5;border-radius:8px;background:#fff;color:var(--a);font-size:15px;font-weight:600;white-space:nowrap}.fold>summary{margin:4px 0}.more::after,.fold>summary::after{content:"";width:7px;height:7px;border:solid currentColor;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}details[open]>summary .more::after,.fold[open]>summary::after{transform:translateY(2px) rotate(225deg)}
summary:hover .more,.fold>summary:hover{background:var(--a);border-color:var(--a);color:#fff}.hide,details[open]>summary .see{display:none}details[open]>summary .hide{display:inline}.more{justify-content:space-between;width:140px}
.group{border-top:1px solid var(--l)}.group summary,.shots summary{display:flex;gap:16px;align-items:center;padding:11px 0;color:var(--t)}.group summary>span:first-child,.shots summary>span:first-child{flex:1;font-weight:600}summary small{display:block;font-weight:400}.b{width:150px;height:8px;background:var(--f);border-radius:4px}.b i{display:block;height:100%;border-radius:4px;background:currentColor}.n{width:34px;text-align:right;font-weight:600;font-variant-numeric:tabular-nums}.was{font-size:14px;width:76px}
.rows{list-style:none;margin:0;padding:0 0 16px}.rows li{display:grid;grid-template-columns:120px minmax(0,1fr);gap:12px;padding:10px 0;overflow-wrap:anywhere;font-size:16px}.rows small{display:block}.s{font-weight:600}.s.pass{color:var(--good)}.s.improve{color:var(--fair)}.s.fail{color:var(--poor)}.s.na,.s.pending{color:var(--s)}
.shots{border-block:1px solid var(--l)}.grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(min(var(--w),100%),1fr));margin-top:14px}figure{margin:0;scroll-margin-top:16px}figure img{width:100%;display:block;border:1px solid var(--l);border-radius:8px}figcaption{font-size:14px;color:var(--s);margin-top:4px}
#by-hand{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:15px;border:1px solid var(--l);border-radius:8px;padding:14px;max-height:300px;overflow:auto}
${map ? `.map div{background-image:url(${file(map.file)})}` : ""}
@media(max-width:640px){.map{grid-template-columns:repeat(var(--m),minmax(0,1fr))}.film{grid-template-columns:repeat(3,minmax(0,1fr))}.pair{grid-template-columns:1fr}.top{grid-template-columns:1fr}.top img{display:none}.b,.was{display:none}.group summary,.shots summary{gap:12px}.rows li{grid-template-columns:1fr;gap:0}.change{gap:0 12px}.bar p{display:none}.bar button{width:100%}}
</style></head><body><main>
<div class="top"><div><p class="soft">Review of <a href="${h(url)}">${h(url)}</a><br>${h(date)}</p><h1>${r.verdict}</h1>
${summary ? `<p class="lead">${h(summary)}</p>` : ""}<p class="soft">${tally(r, points.length)}${visitor ? "" : " General review: no visitor or goal was given."}</p></div>${cover ? `<img src="${cover}" alt="First screen of the page">` : ""}</div>
${look ? `<p class="look" id="look"><b>First look:</b> ${unsure(look.what) && unsure(look.who) ? "it is not clear what this is or who it is for." : `${ended(look.what)} For: ${ended(look.who)}`} Would press ${/^nothing\W*$/i.test(look.press) ? "nothing" : `“${h(look.press.replace(/^["“]+|["”.]+$/g, ""))}”`}. Would ask: ${ended(look.doubt)} <small>${look.blind ? "From an AI that saw only the first phone screen." : "From the first phone screen, before reading the rest."}</small></p>` : ""}
${visitor ? `<section class="visitor" id="visitor"><p><b class="${{ acts: "good", explores: "fair", leaves: "poor" }[visitor.result]}">${visitor.title}.</b> ${h(visitor.who)}</p>
<details class="fold"><summary>See what they would do, and why</summary>${visitor.goal ? `<p><b>What they want:</b> ${h(visitor.goal)}</p>` : ""}<ol>${visitor.steps.map(s => `<li>${withShots(s.sees)} <b>${h(s.does)}</b></li>`).join("")}</ol>${visitor.why ? `<p><b>Why:</b> ${withShots(visitor.why)}</p>` : ""}<p class="soft">A prediction made by reading the page as this person, not a test with real people.</p></details></section>` : ""}
${keep.length ? `<section class="keep"><h2>What already works: keep it</h2><ul>${keep.map(k => `<li>${withShots(k)}</li>`).join("")}</ul></section>` : ""}
${changes.length ? `<section><h2>${main > 1 ? `${main} changes, in order` : main ? "One change" : changes[0].title}</h2><p>${main > 1 ? "Start with the first one: it matters most." : many ? "It is what matters most." : "It is the only thing left to fix."} Untick what you do not want and copy the rest for your AI.${previews.some(p => p?.after || p?.google) || changes.some(c => c.impact) ? ` ${[previews.some(p => p?.after || p?.google) && "“After”", changes.some(c => c.impact) && "impact and time"].filter(Boolean).join(", ").replace(/^i/, "I")} are estimates.` : ""}</p>${where}
<ol class="changes">${changes.map(card).join("")}</ol>
<div class="bar"><button type="button" id="copy">Copy everything</button><p id="notice" role="status">Paste it into Claude Code, Codex, Cursor or another AI that can edit your page.</p></div><pre id="intro" hidden>${h(intro(url, visitor, keep))}</pre><pre id="by-hand" tabindex="0" hidden></pre></section>` : "<h2>Nothing to change</h2><p>Every point that applies passes.</p>"}
${versus ? section(versus, dir, h) : ""}
<h2>Score by group</h2><p>Press “See details” to open a group: its points, and the evidence for each one.</p>
${r.groups.map(group).join("\n")}
${shots.length ? `<details class="shots"><summary><span>Screenshots<small>${shots.length} images</small></span>${more}</summary>${[["mobile", "Mobile", 170], ["desktop", "Desktop", 360], ["open", "Desktop with collapsed sections open", 360], ["next", "Where the main button leads", 170]].map(([t, n, w]) => { const f = shots.filter(x => x.startsWith(t)); return f.length ? `<div class="grid" style="--w:${w}px">${f.map(x => `<figure id="shot-${x.slice(0, -4)}"><img loading="lazy" src="${image(x)}" alt="${n}, ${x.includes("menu") ? "menu open" : `screen ${+x.slice(-6, -4)}`}"><figcaption>${x.slice(0, -4)}</figcaption></figure>`).join("")}</div>` : ""; }).join("")}</details>` : ""}
<p class="soft" style="margin-top:28px">“Measured” points were checked by a program in a browser. “Opinion” points were judged by an AI or a person with fixed criteria, and may vary a little. Speed was measured on a simulated phone. Only your visitors can tell you whether the page converts.</p>
</main><script>
const $ = s => document.querySelector(s), button = $("#copy"), total = document.querySelectorAll('.change').length, chosen = () => [...document.querySelectorAll(".change")].filter(c => c.querySelector("input").checked);
const label = () => { const n = chosen().length; button.disabled = !n; button.textContent = !n ? "Tick a change to copy it" : n === total ? "Copy everything" : n === 1 ? "Copy 1 change" : \`Copy \${n} changes\`; };
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {}
  const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch {} a.remove(); return ok;
}
function reveal() { const e = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (!e) return; for (let d = e.closest("details"); d; d = d.parentElement.closest("details")) d.open = true; e.scrollIntoView(); }
addEventListener("hashchange", reveal); if (location.hash) reveal();
if (button) {
  for (const i of document.querySelectorAll(".change>input")) { i.addEventListener("change", label); } label();
  button.addEventListener("click", async () => {
    const list = chosen(), t = $("#intro").textContent + "\\n\\n" + list.map((c, i) => \`\${i + 1}. \${c.querySelector("pre").textContent}\`).join("\\n\\n"), ok = await copyText(t); button.focus();
    if (!ok) { const p = $("#by-hand"); p.textContent = t; p.hidden = false; getSelection().selectAllChildren(p); }
    button.textContent = ok ? "Copied" : "Select and copy the text below"; $("#notice").textContent = ok ? "Now paste it into your AI. When it finishes, run the review again to compare." : "Your browser did not allow copying.";
    clearTimeout(button.timer); button.timer = setTimeout(label, 2500);
  });
}
</script></body></html>`;
}
