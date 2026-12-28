// What a page does while people go down it: things that appear, scenes that change and videos that play.
// A copy without the code of the site would lose all of it. So it is written down while the page moves, and a small player repeats it in the copy.
import { wait } from "./browser.mjs";

// Goes down the page and back up with the wheel of a mouse, and writes down which classes, styles and attributes change, and where.
export async function record(t, { width, height, mobile }) {
  await t.evaluate(watch); const size = () => t.evaluate(() => Math.max(0, document.documentElement.scrollHeight - innerHeight)), turn = async d => { if (mobile) await t.evaluate(d => scrollBy({ top: d, behavior: "instant" }), d); else await t.cdp("Input.dispatchMouseEvent", { type: "mouseWheel", x: width / 2, y: height / 2, deltaX: 0, deltaY: d }); };
  const note = way => t.evaluate(sample, way), step = Math.max(90, Math.min(height * .5, (await size()) / 64)); await note("down");
  // Some pages hold the scroll for a moment while a scene changes: it is not the end until it insists.
  for (let i = 0, last = -1, held = 0; i < 150 && held < 9; i++) { await turn(step); await wait(60); const y = await note("down"); if (y >= await size() - 2) break; held = y === last ? held + 1 : 0; if (held) await wait(120); last = y; }
  await wait(500); await note("down"); for (let i = 0, last = -1, held = 0; i < 80 && held < 9; i++) { await turn(-step * 2.2); await wait(60); const y = await note("up"); if (y <= 1) break; held = y === last ? held + 1 : 0; last = y; }
  await t.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await wait(600); await note("up"); const r = await t.evaluate(tracks); r.tabs = await t.evaluate(tabs).catch(() => []); r.videos = await t.evaluate(films); return r;
}
function watch() {
  const W = window.__moves = { ids: new Map(), states: new Map(), runs: [], videos: new Map(), ease: new Map() };
  // How long each change takes. Many sites write it only while the change lasts.
  new MutationObserver(l => { for (const { target: e } of l) { const s = getComputedStyle(e); if (e.style.transitionDuration && /[1-9]/.test(s.transitionDuration)) W.ease.set(e, [s.transitionProperty, s.transitionDuration, s.transitionTimingFunction, s.transitionDelay]); } }).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["style"] });
  W.of = e => { let o = ""; for (const a of e.attributes) if (/^(class|style|hidden|open|data-(?!lpi)[\w-]+|aria-(hidden|selected|current|expanded|pressed))$/.test(a.name)) o += a.name + "\u0001" + a.value + "\u0002"; return o; };
  const v = e => W.videos.get(e) || (W.videos.set(e, { played: false, back: false, by: new Set(), times: [] }), W.videos.get(e)), play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { v(this).played = true; return play.call(this); };
  W.id = e => { if (!W.ids.has(e)) { W.ids.set(e, W.ids.size + 1); e.setAttribute("data-lpi", W.ids.get(e)); } return W.ids.get(e); };
  W.still = e => { const s = W.states.get(e); return s && s.tops.length > 3 && Math.max(...s.tops) - Math.min(...s.tops) <= 3; }; W.anchor = e => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (W.still(a)) return a; return null; };
  W.parse = t => { const o = {}; for (const p of t.split("\u0002")) if (p) { const [k, v] = p.split("\u0001"); if (k === "class") for (const c of v.split(/\s+/)) c && (o["." + c] = "1"); else if (k === "style") { for (const [, n, x] of v.matchAll(/([\w-]+)\s*:\s*((?:"[^"]*"|'[^']*'|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|[^;"'()])+)/g)) { if (!/^transition/.test(n)) o[":" + n] = x.trim(); } } else o["@" + k] = v; } return o; };
  W.all = () => [...document.querySelectorAll("html,body,body *:not(script):not(style):not(svg *)")]; W.video = e => { const x = v(e), r = e.getBoundingClientRect(), on = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / (r.height || 1); if (!e.paused) { x.played = true; x.from = Math.min(x.from ?? 1, on); } x.loop = e.loop || x.loop; x.times.push([Math.round(scrollY), +e.currentTime.toFixed(2), e.paused, on > .05]); };
}
// Waits until nothing changes, so that what is written down is where each thing ends, not half way.
async function sample(way) {
  const W = window.__moves, frame = () => new Promise(r => { const id = setTimeout(r, 90); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(id); r(); })); }), all = W.all;
  let last = ""; for (let i = 0; i < 6; i++) { await frame(); const now = all().map(W.of).join("\u0003"); if (now === last) break; last = now; await new Promise(r => setTimeout(r, 45)); }
  const n = W.runs.length, y = Math.round(scrollY); W.runs.push({ way, y, time: performance.now() });
  for (const e of all()) { const now = W.of(e), top = Math.round(e.getBoundingClientRect().top + scrollY); let s = W.states.get(e); if (!s) W.states.set(e, s = { list: [], tops: [], born: n }); if (s.list.at(-1)?.[1] !== now) s.list.push([n, now]); s.tops.push(top); }
  for (const e of document.querySelectorAll("video")) W.video(e); return y;
}
function tracks() {
  const W = window.__moves, runs = W.runs, { id, parse, anchor } = W;
  const eased = e => W.ease.has(e) || /[1-9]/.test(getComputedStyle(e).transitionDuration), out = [], down = runs.findLastIndex(r => r.way === "down");
  for (const [e, s] of W.states) {
    if (s.list.length < 2 || !e.isConnected || s.born > 0 && s.list.length < 3) continue; const at = i => { let x = s.list[0][1]; for (const [n, v] of s.list) if (n <= i) x = v; return x; };
    const root = e === document.documentElement || e === document.body, seen = s.list.map(([n, v]) => [n, parse(v)]), keys = new Set(seen.flatMap(([, o]) => Object.keys(o))), vary = [...keys].filter(k => !(root && /^:(overflow|scrollbar|height|position|top|width|padding|margin)/.test(k)) && new Set(seen.map(([, o]) => o[k] ?? "")).size > 1); if (!vary.length) continue;
    // Once it is there, does it stay when people go back up?
    const last = at(down), once = runs.every((r, i) => i <= down || at(i) === last), a = anchor(e), base = a ? W.states.get(a).tops[0] : 0, steps = [];
    for (const [n, o] of seen) { if (n > down) break; const v = vary.map(k => o[k] ?? null); if (JSON.stringify(steps.at(-1)?.[1]) !== JSON.stringify(v)) steps.push([(n ? Math.round((runs[n].y + runs[n - 1].y) / 2) : runs[n].y) - base, v, n]); } if (steps.length < 2) continue;
    // Something moved by code is seen half way in one place and finished in the next one. It is one movement, and it begins where it began.
    if (steps.length <= 5) for (let i = steps.length - 2; i > 0; i--) if (steps[i + 1][2] - steps[i][2] <= 2 && vary.some(k => k[0] === ":")) { steps[i + 1][0] = steps[i][0]; steps[i + 1][2] = steps[i][2]; steps.splice(i, 1); } steps.forEach(x => x.length = 2); if (steps.length < 2 || JSON.stringify(steps[0][1]) === JSON.stringify(steps.at(-1)[1]) && steps.length === 2) continue;
    // Code waits a little before it shows something, and meanwhile the wheel went on. If it was soon after it came into the screen, that is what began it.
    if (once && !eased(e) && steps.length === 2 && vary.some(k => k === ":opacity" || k === ":transform")) { const y = steps[1][0] + base, n = runs.findIndex(r => r.y >= y), t = s.tops[Math.max(0, n - s.born)], enter = t - innerHeight * .88, m = runs.findIndex(r => r.y >= enter); if (enter > 0 && enter < y && runs[n].time - runs[m].time < 2500) steps[1][0] = Math.round(enter) - base; }
    out.push({ e: id(e), a: a ? id(a) : 0, k: vary, s: steps, once, eased: eased(e), ...(W.ease.has(e) && { ease: W.ease.get(e) }) });
  }
  return { height: innerHeight, tracks: out };
}
// When each video plays: when it is seen, or as far as people have gone down.
function films() {
  const W = window.__moves, down = W.runs.findLastIndex(r => r.way === "down"), out = [];
  for (const [e, v] of W.videos) { if (!e.isConnected) continue; const t = v.times, scrub = !v.played && t.some((x, i) => i && x[1] !== t[i - 1][1]); if (!v.played && !scrub) continue; const a = W.anchor(e), base = a ? W.states.get(a).tops[0] : 0; out.push({ e: W.id(e), loop: !!v.loop, from: Math.max(.05, Math.min(.6, v.from ?? .3)), back: t.some((x, i) => i && x[1] < t[i - 1][1] && !x[3]), ...(scrub && { a: a ? W.id(a) : 0, s: t.filter((x, i) => i <= down).map(x => [x[0] - base, x[1]]) }) }); }
  return out;
}
// The tabs of the page: what changes when each one is pressed. If the site builds something new, what it built is kept too, for each tab.
async function tabs() {
  const W = window.__moves, rest = ms => new Promise(r => setTimeout(r, ms)), out = [], shot = () => new Map(W.all().map(e => [e, W.of(e)]));
  for (const list of [...document.querySelectorAll('[role="tablist"]')].filter(e => e.getClientRects().length && !e.closest("nav,header,[role=dialog]")).slice(0, 5)) {
    const each = [...list.querySelectorAll('[role="tab"]')].filter(e => !e.matches("a[href]:not([href^='#'])")), now = each.findIndex(e => e.getAttribute("aria-selected") === "true"); if (each.length < 2 || each.length > 8 || now < 0) continue;
    list.scrollIntoView({ block: "center", behavior: "instant" }); await rest(900); const places = new Set(), eye = new MutationObserver(l => { for (const m of l) if ([...m.addedNodes, ...m.removedNodes].some(n => n.nodeType === 1 && !/^(SCRIPT|STYLE|LINK|IFRAME)$/.test(n.tagName)) && was.has(m.target)) places.add(m.target); }), html = [], was = shot(), states = [], plays = []; eye.observe(document.body, { childList: true, subtree: true });
    // Only the videos that go with these tabs: the ones in the same part of the page.
    let part = list; while (part.parentElement && !part.querySelector("video") && part.parentElement !== document.body && part.parentElement.querySelectorAll('[role="tablist"]').length < 2) part = part.parentElement;
    for (const i of [...each.keys()].filter(i => i !== now).concat(now)) { each[i].click(); await rest(700); states[i] = shot(); html[i] = new Map([...places].filter(e => e.isConnected).map(e => [e, e.innerHTML])); plays[i] = [...part.querySelectorAll("video")].filter(v => !v.paused).map(v => { (W.videos.get(v) || {}).played = true; return W.id(v); }); await rest(300); } eye.disconnect();
    const top = [...places].filter(e => e.isConnected && e !== document.body && !e.contains(list) && ![...places].some(p => p !== e && p.contains(e))), parts = top.map(e => ({ e: W.id(e), h: each.map((_, i) => i === now ? null : html[i].get(e) ?? null) })).filter(p => p.h.join("").length < 60000 && p.h.filter(Boolean).length === each.length - 1); if (parts.length < top.length || [...places].some(e => e === document.body)) continue;
    const sets = []; for (const e of was.keys()) { const o = states.map(s => W.parse(s.get(e) || "")), k = [...new Set(o.flatMap(x => Object.keys(x)))].filter(k => new Set(o.map(x => x[k] ?? "")).size > 1); if (k.length) sets.push({ e: W.id(e), k, s: o.map(x => k.map(q => x[q] ?? null)), ...(W.ease.has(e) && { ease: W.ease.get(e) }) }); }
    if (sets.length) out.push({ tabs: each.map(W.id), now, sets, plays, parts });
  }
  scrollTo({ top: 0, behavior: "instant" }); await rest(600); return out;
}

// Runs in the copy, instead of the code of the site.
export function player(D) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, get = n => document.querySelector(`[data-lpi="${n}"]`), number = /-?\d*\.?\d+(?:e-?\d+)?/g, top = a => a ? a.getBoundingClientRect().top + scrollY : 0;
  const mix = (a, b, p) => { if (a === b || a == null || b == null || a.replace(number, "#") !== b.replace(number, "#")) return p < 1 ? a : b; const n = b.match(number) || []; let i = 0; return a.replace(number, x => { const v = +x + (n[i++] - x) * p; return Math.round(v * 1000) / 1000; }); };
  const put = (e, k, v) => { if (k[0] === ".") e.classList.toggle(k.slice(1), v != null); else if (k[0] === "@") { if (v == null) e.removeAttribute(k.slice(1)); else e.setAttribute(k.slice(1), v); } else if (v == null) e.style.removeProperty(k.slice(1)); else e.style.setProperty(k.slice(1), v.replace(" !important", ""), /!important/.test(v) ? "important" : ""); };
  const list = still ? [] : D.tracks.map(t => ({ ...t, el: get(t.e), an: t.a ? get(t.a) : null, far: -1e9, was: [], flows: t.s.length > 5 })).filter(t => t.el && (!t.a || t.an)), scrubs = D.videos.filter(v => v.s).map(v => ({ ...v, el: get(v.e), an: v.a ? get(v.a) : null })).filter(v => v.el);
  // What was left visible so that it can be read without code goes back to how the site has it.
  if (!still) for (const e of document.querySelectorAll("[data-lpi-kept]")) if (list.some(t => t.el.contains(e))) for (const k of ["opacity", "visibility", "transform"]) e.style.removeProperty(k);
  // What the site moved with its own code, and not with a transition, would jump from one state to the other.
  for (const t of list) if (t.ease) t.ease.forEach((v, i) => t.el.style.setProperty(["transition-property", "transition-duration", "transition-timing-function", "transition-delay"][i], v)); else if (!t.flows && !t.eased) { const p = t.k.filter(k => /^:(opacity|transform|translate|scale|filter|clip-path)$/.test(k)).map(k => k.slice(1)); if (p.length) t.el.style.transition = p.map(k => `${k} .6s cubic-bezier(.2,.8,.2,1)`).join(","); }
  // While another tab is open, what it says goes before what the scroll says.
  const held = new Map(), hold = (e, k) => held.get(e)?.has(k), off = new Set(), seeing = new Map();
  let due = 0; function go() {
    due = 0; const shift = (innerHeight - D.height) / 2 * Math.min(1, scrollY / 300), end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2, now = list.map(t => scrollY + shift - top(t.an));
    list.forEach((t, i) => {
      let y = now[i]; if (t.once) y = t.far = Math.max(t.far, y); let n = 0; while (n + 1 < t.s.length && t.s[n + 1][0] <= y + 1) n++; if (end && t.once) n = t.s.length - 1; const a = t.s[n], b = t.flows && t.s[n + 1], p = b ? Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0] || 1))) : 0;
      // First what goes, then what comes: "border" and "border-color" write in the same place.
      const v = t.k.map((k, j) => b && k[0] === ":" ? mix(a[1][j], b[1][j], p) : a[1][j]), less = t.k.filter((k, j) => v[j] == null && (!t.ran || t.was[j] != null)); less.forEach(k => { if (!hold(t.el, k)) put(t.el, k, null); }); t.k.forEach((k, j) => { if (v[j] != null && !hold(t.el, k) && (less.length || !t.ran || t.was[j] !== v[j])) put(t.el, k, v[j]); }); t.was = v; t.ran = true;
    });
    for (const v of scrubs) { const y = scrollY + shift - top(v.an); let n = 0; while (n + 1 < v.s.length && v.s[n + 1][0] <= y) n++; const a = v.s[n], b = v.s[n + 1] || a, s = a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0] || 1))); if (Math.abs(v.el.currentTime - s) > .02) v.el.currentTime = s; }
  }
  const soon = () => { due ||= requestAnimationFrame(go); }; if (list.length || scrubs.length) { go(); addEventListener("scroll", soon, { passive: true }); addEventListener("resize", soon); }
  if (!still) for (const v of D.videos.filter(v => !v.s)) { const e = get(v.e); if (!e) continue; e.muted = true; e.loop = v.loop; e.playsInline = true; new IntersectionObserver(l => { const x = l.at(-1); seeing.set(v.e, x.isIntersecting); if (off.has(v.e)) return; if (x.isIntersecting && x.intersectionRatio >= v.from - .01) { if (!e.ended || v.back) e.play().catch(() => {}); } else if (!x.isIntersecting) { e.pause(); if (v.back) e.currentTime = 0; } }, { threshold: [0, v.from] }).observe(e); }
  for (const g of D.tabs || []) {
    const films = new Set(g.plays.flat()), turn = i => { for (const n of films) if (g.plays[i].includes(n)) off.delete(n); else off.add(n); }; turn(g.now);
    const parts = (g.parts || []).map(p => ({ ...p, el: get(p.e) })).filter(p => p.el), own = new Map(); let at = g.now;
    g.tabs.forEach((n, i) => get(n)?.addEventListener("click", () => {
      if (i === at) return; for (const p of parts) { if (at === g.now) own.set(p, [...p.el.childNodes]); if (i === g.now) p.el.replaceChildren(...own.get(p)); else p.el.innerHTML = p.h[i]; } at = i;
      for (const x of g.sets) { const e = get(x.e); if (!e) continue; if (x.ease && !still) x.ease.forEach((v, q) => e.style.setProperty(["transition-property", "transition-duration", "transition-timing-function", "transition-delay"][q], v)); const h = held.get(e) || new Set(); for (const k of x.k) if (i === g.now) h.delete(k); else h.add(k); held.set(e, h); x.k.forEach((k, q) => { if (x.s[i][q] == null) put(e, k, null); }); x.k.forEach((k, q) => { if (x.s[i][q] != null) put(e, k, x.s[i][q]); }); }
      turn(i); for (const n of films) { const e = get(n); if (!e) continue; e.muted = true; if (off.has(n)) { e.pause(); e.currentTime = 0; } else if (!still) { e.currentTime = 0; if (seeing.get(n)) e.play().catch(() => {}); } }
    }));
  }
}
