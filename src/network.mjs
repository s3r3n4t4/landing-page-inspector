// Checks made by requesting addresses, without opening the browser.
export const USER_AGENT = "landing-page-inspector/0.1";

export async function request(url, { language = "en", follow = true, ms = 12000 } = {}) {
  try {
    const r = await fetch(url, { redirect: follow ? "follow" : "manual", signal: AbortSignal.timeout(ms), headers: { "user-agent": USER_AGENT, "accept-language": language } });
    return { status: r.status, url: r.url, type: r.headers.get("content-type") || "", headers: r.headers, text: () => r.text(), release: () => r.body?.cancel().catch(() => {}) };
  } catch (e) { return { status: 0, url, type: "", headers: new Headers(), error: e.cause?.code || e.name, text: async () => "", release() {} }; }
}

// Requests and reads in full, with a second attempt. status 0 = no answer, which is not the same as "does not exist".
export async function requestText(url, op) {
  for (let i = 0; i < 2; i++) { const r = await request(url, op); if (r.status) try { return { ...r, body: await r.text() }; } catch { /* it was cut off halfway */ } }
  return { status: 0, url, type: "", headers: new Headers(), body: "" };
}

// robots.txt: the longest rule wins; on a tie, Allow wins. A robot uses its own group or, if it has none, the "*" group.
export function isAllowed(robots, agent, path) {
  const groups = []; let g = null, inRules = true;
  for (const line of robots.split(/\r?\n/)) {
    const m = line.replace(/#.*/, "").match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i); if (!m) continue;
    const field = m[1].toLowerCase(), value = m[2];
    if (field === "user-agent") { if (inRules) { g = { agents: [], rules: [] }; groups.push(g); inRules = false; } g.agents.push(value.toLowerCase()); }
    else if ((field === "allow" || field === "disallow") && g) { inRules = true; if (value) g.rules.push([field === "allow", value]); }
  }
  const a = agent.toLowerCase(), own = groups.filter(x => x.agents.includes(a)), use = own.length ? own : groups.filter(x => x.agents.includes("*"));
  let best = [true, ""];
  for (const [allow, pattern] of use.flatMap(x => x.rules)) {
    const re = new RegExp("^" + pattern.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\$(?!$)/g, "\\$"));
    if (re.test(path) && (pattern.length > best[1].length || (pattern.length === best[1].length && allow))) best = [allow, pattern];
  }
  return best[0];
}

// Approximate domain of whoever publishes: static.example.com and example.com have the same owner.
export const owner = host => { const p = host.split("."), n = p.length > 2 && /^(com|co|org|net|gob|gov|edu|ac)$/.test(p.at(-2)) && p.at(-1).length === 2 ? 3 : 2; return /^[\d.:[\]]+$/.test(host) ? host : p.slice(-n).join("."); };

// Short name of a file, without the part of the address that usually carries identifiers.
export function fileName(url) {
  try { let u = new URL(url); const inner = u.pathname.includes("/_next/image") && u.searchParams.get("url"); if (inner) u = new URL(inner, u); const n = decodeURIComponent(u.pathname).split("/").pop(); return !n || n.includes("=") ? `an image from ${u.host}` : n.slice(0, 60); }
  catch { return String(url).split("?")[0].slice(0, 60); }
}

const KEYS = [
  ["private key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g], ["Anthropic", /\bsk-ant-[\w-]{20,}/g], ["OpenAI", /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}/g],
  ["Stripe", /\b[sr]k_live_[A-Za-z0-9]{16,}/g], ["GitHub", /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{40,})/g], ["AWS", /\bAKIA[0-9A-Z]{16}\b/g], ["Slack", /\bxox[abprs]-[\w-]{10,}/g], ["SendGrid", /\bSG\.[\w-]{16,}\.[\w-]{16,}/g],
];
// Never returns the full key: reports get shared.
export const findKeys = (text, where) => KEYS.flatMap(([n, re]) => [...text.matchAll(re)].map(m => `${n}: ${m[0].slice(0, 7)}… in ${where}`));

const PRIVATE_FILES = [["/.git/config", /\[core\]/], ["/.env", /^\s*[A-Z][A-Z0-9_]*\s*=/m], ["/.git/HEAD", /^ref: /], ["/wp-config.php.bak", /DB_PASSWORD/], ["/backup.sql", /(CREATE TABLE|INSERT INTO)/i], ["/dump.sql", /(CREATE TABLE|INSERT INTO)/i]];
export async function findPrivateFiles(origin) {
  const r = await Promise.all(PRIVATE_FILES.map(async ([path, looks]) => { const p = await requestText(origin + path); return p.status === 200 && looks.test(p.body.slice(0, 5000)) ? path : null; }));
  return r.filter(Boolean);
}

// Messaging links are skipped: they carry phone numbers and there is no need to send them to anyone.
export async function checkLinks(links, max = 60) {
  const list = links.filter(([u]) => /^https?:/.test(u) && !/\/\/(wa\.me|api\.whatsapp\.com|t\.me)\//.test(u)).map(([u, t]) => [u.split("#")[0], t]);
  const unique = [...new Map(list).entries()], queue = unique.slice(0, max), res = [];
  await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) { const [url, text] = queue.shift(); let r = await request(url); r.release(); if (!r.status) { r = await request(url); r.release(); } res.push({ url, text, status: r.status, error: r.error }); } }));
  return { total: res.length, unchecked: Math.max(0, unique.length - max), broken: res.filter(r => [404, 410].includes(r.status) || /ENOTFOUND|ERR_TLS|CERT/.test(r.error || "")), uncertain: res.filter(r => ![404, 410].includes(r.status) && !(r.status >= 200 && r.status < 400) && !/ENOTFOUND|ERR_TLS|CERT/.test(r.error || "")) };
}
