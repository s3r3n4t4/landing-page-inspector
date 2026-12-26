// Lo que se comprueba pidiendo direcciones, sin abrir el navegador.
export const AGENTE = "landing-page-inspector/0.1";

export async function pedir(url, { idioma = "es", seguir = true, ms = 12000 } = {}) {
  try {
    const r = await fetch(url, { redirect: seguir ? "follow" : "manual", signal: AbortSignal.timeout(ms), headers: { "user-agent": AGENTE, "accept-language": idioma } });
    return { estado: r.status, url: r.url, tipo: r.headers.get("content-type") || "", cabeceras: r.headers, texto: () => r.text(), soltar: () => r.body?.cancel().catch(() => {}) };
  } catch (e) { return { estado: 0, url, tipo: "", cabeceras: new Headers(), error: e.cause?.code || e.name, texto: async () => "", soltar() {} }; }
}

// Pide y lee completo, con un segundo intento. estado 0 = no respondió: no es lo mismo que "no existe".
export async function pedirTexto(url, op) {
  for (let i = 0; i < 2; i++) { const r = await pedir(url, op); if (r.estado) try { return { ...r, cuerpo: await r.texto() }; } catch { /* se cortó a la mitad */ } }
  return { estado: 0, url, tipo: "", cabeceras: new Headers(), cuerpo: "" };
}

// robots.txt: gana la regla más larga; con empate, gana Allow. Un robot usa su grupo y, si no tiene, el de "*".
export function permitido(robots, agente, ruta) {
  const grupos = []; let g = null, enReglas = true;
  for (const linea of robots.split(/\r?\n/)) {
    const m = linea.replace(/#.*/, "").match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i); if (!m) continue;
    const campo = m[1].toLowerCase(), valor = m[2];
    if (campo === "user-agent") { if (enReglas) { g = { agentes: [], reglas: [] }; grupos.push(g); enReglas = false; } g.agentes.push(valor.toLowerCase()); }
    else if ((campo === "allow" || campo === "disallow") && g) { enReglas = true; if (valor) g.reglas.push([campo === "allow", valor]); }
  }
  const a = agente.toLowerCase(), propios = grupos.filter(x => x.agentes.includes(a)), usar = propios.length ? propios : grupos.filter(x => x.agentes.includes("*"));
  let mejor = [true, ""];
  for (const [si, patron] of usar.flatMap(x => x.reglas)) {
    const re = new RegExp("^" + patron.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\$(?!$)/g, "\\$"));
    if (re.test(ruta) && (patron.length > mejor[1].length || (patron.length === mejor[1].length && si))) mejor = [si, patron];
  }
  return mejor[0];
}

// Dominio de quien publica, aproximado: static.ejemplo.com y ejemplo.com son del mismo dueño.
export const duenio = host => { const p = host.split("."), n = p.length > 2 && /^(com|co|org|net|gob|gov|edu|ac)$/.test(p.at(-2)) && p.at(-1).length === 2 ? 3 : 2; return /^[\d.:[\]]+$/.test(host) ? host : p.slice(-n).join("."); };

// Nombre corto de un archivo, sin la parte de la dirección que suele llevar identificadores.
export function archivo(url) {
  try { let u = new URL(url); const dentro = u.pathname.includes("/_next/image") && u.searchParams.get("url"); if (dentro) u = new URL(dentro, u); const n = decodeURIComponent(u.pathname.split("/").pop()); return !n || n.includes("=") ? `una imagen de ${u.host}` : n.slice(0, 60); }
  catch { return String(url).split("?")[0].slice(0, 60); }
}

const CLAVES = [
  ["clave privada", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g], ["Anthropic", /\bsk-ant-[\w-]{20,}/g], ["OpenAI", /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}/g],
  ["Stripe", /\b[sr]k_live_[A-Za-z0-9]{16,}/g], ["GitHub", /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{40,})/g], ["AWS", /\bAKIA[0-9A-Z]{16}\b/g], ["Slack", /\bxox[abprs]-[\w-]{10,}/g], ["SendGrid", /\bSG\.[\w-]{16,}\.[\w-]{16,}/g],
];
// Nunca devuelve la clave completa: el informe se comparte.
export const buscarClaves = (texto, donde) => CLAVES.flatMap(([n, re]) => [...texto.matchAll(re)].map(m => `${n}: ${m[0].slice(0, 7)}… en ${donde}`));

const PRIVADOS = [["/.git/config", /\[core\]/], ["/.env", /^\s*[A-Z][A-Z0-9_]*\s*=/m], ["/.git/HEAD", /^ref: /], ["/wp-config.php.bak", /DB_PASSWORD/], ["/backup.sql", /(CREATE TABLE|INSERT INTO)/i], ["/dump.sql", /(CREATE TABLE|INSERT INTO)/i]];
export async function archivosPrivados(origen) {
  const r = await Promise.all(PRIVADOS.map(async ([ruta, es]) => { const p = await pedirTexto(origen + ruta); return p.estado === 200 && es.test(p.cuerpo.slice(0, 5000)) ? ruta : null; }));
  return r.filter(Boolean);
}

// Se saltan los enlaces de mensajería: llevan números de teléfono y no hace falta mandarlos a nadie.
export async function revisarEnlaces(enlaces, max = 60) {
  const lista = enlaces.filter(([u]) => /^https?:/.test(u) && !/\/\/(wa\.me|api\.whatsapp\.com|t\.me)\//.test(u)).map(([u, t]) => [u.split("#")[0], t]);
  const unicos = [...new Map(lista).entries()], cola = unicos.slice(0, max), res = [];
  await Promise.all(Array.from({ length: 6 }, async () => { while (cola.length) { const [url, texto] = cola.shift(); let r = await pedir(url); r.soltar(); if (!r.estado) { r = await pedir(url); r.soltar(); } res.push({ url, texto, estado: r.estado, error: r.error }); } }));
  return { total: res.length, sinRevisar: Math.max(0, unicos.length - max), rotos: res.filter(r => [404, 410].includes(r.estado) || /ENOTFOUND|ERR_TLS|CERT/.test(r.error || "")), dudosos: res.filter(r => ![404, 410].includes(r.estado) && !(r.estado >= 200 && r.estado < 400) && !/ENOTFOUND|ERR_TLS|CERT/.test(r.error || "")) };
}
