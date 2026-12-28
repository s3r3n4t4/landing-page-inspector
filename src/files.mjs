// Files of the copy: which ones are copied, how they are read and a small server to open them on this computer only.
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, resolve, sep } from "node:path";
const SKIP = /^(node_modules|\.git|\.next|\.nuxt|\.output|\.astro|\.svelte-kit|\.turbo|\.cache|\.parcel-cache|\.vercel|\.netlify|\.wrangler|\.idea|\.vscode|\.DS_Store)$/;
// Keys and passwords are never copied.
const PRIVATE = /^(\.env(?!\.(example|sample|template)$).*|.*\.(pem|key|p12|pfx)|id_(rsa|ed25519|ecdsa)|\.npmrc|\.netrc)$/i;
const git = (dir, args, input) => { try { return execFileSync("git", ["-C", dir, ...args], { input, maxBuffer: 1 << 28, stdio: ["pipe", "pipe", "ignore"] }).toString("utf8").split("\0").filter(Boolean); } catch (e) { return e.status === 1 ? [] : null; } };
const parts = f => f.split("/");

// Every file of a folder, with "/" in its path. With git, only what the project itself keeps; "left" is what stays out because it may hold keys.
export function list(dir, { avoid } = {}) {
  const out = [], left = [], tracked = git(dir, ["ls-files", "-coz", "--exclude-standard", "--deduplicate"]);
  const take = f => { if (parts(f).some(p => SKIP.test(p)) || (avoid && resolve(dir, f).startsWith(avoid + sep))) return; (PRIVATE.test(parts(f).at(-1)) ? left : out).push(f); };
  if (tracked?.length) for (const f of tracked) { if (existsSync(join(dir, f)) && statSync(join(dir, f)).isFile()) take(f); }
  else walk(dir, take, avoid);
  return { files: out.sort(), left };
}
function walk(dir, take, avoid, at = "") {
  for (const e of readdirSync(join(dir, at), { withFileTypes: true })) { const f = at ? `${at}/${e.name}` : e.name; if (SKIP.test(e.name) || (avoid && resolve(dir, f) === avoid)) continue; if (e.isDirectory()) walk(dir, take, avoid, f); else if (e.isFile()) take(f); }
}
export const inside = dir => { const out = []; walk(dir, f => { if (!PRIVATE.test(parts(f).at(-1))) out.push(f); }); return out.sort(); };
// What the project ignores, such as the result of a build, is not a change.
export const ignored = (source, files) => new Set(files.length && source ? git(source, ["check-ignore", "--no-index", "-z", "--stdin"], files.join("\0")) || [] : []);
export function copy(from, to, files) {
  const size = files.reduce((s, f) => s + statSync(join(from, f)).size, 0); if (files.length > 20000 || size > 5e8) throw new Error(`the project has ${files.length} files and ${Math.round(size / 1e6)} MB, too much for a copy. Give --source the folder of the site alone`);
  for (const f of files) { mkdirSync(dirname(join(to, f)), { recursive: true }); cpSync(join(from, f), join(to, f)); }
}
// The text of a file, or null if it is something else, such as an image.
export const textOf = b => { const t = b.toString("utf8"); return t.includes("\0") || !Buffer.from(t, "utf8").equals(b) ? null : t; };

const TYPE = { ".html": "text/html; charset=utf-8", ".htm": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif", ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf", ".mp4": "video/mp4", ".webm": "video/webm", ".pdf": "application/pdf", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml" };
// "phone" is the page that phones get, if it is another one.
export async function serve(root, phone) {
  root = resolve(root); const s = createServer((q, r) => {
    let f; try { f = resolve(root, "." + decodeURIComponent(q.url.split(/[?#]/)[0])); } catch { f = ""; }
    if (f === root || f.startsWith(root + sep)) { if (existsSync(f) && statSync(f).isDirectory()) f = join(f, "index.html"); if (phone && f === join(root, "index.html") && /Mobile/.test(q.headers["user-agent"] || "")) f = join(root, phone); if (!existsSync(f) && existsSync(f + ".html")) f += ".html"; if (existsSync(f) && statSync(f).isFile()) { r.writeHead(200, { "content-type": TYPE[extname(f).toLowerCase()] || "application/octet-stream" }); r.end(readFileSync(f)); return; } }
    r.writeHead(404, { "content-type": "text/plain" }); r.end("Not found");
  });
  await new Promise((ok, no) => { s.once("error", no); s.listen(0, "127.0.0.1", ok); });
  return { url: `http://127.0.0.1:${s.address().port}/`, close: () => { s.closeAllConnections(); s.close(); } };
}
