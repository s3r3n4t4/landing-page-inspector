// The page next to one or two competitors that the person named. Business is judged; experience is measured, the same way for all.
// There is no score for the others: this only says who is ahead in each line, and why.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { BLOCKED } from "./next.mjs";
export const MAX = 2, WORDS = 14;
// What whoever judges fills in, in one short line per page.
const JUDGED = [
  ["offer", "What they offer, and for whom", "the offer", "Say what each page offers and to whom, with its own words. Ahead: the one a stranger understands first."],
  ["price", "Price and conditions", "price and conditions", "What each page says about price, trial and cancelling, or “Not said”. Ahead: the one that leaves fewer doubts, not the cheapest. What only the page after the button says does not count as said: write it as “$39 a month, but only after the button”."],
  ["difference", "What makes it different", "a clear difference", "The reason each page gives to choose it. Ahead: the one that is concrete and could not be said by the others."],
  ["proof", "Proof", "proof", "Customers, figures, reviews or cases that can be checked. Ahead: the one with more proof that can be checked, not with more logos."],
  ["risk", "What removes the risk", "removing the risk", "Guarantee, free trial, no card, easy to cancel, someone to talk to. Ahead: the one that makes it easier to say yes."],
  ["screen", "First phone screen", "the first phone screen", "What can be understood and done without scrolling, looking at mobile-01 of each one. Ahead: the one that says what it is, for whom and what to do."],
];
const MEASURED = [["button", "Main button", "a button in view"], ["steps", "After the button", "a shorter path"], ["speed", "Main content on a slow phone", "speed"], ["reading", "Reading on a phone", "easy reading"]];

