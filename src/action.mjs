// The main action: the same one on desktop and on mobile. Buttons that lead to the same place, or say the same, are one action.
const plain = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const place = (h, base) => { if (!h || h === "#" || /^javascript:/i.test(h)) return ""; try { const u = new URL(h, base), own = new URL(base); return u.origin + u.pathname.replace(/\/$/, "") === own.origin + own.pathname.replace(/\/$/, "") ? u.hash : u.host.replace(/^www\./, "") + u.pathname.replace(/\/$/, "") + (/^https?:/.test(u.protocol) ? "" : u.search); } catch { return h; } };
// What almost never is the main action, even when it looks like a button.
const SECONDARY = [[/\b(cookies?|accept all|aceptar todo|reject|rechazar)\b/, .05], [/\b(log ?in|sign in|iniciar sesion|ingresar|acceder|entrar)\b/, .1], [/\b(watch|tour|video|play|see how|mira como|ver como)\b/, .4]];

export function mainAction(desktop, mobile, requested = "") {
  const screens = { desktop, mobile }, actions = [];
  for (const [screen, r] of Object.entries(screens)) for (const b of r.buttons) {
    const to = place(b.href, r.url), text = plain(b.t); let a = actions.find(a => (to && a.places.has(to)) || a.texts.has(text));
    if (!a) actions.push(a = { places: new Set(), texts: new Set(), desktop: [], mobile: [] });
    if (to) a.places.add(to); a.texts.add(text); a[screen].push(b);
  }
  const visible = (b, r) => b.y + b.h <= r.H && b.x + b.w > 0 && b.x < r.W;
  // Large, solid and near the top weighs more. A card is not a button, so its size stops counting. A longer text makes a wider button, not a more important one: hence the root.
  const weight = (b, r) => Math.sqrt(Math.min(b.w * b.h, 18000)) * (b.h > 110 ? .2 : 1) * (b.solid ? 1 + Math.min(b.emphasis, 6) / 2 : 1) * (b.inNav ? .3 : 1) * (visible(b, r) ? 1 : .6) * SECONDARY.reduce((s, [re, k]) => re.test(plain(b.t)) ? s * k : s, 1);
  const heaviest = {}; for (const [s, r] of Object.entries(screens)) heaviest[s] = Math.max(1, ...r.buttons.filter(b => !b.fixed).map(b => weight(b, r)));
  // The main action is usually repeated along the page, and is often the one solid button of the menu.
  // Repeated means that it leads to the same place: “See details” under each product is a list, not one action.
  const repeats = (own, r) => { const n = {}; for (const b of own) { const k = place(b.href, r.url) || plain(b.t); n[k] = (n[k] || 0) + 1; } return Math.max(...Object.values(n)); };
  const total = a => Object.entries(screens).reduce((s, [k, r]) => { const own = a[k].filter(b => !b.fixed); return own.length ? s + Math.max(...own.map(b => weight(b, r))) / heaviest[k] * (1 + .3 * Math.min(repeats(own, r) - 1, 4)) : s; }, 0) + (a.desktop.some(b => b.inNav && b.solid && b.emphasis > 2 && !SECONDARY.some(([re]) => re.test(plain(b.t)))) ? .3 : 0);
  const wanted = plain(requested), order = actions.map(a => [total(a), a]).filter(([t, a]) => t > 0 || (wanted && a.mobile.length + a.desktop.length)).sort((x, y) => y[0] - x[0]);
  const chosen = wanted ? order.find(([, a]) => [...a.texts].some(t => t.includes(wanted))) : order[0];
  if (!chosen) return requested ? { missing: requested } : null;
  const view = k => { const own = [...chosen[1][k]].sort((a, b) => a.y - b.y), r = screens[k], seen = own.filter(b => visible(b, r)).sort((a, b) => weight(b, r) - weight(a, r))[0]; return own.length ? { t: (seen || own[0]).t, to: (seen || own[0]).href, at: (seen || own[0]).at, visible: !!seen, screens: own[0].y / r.H } : null; };
  const rival = order.find(x => x !== chosen);
  return { desktop: view("desktop"), mobile: view("mobile"), rival: !wanted && rival && rival[0] > chosen[0] * .8 ? (rival[1].desktop[0] || rival[1].mobile[0]).t : "" };
}

// Facts about the first screen, for whoever judges the page. They are not points: they help to judge attention and the offer.
export const PRICE = /(?:[$€£]|US\$|MX\$|R\$)\s?\d|\d[\d.,]*\s?(?:€|usd|mxn|eur|pesos|euros|dollars)\b/i;
const PROOF = /\b(?:customers?|clients?|clientes?|reviews?|rese[nñ]as|testimonials?|testimonios|trusted by|conf[ií]an en|companies use|empresas)\b|★/i;
export function firstScreenFacts(d) {
  return [["Phone", d.mobile], ["Desktop", d.desktop]].map(([name, r]) => {
    const f = r.fills, where = re => { const x = r.texts.filter(x => re.test(x.t) && x.y >= 0).sort((a, b) => a.y - b.y)[0]; return x ? `${x.y < r.H ? "on the first screen" : `${(x.y / r.H).toFixed(1)} screens down`} (“${x.t.slice(0, 60)}”)` : "not found"; };
    const main = d.main?.[name === "Phone" ? "mobile" : "desktop"], first = [...new Set(r.buttons.filter(b => b.y + b.h <= r.H && b.x < r.W && b.x + b.w > 0).map(b => b.t))];
    return `### ${name}\n- Space: ${Object.entries({ headline: "headline", media: "images or video", text: "other text", buttons: "buttons", menu: "menu", empty: "empty" }).map(([k, t]) => `${t} ${f[k]}%`).join(", ")}\n- Buttons in view: ${first.length ? `${first.length} (${first.map(t => `“${t}”`).join(", ")})` : "none"}\n- Main button: ${!main ? "not found" : main.visible ? "on the first screen" : `${main.screens.toFixed(1)} screens down`}\n- First amount of money: ${where(PRICE)}\n- First words about customers or reviews: ${where(PROOF)}\n- Page length: ${(r.height / r.H).toFixed(1)} screens`;
  }).join("\n");
}
