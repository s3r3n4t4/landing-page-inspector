// Keeps every change apart inside the same text, so that any of them can be left out without undoing the others.
// A text is a list of pieces: [text, change that added it, change that took it away]. 0 means nobody: it was there from the start, or it is still there.
const pieces = s => s.split(/(?<=[\n>;{}])|(?=<)/).filter(Boolean);
export const weave = text => pieces(text).map(t => [t, 0, 0]);
export const compose = (list, chosen) => list.filter(([, by, gone]) => (!by || chosen.has(by)) && !(gone && chosen.has(gone))).map(p => p[0]).join("");
export const authors = list => new Set(list.flatMap(p => [p[1], p[2]]).filter(Boolean));

// Writes down as change n everything that differs from what the other changes had left. "when" says which was written first.
// "after" are the changes that already go with n. What n corrects inside one of them stays theirs: otherwise each would need the other, and neither could be left out.
export function record(list, text, n, when, after = new Set()) {
  const all = authors(list), seen = list.map((p, i) => i).filter(i => { const [, by, gone] = list[i]; return (!by || all.has(by)) && !(gone && all.has(gone)); });
  const b = pieces(text), hunks = diff(seen.map(i => list[i][0]), b), out = []; let at = 0;
  for (const [a0, a1, b0, b1] of hunks) {
    const from = a0 < seen.length ? seen[a0] : list.length, to = a1 > a0 ? seen[a1 - 1] + 1 : from; out.push(...list.slice(at, from));
    const cut = list.slice(from, to).filter(p => !p[2]).map(p => p[1]), side = i => list[seen[i]]?.[1], owner = cut.length ? (cut.every(k => k === cut[0]) ? cut[0] : 0) : side(a0 - 1) === side(a0) ? side(a0) : 0, mine = after.has(owner) ? owner : n;
    for (let i = from; i < to; i++) { const p = list[i], live = !p[2]; if (!live) out.push(p); else if (p[1] !== n && !after.has(p[1])) out.push([p[0], p[1], n, ...p.slice(3)]); }
    out.push(...b.slice(b0, b1).map(t => when ? [t, mine, 0, when] : [t, mine, 0])); at = to;
  }
  return [...out, ...list.slice(at)];
}
// The two closest texts, in one direction.
const near = (l, i, step) => { const r = []; for (let k = 0; k < 40 && r.length < 2 && l[i]; k++, i += step) if (!l[i].startsWith("<") && /[\p{L}\p{N}]/u.test(l[i])) r.push(l[i].trim()); return r; };
// Makes in another version of the same page what was changed in this one: the page for phones, for example.
// A place is recognized by what was there and by what is around it. The ones that are not found, or could be several, are left for a person.
export function carry(from, to, other) {
  const a = pieces(from), b = pieces(to), o = pieces(other), bare = t => t.replace(/\sstyle="[^"]*"/i, ""), A = a.map(bare), O = o.map(bare), left = [], places = [];
  for (const [a0, a1, b0, b1] of diff(a, b)) {
    const gone = A.slice(a0, a1), spots = l => { const r = []; for (let i = 0; i + gone.length <= l.length; i++) if (gone.every((t, k) => l[i + k] === t)) { let n = 0; for (let k = 1; k <= 8 && at(l, i - k) === at(A, a0 - k); k++) n++; for (let k = 0; k < 8 && at(l, i + gone.length + k) === at(A, a1 + k); k++) n++; r.push([i, n]); } return r; }, at = (l, i) => l[i] ?? null;
    const here = spots(O), best = Math.max(0, ...here.map(s => s[1])), top = here.filter(s => s[1] === best), loose = !gone.some(t => /[\p{L}\p{N}]/u.test(t.replace(/<[^>]*>/g, ""))) && !/^\s*<(style|script|link|meta)\b/i.test(b.slice(b0, b1).join("")), enough = gone.some(t => /[\p{L}\p{N}]/u.test(t)) ? 0 : 1; let spot = best >= enough && top.length === 1 ? top[0][0] : -1;
    if (top.length > 1 && best >= enough) { const twins = spots(A).filter(s => s[1] === spots(A).find(x => x[0] === a0)[1]); if (twins.length === top.length) spot = top[twins.findIndex(s => s[0] === a0)][0]; }
    // Something new goes next to the same words, not only next to the same tags: two buttons may look alike and be in different places.
    if (spot >= 0 && loose) { const mine = [near(A, a0 - 1, -1), near(A, a1, 1)], there = [near(O, spot - 1, -1), near(O, spot + gone.length, 1)], all = mine.flat().length, same = mine.flatMap((l, s) => l.filter((t, k) => there[s][k] === t)).length; if (all && same < all / 2) spot = -1; }
    if (spot < 0) { left.push(b.slice(b0, b1).join("").trim() || a.slice(a0, a1).join("").trim()); continue; }
    // A tag keeps the measures it has in the other version, unless they are what changed.
    places.push([spot, gone.length, b.slice(b0, b1).map((t, k) => { const was = a[a0 + k], mine = o[spot + k], s = /\sstyle="[^"]*"/i; return b1 - b0 === a1 - a0 && was && mine && was.match(s)?.[0] === t.match(s)?.[0] && t.match(s) ? t.replace(s, () => mine.match(s)?.[0] || "") : t; })]);
  }
  for (const [i, n, add] of places.sort((x, y) => y[0] - x[0])) o.splice(i, n, ...add); return { text: o.join(""), made: places.length, left };
}
// Forgets change n: what it added goes, and what it took away comes back.
export const forget = (list, n) => list.filter(p => p[1] !== n).map(([t, by, gone, ...when]) => [t, by, gone === n ? 0 : gone, ...when]);

// Which changes only make sense with another one: they rewrite its text or were written inside it.
export function needs(lists) {
  const out = {}, add = (a, b) => { if (a && b && a !== b) (out[a] ||= new Set()).add(b); };
  for (const list of lists) {
    for (const [, by, gone] of list) add(gone, by);
    const live = list.filter(p => !p[2]), alone = l => { const t = l.map(p => p[0]).join("").trim(); return /^<(style|script)\b[\s\S]*<\/\1>$/i.test(t); }; // a whole block of style or code holds by itself
    for (let i = 0; i < live.length;) { let j = i; while (j < live.length && live[j][1] === live[i][1]) j++; const n = live[i][1], before = live[i - 1]?.[1]; // Something put around what was already there does not hold it up: it can go, and what was inside stays.
      const around = Math.max(live[i - 1]?.[3] || 0, live[j]?.[3] || 0), inside = Math.max(...live.slice(i, j).map(p => p[3] || 0)); if (n && before && before === live[j]?.[1] && !(around && inside < around) && !alone(live.slice(i, j))) add(n, before); i = j; }
  }
  // What a needed change needs is needed too.
  for (let again = true; again;) { again = false; for (const s of Object.values(out)) for (const k of [...s]) for (const m of out[k] || []) if (!s.has(m)) { s.add(m); again = true; } }
  return Object.fromEntries(Object.entries(out).map(([k, s]) => [k, [...s].filter(x => x !== +k).sort((a, b) => a - b)]));
}

// What differs between two lists, as [from, to, from, to]. The pieces that appear only once in both hold the rest in place:
// otherwise, a new block would borrow the "}" of its neighbour, and the two could not be told apart later.
function diff(a, b) {
  const out = [], once = (l, from, to) => { const m = new Map(); for (let i = from; i < to; i++) m.set(l[i], m.has(l[i]) ? -1 : i); return m; };
  const part = (a0, a1, b0, b1) => {
    while (a0 < a1 && b0 < b1 && a[a0] === b[b0]) { a0++; b0++; } while (a0 < a1 && b0 < b1 && a[a1 - 1] === b[b1 - 1]) { a1--; b1--; }
    if (a0 === a1 && b0 === b1) return; const plain = () => out.push(...shortest(a.slice(a0, a1), b.slice(b0, b1)).map(([p, q, r, s]) => [p + a0, q + a0, r + b0, s + b0])); if (a0 === a1 || b0 === b1) return plain();
    const y = once(b, b0, b1), pairs = [...once(a, a0, a1)].filter(([t, i]) => i >= 0 && t.trim() && y.get(t) >= 0).map(([t, i]) => [i, y.get(t)]).sort((p, q) => p[0] - q[0]); if (!pairs.length) return plain();
    // The longest run of them that keeps the order.
    const ends = [], back = []; pairs.forEach(([, v], i) => { let lo = 0, hi = ends.length; while (lo < hi) { const m = (lo + hi) >> 1; if (pairs[ends[m]][1] < v) lo = m + 1; else hi = m; } back[i] = lo ? ends[lo - 1] : -1; ends[lo] = i; });
    const keep = []; for (let i = ends.at(-1); i >= 0; i = back[i]) keep.unshift(pairs[i]); let p = a0, q = b0; for (const [i, j] of keep) { if (i < p || j < q) continue; part(p, i, q, j); p = i + 1; q = j + 1; } part(p, a1, q, b1);
  };
  part(0, a.length, 0, b.length); return out.map(h => whole(h, a, b));
}
// The shortest way from one list to another (Myers). With too many differences, the middle is replaced whole.
function shortest(a, b) {
  let s = 0, e = 0; while (s < a.length && s < b.length && a[s] === b[s]) s++;
  while (e < a.length - s && e < b.length - s && a.at(-1 - e) === b.at(-1 - e)) e++;
  const A = a.slice(s, a.length - e), B = b.slice(s, b.length - e), N = A.length, M = B.length; if (!N && !M) return [];
  const max = Math.min(N + M, 3000), v = new Int32Array(2 * max + 3), o = max + 1, trace = []; let found = -1;
  for (let d = 0; d <= max && found < 0; d++) {
    trace.push(v.slice(o - d - 1, o + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[o + k - 1] < v[o + k + 1]) ? v[o + k + 1] : v[o + k - 1] + 1; while (x < N && x - k < M && A[x] === B[x - k]) x++;
      v[o + k] = x; if (x >= N && x - k >= M) { found = d; break; }
    }
  }
  if (found < 0) return [[s, s + N, s, s + M]];
  const steps = []; for (let d = found, x = N, y = M; d > 0; d--) {
    const t = trace[d], g = k => t[k + d + 1], k = x - y, down = k === -d || (k !== d && g(k - 1) < g(k + 1)), px = g(down ? k + 1 : k - 1), py = px - (down ? k + 1 : k - 1);
    steps.push(down ? [px, px, py, py + 1] : [px, px + 1, py, py]); x = px; y = py;
  }
  const hunks = []; for (const [x0, x1, y0, y1] of steps.reverse()) { const l = hunks.at(-1); if (l && l[1] === x0 && l[3] === y0) { l[1] = x1; l[3] = y1; } else hunks.push([x0, x1, y0, y1]); }
  return hunks.map(h => h.map(n => n + s));
}
// The same insertion can be read in several places. It is better to take <p>new</p> than new</p><p>: each change stays in one piece.
function whole([a0, a1, b0, b1], a, b) {
  const only = a0 === a1 ? b : b0 === b1 ? a : null; if (!only) return [a0, a1, b0, b1];
  const [i, j] = only === b ? [b0, b1] : [a0, a1], good = k => /^\s*<[a-z!]/i.test(only[i - k]) && /^(?:<\/|\s*$)|\/>$/.test(only[j - 1 - k]); if (good(0)) return [a0, a1, b0, b1];
  for (let k = 1; k <= 40 && a0 - k >= 0 && b0 - k >= 0 && only[i - k] === only[j - k]; k++) if (good(k)) return [a0 - k, a1 - k, b0 - k, b1 - k];
  return [a0, a1, b0, b1];
}
