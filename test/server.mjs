import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { measure } from "../src/measure.mjs"; import { evaluate } from "../src/evaluate.mjs";
export async function inspect(routes) {
  const s = createServer((q, r) => { const x = routes(`http://${q.headers.host}`)[q.url.split("?")[0]]; r.writeHead(x ? 200 : 404, { "content-type": x?.[0] || "text/plain" }); r.end(x?.[1] || "no"); });
  await new Promise(ok => s.listen(0, "127.0.0.1", ok));
  const dir = mkdtempSync(join(tmpdir(), "lpi-test-"));
  try { return evaluate(await measure(`http://127.0.0.1:${s.address().port}/`, { dir, runs: 1, mine: true })); } finally { s.closeAllConnections(); s.close(); rmSync(dir, { recursive: true, force: true }); }
}
