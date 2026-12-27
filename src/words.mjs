// What a text is worth: having a title, a description of an image or a form is not enough if it says nothing.
const plain = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const wordsOf = t => plain(t).match(/[\p{L}\p{N}]+/gu) || [];

// The language of a long text, by its most common short words. "" when it is not clear.
const COMMON = {
  en: "the and of to for you your with is are we our from that this it on in", es: "el la los las que de y en un una por con para tu su es del se lo no", pt: "o os as que de e em um uma por com para seu sua voce nao do da no na",
  fr: "le la les que de et en un une pour avec vous votre est des du nous sur dans ce", de: "der die das und ist mit fur sie ihr ein eine von zu im den auf nicht wir wie auch", it: "il lo gli che di e in un una per con il tuo della non sono del nel piu si",
};
export function languageOf(text) {
  const all = wordsOf(text); if (all.length < 80) return "";
  const [a, b] = Object.entries(COMMON).map(([k, v]) => { const s = new Set(v.split(" ")); return [k, all.filter(w => s.has(w)).length / all.length]; }).sort((x, y) => y[1] - x[1]);
  return a[1] >= .12 && a[1] >= b[1] * 1.25 ? a[0] : "";
}
export const LANGUAGES = { en: "English", es: "Spanish", pt: "Portuguese", fr: "French", de: "German", it: "Italian" };

// Words of a title that say nothing about the offer. The name of the brand does not count either.
const EMPTY = new Set("home homepage page website site web welcome official index untitled document landing new main start company online inicio pagina principal sitio bienvenido bienvenidos bienvenida bienvenidas oficial nuestra nuestro nueva nuevo documento sin titulo empresa portada the and our your you for with best a an of to in is we us de la el los las y en al del un una para por con tu su mi my it at on".split(" "));
export function saysNothing(title, names) {
  const brand = new Set(names.flatMap(wordsOf)), rest = wordsOf(title).filter(w => !EMPTY.has(w) && !/^\d+$/.test(w) && w.length > 1);
  return !rest.some(w => !brand.has(w));
}

export const emptyDescription = t => /\bthis is (the|our) (home ?page|web ?site|official)|\bhere you (will|can) find (all |more )?(the )?(information|everything)|^\W*welcome to (our|the) (official )?(home ?page|web ?site|site)|\besta es (la|nuestra) (pagina|web)|\baqui (encontraras|encontrara|podras encontrar) (toda )?(la )?(informacion|todo)|^\W*bienvenid[oa]s? a (nuestr[oa]|la|el) (pagina|sitio|web)|^\W*(just another wordpress site|lorem ipsum|description|descripcion)\b/.test(plain(t));

// The text of an image that only says that it is an image, or repeats the name of the file.
export const emptyAlt = alt => { const t = plain(alt).trim(); return !!t && (/^(the |una? |an? )?(images?|imagen(es)?|img|pictures?|pics?|photos?|fotos?|fotografia|graphics?|graficos?|icons?|iconos?|banner|screenshot|captura|placeholder|untitled|alt( text)?|texto alternativo|dsc|hero)[\s_#.-]*\d*$/.test(t) || /^\S+\.(jpe?g|png|webp|gif|svg|avif)$/.test(t) || /^(img|dsc|image|screenshot)[_-]?\d+/.test(t)); };

// The keyboard that a field needs, by its name or by what its label says.
const TYPED = /^(text|number|search|url)$/;
export const wrongKeyboard = f => TYPED.test(f.type) && ((/mail|correo/i.test(f.name) || /\b(e-?mail|correo( electr[oó]nico)?)\b/i.test(f.says || "")) ? f.mode !== "email" : (/tel|phone|cel/i.test(f.name) || /\b(phone|tel[eé]fono|m[oó]vil|celular|whatsapp)\b/i.test(f.says || "")) && !/^(tel|numeric)$/.test(f.mode || ""));
export const personal = f => /^(email|tel)$/.test(f.type) || (!/^(search|checkbox|radio)$/.test(f.type) && (/mail|correo|nombre|name|tel/i.test(f.name) || /\b(e-?mail|correo|name|nombre|phone|tel[eé]fono|address|direcci[oó]n|dni|passport|pasaporte)\b/i.test(f.says || "")));
// One form at a time: the newsletter at the bottom does not make the booking form longer. The options of one question are one field, and a search box is not a form.
export function longestForm(fields) {
  const forms = new Map(); for (const f of fields) if (f.type !== "search") { const k = f.form ?? -1; forms.set(k, [...(forms.get(k) || []), f]); }
  return [...forms.values()].map(a => a.filter((f, i) => f.type !== "radio" || a.findIndex(o => o.type === "radio" && o.name === f.name) === i)).sort((a, b) => b.length - a.length)[0] || [];
}

// What search engines need to know in order to use each kind of data. Any other kind needs at least a name.
const NEEDS = { Event: ["name", "startDate", "location"], Article: ["headline"], NewsArticle: ["headline"], BlogPosting: ["headline"], FAQPage: ["mainEntity"], HowTo: ["name", "step"], Review: ["itemReviewed", "reviewRating"], BreadcrumbList: ["itemListElement"], ItemList: ["itemListElement"], JobPosting: ["title", "datePosted"], VideoObject: ["name", "thumbnailUrl", "uploadDate"], Recipe: ["name", "image"] };
const LOOSE = /^(WebPage|WebSite|ImageObject|SearchAction|CollectionPage|ContactPage|AboutPage|ProfilePage)$/;
export const missingData = items => items.flatMap(x => { const t = [x["@type"] || []].flat()[0]; if (!t || (Object.keys(x).length <= 2 && x["@id"])) return []; const m = (NEEDS[t] || (LOOSE.test(t) ? [] : ["name"])).filter(k => x[k] === undefined || x[k] === null || x[k] === "" || (Array.isArray(x[k]) && !x[k].length)); return m.length ? [`${t} has no ${m.join(", ").replace(/, ([^,]*)$/, " or $1")}`] : []; });
