// Words that nobody says and that every machine writes. In a new text they take the place of a fact. If the page already talks like that, they are its own.
const TELLS = [
  /\b(?:elevate|unlock|unleash|empower|supercharge|turbocharge|reimagin(?:e|ed)|revolutioni[sz]e|game.chang(?:er|ing)|cutting.edge|state.of.the.art|world.class|best.in.class|next.level|seamless(?:ly)?|effortless(?:ly)?|frictionless)\b/i,
  /\b(?:to the next level|say goodbye to|look no further|one.stop shop|at your fingertips|in today['’]s|it['’]s not just|more than just|whether you['’]re|the future of)\b/i,
  /(?<!\p{L})(?:desbloque(?:a|e|ie)|revolucion(?:a|e|ario|aria)|potencia tu|impulsa tu|transforma tu|de vanguardia|de última generación|sin fricciones|sem esforço)(?!\p{L})/iu,
  /(?<!\p{L})(?:al siguiente nivel|al próximo nivel|ao próximo nível|di adiós a|diga adeus a|al alcance de tu mano|no es solo|más que un simple|el futuro de|o futuro d[oa]|experiencia única|descubre el poder)(?!\p{L})/iu,
];
export function machine(changes, said = "") {
  const own = said.toLowerCase(), out = []; for (const c of changes) for (const t of c.texts || []) {
    if (t.source) continue; const found = TELLS.map(r => t.after.match(r)?.[0]).filter(w => w && !own.includes(w.toLowerCase())); if (/—/.test(t.after) && !/—/.test(said)) found.push("—");
    if (found.length) out.push(`${found.map(w => `“${w}”`).join(", ")} in “${t.after.length > 60 ? t.after.slice(0, 57) + "…" : t.after}” sounds like a machine: ${c.title}. Say it with a fact of the page, or with the words that this brand uses.`);
  } return out;
}
