// The page already improved, next to the page of today. One file that opens with a double click, with one button: use it.
import { LEVELS, NAMES } from "./improve.mjs";
import { blanks, named } from "./score.mjs";
import { FRAME, place } from "./frame.mjs";
const h = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function view(v, changes, { url, command, bold = [], level = 1, others = [], all = "", story = null }) {
  const made = changes.map((c, i) => ({ ...c, n: i + 1 })).filter(c => v.all.includes(c.n)), left = changes.map((c, i) => ({ ...c, n: i + 1 })).filter(c => c.small ? c.waiting : !v.all.includes(c.n)), ideas = bold.filter(b => v.all.includes(b.n)), later = bold.filter(b => b.waiting && !v.all.includes(b.n)), asks = c => (c.waiting && !c.small ? `Still needs: ${c.waiting[0].toLowerCase() + c.waiting.slice(1)}` : "") || (blanks(c).length ? `You fill in: ${blanks(c).join("; ")}.` : "");
  const k = v.check, measured = !k ? "" : `Measured again: ${k.solved.length ? `${plural(k.solved.length, "problem", "problems")} solved` : "no measured problem was solved"}${k.better?.length ? `, ${k.better.length} improved` : ""} and ${k.worse.length ? `<b class="poor">${plural(k.worse.length, "thing", "things")} got worse</b>` : "nothing got worse"}.`;
  const data = { at: LEVELS[level], name: NAMES[level], mode: v.mode, html: v.html, small: v.small, fresh: v.fresh, freshSmall: v.freshSmall, used: v.used, today: v.today, after: v.after, base: v.base, roots: v.roots, folder: v.folder, root: v.root, on: v.on, all: v.all, kept: v.kept || [], names: Object.fromEntries(v.all.map(n => [n, named(n)])), command, changes: Object.fromEntries([...made, ...ideas].map(c => [c.n, [...c.texts.map(t => t.after), ...(Array.isArray(c.preview?.edits) ? c.preview.edits.map(e => String(e?.find || "")) : []), ...c.texts.map(t => t.before)].filter(Boolean)])) };
  const item = c => `<li><input type="checkbox" checked id="c${c.n}" value="${c.n}"><div><label for="c${c.n}">${named(c.n)}. ${h(c.title)}</label>${c.leap ? "<p>The hottest one</p>" : ""}<button type="button" class="show" data-n="${c.n}" aria-label="${c.id ? `Play idea ${c.id}` : `Show change ${c.n}`}: ${h(c.title)}">${c.id ? "Play it" : "Show me"}</button>${asks(c) ? `<p>${h(asks(c))}</p>` : ""}${v.on[c.n]?.length ? `<p>Goes with ${v.on[c.n].map(named).join(" and ")}.</p>` : ""}</div></li>`;
  const link = o => `<a href="${o.file}">${h(o.name)}</a>`, name = level > 1 || others.length || ideas.length ? NAMES[level] : "Improved";
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${h(place(url))}, ${h(name)}</title>
<style>
${FRAME}
body{height:100dvh;display:grid;grid-template:auto minmax(0,1fr)/340px minmax(0,1fr)}header{grid-column:1/-1}header .name{max-width:300px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#notice{margin:0 0 0 auto;font-size:15px;color:var(--s)}#use:disabled{background:var(--l);color:var(--s);cursor:default}
aside{overflow:auto;padding:12px 24px 32px 28px}h1{font-size:24px;line-height:1.2;letter-spacing:-.01em;margin:0 0 8px}h2{font-size:16px;margin:26px 0 4px}details{margin-top:22px}summary{cursor:pointer;font-weight:600;padding:6px 0}aside p{margin:0 0 8px;color:var(--s);overflow-wrap:anywhere}.poor{color:var(--poor)}
ul{list-style:none;margin:0;padding:0}li{display:grid;grid-template-columns:22px minmax(0,1fr);gap:0 12px;padding:14px 0;border-top:1px solid #cfd6e1}li.left{display:block}li input{width:20px;height:20px;margin:2px 0 0;accent-color:var(--a)}li label{display:block;font-weight:600;line-height:1.35;cursor:pointer}li p{font-size:15px;margin:4px 0 0}li:has(input:not(:checked)) label{color:var(--s);text-decoration:line-through}
.show{font:inherit;font-size:15px;background:none;border:0;padding:6px 0;color:var(--a);text-decoration:underline;cursor:pointer}.show:disabled{color:var(--s);text-decoration:none;cursor:default}
main{position:relative;overflow:hidden;background:var(--f);border-radius:10px 0 0 0;box-shadow:0 0 0 1px var(--l)}iframe{position:absolute;top:0;left:50%;border:0;background:#fff;transform-origin:0 0}iframe.off{visibility:hidden}main.phone iframe{box-shadow:0 0 0 1px var(--l)}
@media(max-width:1240px){header .name,.all span{display:none}}
@media(max-width:820px){body{height:auto;display:flex;flex-direction:column}header{padding:10px 12px;gap:8px}.all{padding:8px 12px}fieldset{overflow-x:auto;max-width:100%}fieldset span,fieldset a{padding:7px;font-size:15px}fieldset.size{display:none}#use{margin-left:auto;padding-inline:12px}#notice{order:9;flex-basis:100%;margin:0}#notice:empty{display:none}main{height:74dvh;flex:none;border-radius:0}aside{overflow:visible;order:2;padding:22px 16px 32px}}
</style></head><body>
<header><p class="name">${h(place(url))}</p>${all ? `<a class="quiet all" href="${all}">All<span>&nbsp;the versions</span></a>` : ""}<fieldset><legend>Which page</legend><label><input type="radio" name="which" value="today"><span>Today</span></label>${others.filter(o => o.n < level).map(link).join("")}<label><input type="radio" name="which" value="after" checked><span>${h(name)}</span></label>${others.filter(o => o.n > level).map(link).join("")}</fieldset>
<fieldset class="size"><legend>Screen</legend><label><input type="radio" name="size" value="computer" checked><span>Computer</span></label><label><input type="radio" name="size" value="phone"><span>Phone</span></label></fieldset>
<p id="notice" role="status"></p><button type="button" class="go" id="use">Use this page</button></header>
<aside>${level > 1 ? `<h1>${h(story?.title || `Your page, ${name.toLowerCase()}`)}</h1>${story?.idea ? `<p>${h(story.idea)}</p>` : ""}<p>Your page is still as it was. Untick what you do not like.</p>` : `<h1>Your page, improved</h1><p>${plural(made.length, "change", "changes")}${ideas.length ? ` and ${plural(ideas.length, "hot idea", "hot ideas")}` : ""} made in a copy. Your page is still as it was. Untick what you do not like.</p>`}${measured ? `<p>${measured}</p>` : ""}
<div id="made">${ideas.length ? `<h2>${level > 1 ? "The page, scene by scene" : "Hot ideas"}</h2>${level > 1 ? "" : "<p>Your brand, doing something it has not done yet.</p>"}<ul>${ideas.map(item).join("")}</ul>${made.length ? "<h2>What was fixed</h2>" : ""}` : ""}<ul>${made.map(item).join("")}</ul></div>
${left.length || later.length ? `<h2>Waiting for you</h2><ul>${left.map(c => `<li class="left"><b>${c.small ? "" : `${c.n}. `}${h(c.title)}</b>${c.small ? c.small.filter(x => x.waiting).map(x => `<p>${h(x.how)} ${h(`Needs: ${x.waiting[0].toLowerCase() + x.waiting.slice(1)}`)}</p>`).join("") : `<p>${h(c.waiting || asks(c) || "It is not in the copy yet.")}</p>`}</li>`).join("")}${later.map(b => `<li class="left"><b>${b.id}. ${h(b.title)}</b><p>${h(b.waiting)}</p></li>`).join("")}</ul>` : ""}
${level > 1 && story ? `<details><summary>Before you use it</summary>${[["The rule it breaks", story.rule && story.rule[0].toUpperCase() + story.rule.slice(1) + "."], ["It leaves behind", story.breaks], ["It keeps", story.keeps], ["What it takes", story.takes], ["What to try first", story.risk]].filter(x => x[1]).map(([a, b]) => `<p><b>${a}:</b> ${h(b)}</p>`).join("")}</details>` : ""}<p style="margin-top:22px"><a class="quiet" href="report.html">See the analysis</a></p>${v.scripts ? `<p>Menus and forms do not work in this view: it is a copy of what people see.</p>` : ""}</aside>
<main><iframe id="today" class="off" title="The page today"></iframe><iframe id="after" title="The page with the changes"></iframe></main>
<script>(${client})(${JSON.stringify(data).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, c => "\\u" + c.charCodeAt(0).toString(16))})</script></body></html>`;
}

// Runs in the view. It puts the page together again with the changes that are ticked.
function client(D) {
  const $ = s => document.querySelector(s), frames = { today: $("#today"), after: $("#after") }, boxes = [...document.querySelectorAll("#made input")], button = $("#use"), notice = $("#notice"), stage = $("main");
  const chosen = () => new Set(boxes.filter(b => b.checked).map(b => +b.value)), which = () => $("[name=which]:checked").value;
  const shown = ([, by, gone], set) => (!by || set.has(by)) && !(gone && set.has(gone)), text = (list, set) => list.filter(p => shown(p, set)).map(p => p[0]).join("");
  // The page with a comment where each change is. A comment does not move anything; inside a tag or a style it has to wait.
  function marked(list, set) {
    const seen = new Set(), out = []; let raw = "", tag = false, body = false, wait = [];
    for (const p of list) {
      const t = p[0], show = shown(p, set), free = () => body && !raw && !tag;
      for (const n of [p[1], p[2]]) if (n && !seen.has(n) && body && !raw) { seen.add(n); wait.push(n); }
      if (free()) { out.push(...wait.map(n => `<!--lpi:${n}-->`)); wait = []; }
      if (!show) continue; out.push(t);
      if (raw) { if (new RegExp("^</" + raw, "i").test(t)) { raw = ""; tag = !t.trimEnd().endsWith(">"); } else continue; }
      if (/^<[a-z!/]/i.test(t)) { tag = !t.trimEnd().endsWith(">"); const m = t.match(/^<(script|style|title|textarea|noscript|!--)/i); if (m && m[1] !== "!--") raw = m[1].toLowerCase(); if (/^<body\b/i.test(t)) body = true; } else if (tag && t.trimEnd().endsWith(">")) tag = false;
    }
    return out.join("");
  }
  const full = p => new URL(p, location.href).href, QUIET = /googletagmanager|google-analytics|gtag\(|fbq\(|connect\.facebook|clarity\.ms|hotjar|posthog|plausible|matomo|segment\.|mixpanel|amplitude|intercom|crisp\.chat/i;
  const path = u => { if (/^([a-z][\w+.-]*:|\/\/|#)/i.test(u)) return ""; const x = decodeURI(new URL(u.split(/[?#]/)[0], "http://x/" + (u[0] === "/" ? "" : D.folder)).pathname.slice(1)); return u[0] === "/" && D.root ? D.root + "/" + x : x; };
  // A page opened with a double click may not ask for its own files with "crossorigin": the browser refuses them, and it would be left without styles.
  const build = name => put(name).replace(/<(?:link|script|img|video|audio)\b[^>]*>/gi, t => t.replace(/\s(?:crossorigin|integrity)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?(?=[\s/>])/gi, ""));
  function put(name) {
    const set = name === "today" ? new Set() : chosen(), side = set.size ? "after" : "today", base = full(D.base[side]);
    if (name === "today" && D.fresh) return ((phone() && D.freshSmall) || D.fresh).replace(/<head\b[^>]*>/i, m => m + `<base href="${full("today/")}">`);
    if (D.mode === "project") return D[name].replace(/<head\b[^>]*>/i, m => m + `<base href="${base}">`);
    const roots = full(D.roots[side]), last = [], value = (t, k) => { const m = t.match(new RegExp("\\s" + k + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i")); return m ? m[1] ?? m[2] ?? m[3] : ""; };
    const css = (c, from) => c.replace(/url\(\s*(["']?)(?!data:|#|[a-z]+:|\/\/)([^"')]+)\1\s*\)/gi, (m, q, u) => `url("${u[0] === "/" ? roots + u.slice(1) : new URL(u, from).href}")`);
    let html = marked(D.small && phone() ? D.small : D.html, set).replace(/(<script\b[^>]*>)([\s\S]*?)<\/script>/gi, (m, open, code) => {
      const src = value(open, "src"), f = src && path(src); if (QUIET.test(src || code)) return ""; if (!f || !D.used[f]) return m;
      const js = text(D.used[f], set).replace(/<\/script/gi, "<\\/script"), own = `<script${/type\s*=\s*["']?module/i.test(open) ? ' type="module"' : ""}>${js}</` + "script>"; if (/\s(defer|async)\b/i.test(open)) { last.push(own); return ""; } return own;
    });
    html = html.replace(/<link\b[^>]*>/gi, m => { const f = /stylesheet/i.test(value(m, "rel")) && path(value(m, "href")); return f && D.used[f] ? `<style media="${value(m, "media") || "all"}">${css(text(D.used[f], set), full(D.at + (side === "after" ? "/site/" : "/before/") + f))}</style>` : m; });
    html = html.replace(/<(?!a\b)[a-z][^>]*>/gi, t => t.replace(/(\s(?:src|href|poster)\s*=\s*["']?)\/(?!\/)/gi, (m, a) => a + roots).replace(/(\ssrcset\s*=\s*)"([^"]*)"/gi, (m, a, v) => `${a}"${v.replace(/(^|,\s*)\/(?!\/)/g, (x, b) => b + roots)}"`)).replace(/(<style\b[^>]*>)([\s\S]*?)<\/style>/gi, (m, a, c) => a + css(c, base) + "</style>").replace(/<meta\b[^>]*content-security-policy[^>]*>/gi, "");
    if (side === "after") for (const f of D.kept) { const own = f.startsWith(D.folder) ? f.slice(D.folder.length) : f, at = own.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); html = html.replace(new RegExp(`(["'(\\s,])${at}(?=["')\\s,?#])`, "g"), (m, q) => q + full(D.base.today) + own); }
    if (last.length) html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, () => last.join("") + "</body>") : html + last.join("");
    const b = `<base href="${base}">`; return /<head\b[^>]*>/i.test(html) ? html.replace(/<head\b[^>]*>/i, m => m + b) : html.replace(/^(\s*<!doctype[^>]*>)?/i, m => m + b);
  }
  function load(name, y) {
    return new Promise(done => { const f = frames[name]; f.onload = () => {
      const d = f.contentDocument; if (!d) return done();
      // It is a view, not the site: links do not leave it and forms do not send anything.
      d.addEventListener("click", e => { const a = e.target.closest?.("a[href]"); if (!a) return; e.preventDefault(); const to = a.getAttribute("href"); if (to.length > 1 && to[0] === "#") d.getElementById(decodeURIComponent(to.slice(1)))?.scrollIntoView(); }, true);
      d.addEventListener("submit", e => { e.preventDefault(); e.stopPropagation(); }, true);
      if (y) f.contentWindow.scrollTo({ top: y, behavior: "instant" }); done();
    }; f.srcdoc = build(name); });
  }
  // The same place in the other page: the last heading that was above, and the distance to it.
  function follow(from, to) {
    const a = from.contentDocument, b = to.contentDocument; if (!a?.body || !b?.body) return; const t = e => e.textContent.replace(/\s+/g, " ").trim(), heads = d => [...d.querySelectorAll("h1,h2,h3")].filter(e => e.getClientRects().length), other = heads(b); let y = from.contentWindow.scrollY * b.documentElement.scrollHeight / a.documentElement.scrollHeight;
    if (from.contentWindow.scrollY < 40) y = 0; else for (const e of heads(a).filter(e => e.getBoundingClientRect().top < 300).reverse()) { const twin = other.find(o => t(o) === t(e)); if (twin) { y = twin.getBoundingClientRect().top + to.contentWindow.scrollY - e.getBoundingClientRect().top; break; } }
    to.contentWindow.scrollTo({ top: y, behavior: "instant" });
  }
  function place(name, n) {
    const d = frames[name].contentDocument; if (!d?.body) return null; if (n > 100) return [...d.querySelectorAll(`[data-motion="${D.names[n]}"]`)].find(e => e.getClientRects().length) || null; const seen = e => e?.getClientRects().length > 0 && e.checkVisibility({ visibilityProperty: true });
    const w = d.createTreeWalker(d.body, NodeFilter.SHOW_COMMENT); while (w.nextNode()) if (w.currentNode.data === `lpi:${n}`) { let x = w.currentNode.nextSibling; while (x && (x.nodeType === 8 || (x.nodeType === 3 && !x.data.trim()))) x = x.nextSibling; for (let e = x?.nodeType === 1 && seen(x) ? x : w.currentNode.parentElement; e && e !== d.body; e = e.parentElement) if (seen(e)) return e; }
    const tight = s => s.replace(/\s+/g, "").toLowerCase(); for (const q of D.changes[n] || []) { if (q.startsWith("css=")) { try { const e = [...d.querySelectorAll(q.slice(4))].find(seen); if (e) return e; } catch {} continue; } const e = [...d.body.querySelectorAll("*")].filter(e => !e.closest("script,style,noscript,template") && tight(e.textContent).includes(tight(q)) && seen(e)).sort((a, b) => a.textContent.length - b.textContent.length)[0]; if (e) return e; }
    return null;
  }
  function show(n) {
    const f = frames[which()], e = place(which(), n); if (!e) return false; const r = e.getBoundingClientRect(), w = f.contentWindow; w.scrollTo({ top: w.scrollY + r.top - Math.max(60, (w.innerHeight - r.height) / 2), behavior: "smooth" });
    e.animate([{ outline: "4px solid #1f4fd8", outlineOffset: "6px" }, { outline: "4px solid #1f4fd8", outlineOffset: "6px", offset: .8 }, { outline: "4px solid transparent", outlineOffset: "6px" }], 2600); return true;
  }
  const phone = () => $("[name=size]:checked").value === "phone" || innerWidth <= 820;
  function size() {
    const p = phone(), W = stage.clientWidth, H = stage.clientHeight, w = p ? Math.min(390, W) : Math.max(1200, W), k = Math.min(1, W / w); stage.className = p ? "phone" : "";
    for (const f of Object.values(frames)) f.style.cssText = `width:${w}px;height:${H / k}px;margin-left:${-w * k / 2}px;transform:scale(${k})`;
  }
  const say = t => { notice.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => { notice.textContent = ""; }, 7000); }, label = () => { const n = chosen().size; button.disabled = !n; button.textContent = !n ? "Tick a change" : n === D.all.length ? matchMedia("(max-width:820px)").matches ? "Use it" : "Use this page" : `Use ${n} ${n === 1 ? "change" : "changes"}`; };
  function reach() { for (const b of document.querySelectorAll(".show")) { const n = b.dataset.n, off = !$("#c" + n).checked, e = !off && place("after", n); b.disabled = !e; b.textContent = off ? "Left out" : !e ? "It cannot be seen on the page" : n > 100 ? "Play it" : "Show me"; } }
  addEventListener("resize", size); for (const r of document.querySelectorAll("[name=size]")) r.addEventListener("change", async () => { size(); if (D.small || D.freshSmall) await Promise.all([load("today"), load("after")]); setTimeout(reach, 300); });
  for (const r of document.querySelectorAll("[name=which]")) r.addEventListener("change", () => { const on = which(), other = on === "today" ? "after" : "today"; follow(frames[other], frames[on]); frames[on].classList.remove("off"); frames[other].classList.add("off"); });
  for (const b of boxes) b.addEventListener("change", async () => {
    // What is written on top of another change goes with it.
    const n = +b.value; if (b.checked) for (const m of D.on[n] || []) $("#c" + m).checked = true; else for (const [k, l] of Object.entries(D.on)) if (l.includes(n)) $("#c" + k).checked = false;
    label(); if (D.mode === "project") say("This view keeps showing every change. What you untick is left out when you use the page."); else await load("after", frames.after.contentWindow?.scrollY); reach();
  });
  const play = {}; for (const b of document.querySelectorAll(".show")) b.addEventListener("click", async () => {
    const n = +b.dataset.n; if (n < 100) return show(n); $("[name=which][value=after]").click(); const e = place("after", n), w = frames.after.contentWindow; if (!e) return;
    // The page opens again a little above and goes down to the piece, as people would, so that it starts from the beginning.
    const r = e.getBoundingClientRect(), H = w.innerHeight, to = Math.max(0, w.scrollY + r.top - Math.max(0, (H - r.height) / 2)), end = to + Math.max(0, r.height - H), from = Math.max(0, to - H * .8), time = 1500 + (end - to) * 2, run = play.run = (play.run || 0) + 1; await load("after", from); reach(); if (end - from < 4) return;
    const start = performance.now(), step = now => { const k = Math.min(1, (now - start) / time), v = frames.after.contentWindow; if (run !== play.run || !v) return; v.scrollTo({ top: from + (end - from) * (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2), behavior: "instant" }); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  });
  button.addEventListener("click", async () => {
    const n = [...chosen()].sort((a, b) => a - b), t = `Use ${n.length === D.all.length ? "every change" : `only ${n.length === 1 ? "change" : "changes"} ${n.map(k => D.names[k]).join(", ")}`} of the ${D.name} page:\n${D.command} --use ${n.map(k => D.names[k]).join(",")}`; let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch { const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select(); try { ok = document.execCommand("copy"); } catch {} a.remove(); button.focus(); }
    say(ok ? "Copied. Paste it into your AI, and it will do it." : `Tell your AI: use changes ${n.map(k => D.names[k]).join(", ")}.`);
  });
  // The other version opens on the same screen, and comes back to it.
  if (/phone/.test(location.hash)) $("[name=size][value=phone]").checked = true; if (/today/.test(location.hash)) { $("[name=which][value=today]").checked = true; frames.today.classList.remove("off"); frames.after.classList.add("off"); }
  for (const a of document.querySelectorAll("header a")) a.addEventListener("click", () => { a.hash = $("[name=size]:checked").value === "phone" ? "phone" : ""; });
  size(); label(); Promise.all([load("today"), load("after")]).then(() => { reach(); document.documentElement.dataset.ready = "yes"; });
}
