// The main action: the same one on desktop and on mobile. Buttons that lead to the same place, or say the same, are one action.
const plain = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const place = (h, base) => { if (!h || h === "#" || /^javascript:/i.test(h)) return ""; try { const u = new URL(h, base), own = new URL(base); return u.origin + u.pathname.replace(/\/$/, "") === own.origin + own.pathname.replace(/\/$/, "") ? u.hash : u.host.replace(/^www\./, "") + u.pathname.replace(/\/$/, "") + (/^https?:/.test(u.protocol) ? "" : u.search); } catch { return h; } };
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
  // Large, solid and near the top weighs more. A card is not a button, so its size stops counting.
  const weight = (b, r) => Math.min(b.w * b.h, 18000) * (b.h > 110 ? .2 : 1) * (b.solid ? 1 + Math.min(b.emphasis, 6) / 2 : 1) * (b.inNav ? .3 : 1) * (visible(b, r) ? 1 : .6) * SECONDARY.reduce((s, [re, k]) => re.test(plain(b.t)) ? s * k : s, 1);
  const heaviest = {}; for (const [s, r] of Object.entries(screens)) heaviest[s] = Math.max(1, ...r.buttons.filter(b => !b.fixed).map(b => weight(b, r)));
  // The main action is usually repeated along the page.
  const total = a => Object.entries(screens).reduce((s, [k, r]) => { const own = a[k].filter(b => !b.fixed); return own.length ? s + Math.max(...own.map(b => weight(b, r))) / heaviest[k] * (1 + .25 * Math.min(own.length - 1, 4)) : s; }, 0);
  const wanted = plain(requested), order = actions.map(a => [total(a), a]).filter(([t, a]) => t > 0 || (wanted && a.mobile.length + a.desktop.length)).sort((x, y) => y[0] - x[0]);
  const chosen = wanted ? order.find(([, a]) => [...a.texts].some(t => t.includes(wanted))) : order[0];
  if (!chosen) return requested ? { missing: requested } : null;
  const view = k => { const own = [...chosen[1][k]].sort((a, b) => a.y - b.y), r = screens[k], seen = own.filter(b => visible(b, r)).sort((a, b) => weight(b, r) - weight(a, r))[0]; return own.length ? { t: (seen || own[0]).t, visible: !!seen, screens: own[0].y / r.H } : null; };
  const rival = order.find(x => x !== chosen);
  return { desktop: view("desktop"), mobile: view("mobile"), rival: !wanted && rival && rival[0] > chosen[0] * .8 ? (rival[1].desktop[0] || rival[1].mobile[0]).t : "" };
}
