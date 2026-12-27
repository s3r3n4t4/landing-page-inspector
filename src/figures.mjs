// The figures of the new texts have to come from somewhere: the page, the next step, or the person.
const CURRENCY = "US\\$|MX\\$|R\\$|[$€£]", UNIT = "€|usd|mxn|eur|pesos|euros|d[oó]lares|dollars|reais";
const FIGURE = new RegExp(`(?<![\\p{L}\\d.,])(${CURRENCY})?\\s?(\\d+(?:[.,]\\d+)*)(?:\\s?(%|(?:${UNIT})(?!\\p{L}))|([kKmMxX×])(?!\\p{L}))?(?![\\p{L}\\d]|[.,]\\d)`, "giu");
// 1,200 and 1.200 are the same figure; 4.9 and 4,9 too.
const value = s => /^\d{1,3}([.,]\d{3})+$/.test(s) ? Number(s.replace(/[.,]/g, "")) : Number(s.replace(/[.,](?=.*[.,])/g, "").replace(",", "."));
export const figures = text => [...String(text || "").matchAll(FIGURE)].map(m => {
  const [all, before, n, unit, size] = m, next = m.input.slice(m.index + all.length).match(/^[ -]\p{L}+/u)?.[0] || "";
  const v = value(n) * (/k/i.test(size || "") ? 1e3 : /m/i.test(size || "") ? 1e6 : 1), kind = unit === "%" ? "percent" : before || unit ? "money" : /[x×]/i.test(size || "") ? "times" : "number";
  return { shown: (all + (kind === "number" ? next : "")).trim(), value: v, kind }; // “30 days” says more than “30”
});
// A price needs a price behind it, and a percentage a percentage: “30 days” does not support “$30”.
export function unsourced(texts, source) {
  const known = new Set(figures(source).flatMap(f => [`${f.kind} ${f.value}`, `number ${f.value}`]));
  return [...new Set(texts.flatMap(t => figures(String(t).replace(/\[[^\]]*\]/g, " "))).filter(f => !known.has(`${f.kind} ${f.value}`)).map(f => f.shown))];
}