export const nameOf = u => { const x = new URL(u); return (x.host.replace(/^www\./, "") + x.pathname).replace(/\/$/, ""); };
// The figures of one page that can be put next to another.
export function facts(d) {
  const m = d.mobile, b = d.main?.mobile, s = d.next, total = m.texts.reduce((a, x) => a + x.n, 0), tiny = m.texts.filter(x => x.px < 12).reduce((a, x) => a + x.n, 0);
  return {
    blocked: d.desktop.words < 120 && BLOCKED.test(`${d.desktop.title} ${d.desktop.text}`),
    button: b?.t ? { t: b.t, visible: b.visible, screens: b.screens } : null,
    next: s && { kind: s.kind, by: s.by, fields: s.fields?.length ?? null, unread: !!(s.blocked || s.error), broken: !!s.missing || (s.status >= 400 && !s.blocked) },
    lcp: Math.round(d.speed.lcp) || null, tiny: Math.round(100 * tiny / Math.max(1, total)),
    pale: new Set(m.texts.filter(x => !x.disabled && x.contrast !== null && x.contrast < x.minimum).map(x => x.t)).size,
  };
}
// Who is in the leading group. Nobody is ahead when all are in it, or when there is only one figure.
const leaders = (costs, near = (x, min) => x === min) => { const known = costs.filter(x => x !== null), min = Math.min(...known), l = costs.flatMap((x, i) => x !== null && near(x, min) ? [i] : []); return known.length > 1 && l.length < known.length ? l : []; };
const fields = n => n === 1 ? "1 field" : `${n} fields`;
const LINE = {
  button: f => !f.button ? ["Not found", 1] : f.button.visible ? [`“${f.button.t}”, in view`, 0] : [`“${f.button.t}”, ${f.button.screens.toFixed(1)} screens down`, 1],
  // Only what was opened can be compared: a button that is not a link was not pressed.
  steps: ({ next: s }) => !s ? ["Not known", null] : s.broken ? ["It leads nowhere", 99] : s.unread ? ["Could not be read", null] : s.kind === "contact" ? [`Opens ${s.by}`, null] : s.kind === "action" ? ["Acts on this page; not pressed", null] : s.kind === "section" ? ["A section of this page", null] : [s.fields ? `A page with ${fields(s.fields)}` : "A page with nothing to fill in", s.fields],
  speed: f => f.lcp ? [`${(f.lcp / 1000).toFixed(1)} s`, f.lcp] : ["Not measured", null],
  reading: f => [`${f.tiny > 5 ? `${f.tiny}% of the text is tiny` : "No tiny text"}, ${f.pale ? `${f.pale} pale ${f.pale === 1 ? "text" : "texts"}` : "good contrast"}`, (f.tiny > 5) + (f.pale > 2)],
};
const NEAR = { steps: (x, min) => x - min < 2, speed: (x, min) => x <= min * 1.2 || x - min <= 500 };
export function measuredRows(all) {
  return MEASURED.map(([id, title, short]) => { const l = all.map(f => !f ? ["Not measured", null] : f.blocked ? ["Could not be read", null] : LINE[id](f)); return { id, title, short, values: l.map(x => x[0]), ahead: leaders(l.map(x => x[1]), NEAR[id]) }; });
}
// The file that whoever judges completes. What was already written stays; a new competitor leaves the results to be decided again.
export function template(old, rivals) {
  const rows = Object.fromEntries(JUDGED.map(([id, title, , criteria]) => { const o = old?.rows?.[id] || {}; return [id, { title, criteria, you: o.you || "", ...Object.fromEntries(rivals.map(r => [r.name, o[r.name] || ""])), ahead: rivals.every(r => o[r.name]) && o.ahead ? o.ahead : "pending" }]; }));
  return { rivals: rivals.map(({ name, label, url, folder }) => ({ name, label: label || "", url, folder })), rows };
}
export function readVersus(file, own, said = () => "") {
  const rivals = (Array.isArray(file?.rivals) ? file.rivals : []).slice(0, MAX), names = ["you", ...rivals.map(r => r.name)], notes = []; if (!rivals.length) return null;
  // The brand as people know it; the address is only the key in the file.
  const shown = ["You", ...rivals.map(r => String(r.label || "").trim() || r.name)];
  const t = v => String(v ?? "").trim().replace(/\s+/g, " ");
  const judged = JUDGED.flatMap(([id, title, short]) => {
    const row = file.rows?.[id] || {}, values = names.map(k => t(row[k])), who = (Array.isArray(row.ahead) ? row.ahead : [row.ahead]).map(t);
    if (values.some(v => !v) || !who.every(w => names.includes(w) || ["even", "unknown"].includes(w))) { notes.push(`Comparison, “${title}”: fill in every page and say who is ahead (${names.join(", ")}, even or unknown).`); return []; }
    values.forEach((v, i) => { if (v.split(" ").length > WORDS) notes.push(`Comparison, “${title}”: use ${WORDS} words or fewer for ${names[i]}.`); const loose = said(i, v); if (loose.length) notes.push(`Comparison, “${title}”: ${loose.map(f => `“${f}”`).join(", ")} is not on the page of ${i ? names[i] : "the person"} or where its button leads. Correct it.`); });
    const ahead = who.flatMap(w => names.includes(w) ? [names.indexOf(w)] : []); return [{ id, title, short, values, ahead: ahead.length < names.length ? ahead : [] }];
  });
  const screen = judged.filter(r => r.id === "screen"), experience = [...screen, ...measuredRows([own, ...rivals.map(r => r.facts)])];
  return { rivals, shown, notes, business: judged.filter(r => r.id !== "screen"), experience };
}
const all = l => l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l.at(-1)}` : l[0];
// One line per competitor: where it is ahead of the person's page, and where it is behind. Level is neither.
export function summary(v) {
  const rows = [...v.business, ...v.experience], where = f => all(rows.filter(f).map(r => r.short)) || "";
  return v.rivals.map((_, i) => ({ name: v.shown[i + 1], theirs: where(r => r.ahead.includes(i + 1) && !r.ahead.includes(0)), yours: where(r => r.ahead.includes(0) && !r.ahead.includes(i + 1)) }));
}
export function section(v, dir, h) {
  const head = v.shown, shot = f => existsSync(f) ? `<img loading="lazy" src="data:image/jpeg;base64,${readFileSync(f).toString("base64")}"` : "";
  const screens = [join(dir, "screenshots", "mobile-01.jpg"), ...v.rivals.map(r => join(dir, r.folder, "screenshots", "mobile-01.jpg"))].map((f, i) => { const s = shot(f); return s ? `<figure>${s} alt="First phone screen: ${h(head[i])}"><figcaption>${h(head[i])}</figcaption></figure>` : ""; }).join("");
  const part = (title, rows) => rows.length ? `<tr><th colspan="${head.length + 1}" scope="colgroup">${title}</th></tr>${rows.map(r => `<tr><th scope="row">${h(r.title)}</th>${r.values.map((x, i) => `<td data-page="${h(head[i])}"${r.ahead.includes(i) ? ' class="ahead"' : ""}>${h(x)}${r.ahead.includes(i) ? " <b>Ahead</b>" : ""}</td>`).join("")}</tr>`).join("")}` : "";
  return `<section class="versus" id="versus"><h2>Next to ${h(all(head.slice(1)))}</h2><p>${summary(v).map(x => `<span>${x.theirs ? `<b>${h(x.name)} is ahead of you</b> in ${h(x.theirs)}.` : `<b>${h(x.name)} is not ahead of you</b> in any line.`} ${x.yours ? `<b>You are ahead</b> in ${h(x.yours)}.` : "<b>You are not ahead</b> in any line."}</span>`).join("")}</p>
<div class="screens" style="--n:${head.length}">${screens}</div>
<details class="fold"><summary>See the comparison, line by line</summary><table><thead><tr><td></td>${head.map(x => `<th scope="col">${h(x)}</th>`).join("")}</tr></thead><tbody>${part("Business", v.business)}${part("Experience", v.experience)}</tbody></table>
<p class="soft">Business and the first screen are an opinion. The rest was measured the same way on each page${v.apart ? ", but on different days" : ""}. Small differences count as level. It covers only what these pages say, not the whole company.</p></details></section>`;
}
