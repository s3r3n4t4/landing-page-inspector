// How often the measured points are right: invented pages with an answer key, written by an AI that did not see the rules.
//   node accuracy/measure.mjs                 every page, one at a time (about 8 minutes)
//   node accuracy/measure.mjs --only c        one group
//   node accuracy/measure.mjs --at 3          several at a time: faster, but the speed points stop being reliable
import { parseArgs } from "node:util";
import { inspect } from "../test/server.mjs";
const { values: o } = parseArgs({ options: { only: { type: "string", default: "abc" }, at: { type: "string", default: "1" } } });
const pages = []; for (const g of o.only) pages.push(...(await import(`./pages-${g}.mjs`)).default.map(p => ({ ...p, g })));
const queue = [...pages], total = {};
await Promise.all(Array.from({ length: +o.at }, async () => { for (let p; (p = queue.shift());) p.result = await inspect(p.routes).catch(e => ({ error: e.message })); }));
for (const { name, key, result, g } of pages) {
  const t = total[g] ||= { problems: 0, found: 0, right: 0, falseAlarms: 0, notMeasured: 0 };
  for (const [id, [expected, why]] of Object.entries(key)) {
    const got = result[id]?.status || "pending", flagged = got === "fail" || got === "improve"; let wrong = "";
    if (got === "pending") { t.notMeasured++; wrong = "not measured"; } else if (expected === "problem") { t.problems++; if (flagged) t.found++; else wrong = "missed"; } else { t.right++; if (flagged) { t.falseAlarms++; wrong = "false alarm"; } }
    if (wrong) console.log(`${name}, ${id}: ${wrong}\n  key:     ${why}\n  program: ${result[id]?.evidence || result.error}`);
  }
}
for (const [g, t] of Object.entries(total)) console.log(`Group ${g}: found ${t.found} of ${t.problems} problems; ${t.falseAlarms} false alarms in ${t.right} points without a problem${t.notMeasured ? `; ${t.notMeasured} not measured` : ""}.`);
