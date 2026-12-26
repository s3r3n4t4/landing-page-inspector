import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { medir } from "../src/medir.mjs"; import { evaluar } from "../src/evaluar.mjs";
export async function revisar(rutas) {
  const s = createServer((q, r) => { const x = rutas(`http://${q.headers.host}`)[q.url.split("?")[0]]; r.writeHead(x ? 200 : 404, { "content-type": x?.[0] || "text/plain" }); r.end(x?.[1] || "no"); });
  await new Promise(ok => s.listen(0, "127.0.0.1", ok));
  const dir = mkdtempSync(join(tmpdir(), "lr-test-"));
  try { return evaluar(await medir(`http://127.0.0.1:${s.address().port}/`, { dir, corridas: 1, propio: true })); } finally { s.closeAllConnections(); s.close(); rmSync(dir, { recursive: true, force: true }); }
}
