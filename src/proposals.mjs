// The first thing the person sees: the page of today and every proposal, at the same time, going down together.
import { FRAME, place } from "./frame.mjs";
const h = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// "versions" are [{ name, file, text, frames: { computer: [], phone: [] } }], from the page of today to the boldest one.
export function proposals(versions, { url }) {
  const name = place(url);
  const film = (v, screen, i) => `<span class="film ${screen}">${v.frames[screen].map((f, k) => `<img src="${h(f)}" alt=""${k ? "" : ' class="on"'}${screen === "phone" || k ? ' loading="lazy"' : i ? "" : ' fetchpriority="high"'}>`).join("")}</span>`;
  const card = (v, i) => `<li><a href="${h(v.file)}" aria-label="Open ${h(v.name)}">${film(v, "computer", i)}${film(v, "phone", i)}</a><div><h2><a href="${h(v.file)}" tabindex="-1">${h(v.name)}</a></h2>${v.title ? `<p class="title">${h(v.title)}</p>` : ""}<p>${h(v.text)}</p><a class="open" href="${h(v.file)}" aria-hidden="true" tabindex="-1">Open it</a></div></li>`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${h(name)}</title>
<style>
${FRAME}
:root{--h:calc((100dvh - 124px)/2)}body{min-height:100dvh;display:grid;grid-template-rows:auto 1fr}
.together{display:flex;align-items:center;gap:12px 24px}
ul{list-style:none;margin:0;padding:10px 28px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 32px;align-content:start;justify-content:center;max-width:1900px;width:100%;justify-self:center}
li{display:grid;grid-template-columns:auto minmax(150px,1fr);gap:20px;align-items:end;min-width:0}li>a{display:block;border-radius:10px;overflow:hidden;box-shadow:0 0 0 1px var(--l);background:#fff;transition:box-shadow .2s}li:hover>a,li>a:focus-visible{box-shadow:0 0 0 3px var(--a)}
.film{display:block;position:relative;width:min(calc(var(--h)*1.6),calc((100vw - 88px)/2 - 190px));aspect-ratio:1.6;overflow:hidden}.film img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top;opacity:0;transition:opacity .1s}.film img.on{opacity:1}.film.phone{display:none;aspect-ratio:390/844}
h2{font-size:24px;line-height:1.15;letter-spacing:-.015em;margin:0 0 6px}h2 a{color:inherit;text-decoration:none}li p{margin:0 0 6px;color:var(--s);font-size:15px;display:-webkit-box;-webkit-line-clamp:7;-webkit-box-orient:vertical;overflow:hidden}li p.title{color:var(--t);font-weight:600}.open{color:var(--a);font-weight:600;display:inline-block;padding:6px 0}
.together{flex:1 1 0;min-width:0;max-width:680px;margin:0 auto}.together label{white-space:nowrap}.together input{flex:1;min-width:0;height:44px;accent-color:var(--a);cursor:pointer}.together button{min-width:84px}
body.phone ul{grid-template-columns:repeat(${versions.length},auto);gap:32px;--h:calc(100dvh - 256px)}body.phone li{grid-template-columns:minmax(0,1fr);align-content:start;gap:12px;width:min(260px,calc((100vw - 152px)/${versions.length}))}body.phone li p{-webkit-line-clamp:3}body.phone .computer{display:none}body.phone .phone{display:block;width:min(100%,calc(var(--h)*.4621))}
@media(max-width:1180px){.name{margin-right:auto}.together{order:1;flex-basis:100%;max-width:none}li{grid-template-columns:minmax(0,1fr);align-content:start;gap:12px}.film{width:100%}ul{align-content:start}}
@media(max-width:760px){fieldset{display:none}ul,body.phone ul{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 14px;padding:4px 16px 20px}body.phone .phone{width:100%}li,body.phone li{width:auto}h2{font-size:20px}.together{gap:12px}.together label{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}}
</style></head><body>
<header><h1 class="name">${h(name)}</h1><div class="together"><button type="button" class="quiet" id="play">Play</button><label for="down">Go down ${versions.length === 2 ? "both" : `the ${["", "", "", "three", "four"][versions.length]}`} pages</label><input type="range" id="down" min="0" max="100" value="0" step="1"></div><fieldset><legend>Screen</legend><label><input type="radio" name="size" value="computer" checked><span>Computer</span></label><label><input type="radio" name="size" value="phone"><span>Phone</span></label></fieldset><a class="go" href="report.html">See the analysis</a></header>
<ul>${versions.map(card).join("")}</ul>
<script>(${client})()</script></body></html>`;
}

function client() {
  const $ = s => document.querySelector(s), down = $("#down"), play = $("#play"), films = [...document.querySelectorAll(".film")], TIME = 9000; let run = 0;
  const show = () => { for (const f of films) { const l = f.children, n = Math.round(down.value / 100 * (l.length - 1)); [...l].forEach((i, k) => i.classList.toggle("on", k === n)); } down.setAttribute("aria-valuetext", `${down.value}% of the page`); };
  const stop = () => { run++; play.textContent = "Play"; };
  // Nothing moves until the person asks for it. Then: down once, a moment at the end and back to the first screen, which is the one that is compared first.
  function start() {
    const own = ++run, from = +down.value >= 100 ? 0 : +down.value, began = performance.now(); play.textContent = "Pause";
    const step = now => { if (own !== run) return; const k = from + (now - began) / TIME * 100; down.value = Math.min(100, k); show(); if (k < 112) requestAnimationFrame(step); else { down.value = 0; show(); stop(); } }; requestAnimationFrame(step);
  }
  down.addEventListener("input", () => { stop(); show(); }); play.addEventListener("click", () => play.textContent === "Pause" ? stop() : start());
  const phone = on => { document.body.classList.toggle("phone", on); for (const i of document.querySelectorAll(on ? ".phone img" : ".computer img")) i.loading = "eager"; for (const a of document.querySelectorAll("li a")) { const [file, way] = a.getAttribute("href").split("#"), today = /today/.test(way || ""); a.setAttribute("href", file + (today || on ? "#" + [today && "today", on && "phone"].filter(Boolean).join("-") : "")); } };
  for (const r of document.querySelectorAll("[name=size]")) r.addEventListener("change", () => phone($("[name=size]:checked").value === "phone"));
  const small = matchMedia("(max-width:760px)"), fit = () => { $(`[name=size][value=${small.matches ? "phone" : "computer"}]`).checked = true; phone(small.matches); }; small.addEventListener("change", fit); if (small.matches || location.hash === "#phone") { $("[name=size][value=phone]").checked = true; phone(true); } else phone(false);
}
