// Five invented landing pages with a known answer key. No dependencies.
import { deflateSync } from "node:zlib";

/* ---------- small raster helper: builds PNG buffers in code ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const o = Buffer.alloc(12 + data.length); o.writeUInt32BE(data.length, 0); o.write(type, 4, "latin1"); data.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + data.length)), 8 + data.length); return o; };
const cache = new Map();
function png(name, w, h, paint, level = 6) {
  if (cache.has(name)) return cache.get(name);
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0, p = 0; y < h; y++) { p++; for (let x = 0; x < w; x++) { const c = paint(x / w, y / h, x, y); raw[p++] = c[0]; raw[p++] = c[1]; raw[p++] = c[2]; } }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  const out = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw, { level })), chunk("IEND", Buffer.alloc(0))]);
  cache.set(name, out); return out;
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const inBox = (u, v, x0, y0, x1, y1) => u >= x0 && u <= x1 && v >= y0 && v <= y1;

/* ---------- shared pieces ---------- */
const HTML = "text/html; charset=utf-8", CSS = "text/css; charset=utf-8", JS = "text/javascript; charset=utf-8", SVG = "image/svg+xml", PNG = "image/png", TXT = "text/plain; charset=utf-8", XML = "application/xml; charset=utf-8", JSONT = "application/json";
const UMAMI = `(function(){var s=document.currentScript;var id=s&&s.getAttribute("data-website-id");
function send(){fetch("/api/send",{method:"POST",headers:{"Content-Type":"application/json"},keepalive:true,body:JSON.stringify({type:"event",payload:{website:id,url:location.pathname,title:document.title,language:navigator.language}})}).catch(function(){});}
if(document.readyState==="complete")send();else addEventListener("load",send);})();`;
const measured = { "/umami.js": [JS, UMAMI], "/api/send": [JSONT, "{}"] };
const robots = o => [TXT, `User-agent: *\nAllow: /\n\nSitemap: ${o}/sitemap.xml\n`];
const sitemap = (o, paths) => [XML, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `  <url><loc>${o}${p}</loc><lastmod>2026-11-18</lastmod></url>`).join("\n")}\n</urlset>\n`];
const icon = (bg, fg, letter) => [SVG, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${bg}"/><text x="32" y="45" font-family="Georgia,serif" font-size="38" font-weight="700" text-anchor="middle" fill="${fg}">${letter}</text></svg>`];
// plain secondary page (privacy, blog, thanks...) so that links lead somewhere real
const sub = (o, path, lang, brand, title, desc, body, back) => [HTML, `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | ${brand}</title><meta name="description" content="${desc}"><link rel="canonical" href="${o}${path}"><link rel="icon" href="/icon.svg" type="image/svg+xml">
<style>body{margin:0 auto;max-width:36rem;padding:2.5rem 1.25rem;font:1.0625rem/1.6 system-ui,sans-serif;color:#222;background:#fff}h1{font-size:2rem;line-height:1.2}h2{font-size:1.25rem}a{color:#0b4f8a;display:inline-block;padding:.6rem 0}</style></head>
<body><main><h1>${title}</h1>${body}<p><a href="/">${back}</a></p></main></body></html>`];
const ok = r => ["ok", r], bad = r => ["problem", r], na = r => ["na", r];

/* =====================================================================
   1. Fernhill Piano Tuning: well made, English, small service
   ===================================================================== */
const pianoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 520"><rect width="640" height="520" fill="#e9dfcc"/><rect y="400" width="640" height="120" fill="#c9b48f"/><rect x="40" y="40" width="130" height="190" fill="#f7f2e6" stroke="#8b7650" stroke-width="8"/><path d="M105 44v182M44 135h122" stroke="#8b7650" stroke-width="5"/><rect x="120" y="150" width="420" height="270" rx="6" fill="#4a2c1d"/><rect x="104" y="136" width="452" height="22" rx="4" fill="#5e3a27"/><rect x="146" y="176" width="368" height="84" rx="4" fill="#3b2216"/><g stroke="#d8b26a" stroke-width="2">${Array.from({ length: 30 }, (_, i) => `<path d="M${158 + i * 12} 182v72"/>`).join("")}</g><rect x="104" y="276" width="452" height="54" rx="4" fill="#5e3a27"/><rect x="128" y="284" width="404" height="34" fill="#fbf8f0"/><g fill="#1d1512">${Array.from({ length: 28 }, (_, i) => i % 7 === 2 || i % 7 === 6 ? "" : `<rect x="${138 + i * 14.4}" y="284" width="8" height="20"/>`).join("")}</g><rect x="118" y="330" width="22" height="96" fill="#3b2216"/><rect x="520" y="330" width="22" height="96" fill="#3b2216"/><path d="M300 420h20v14h-20zM336 420h20v14h-20z" fill="#d8b26a"/><circle cx="470" cy="112" r="24" fill="#2f5d50"/><path d="M452 136h36l-6-20h-24z" fill="#b5573a"/><rect x="230" y="104" width="86" height="32" fill="#2f5d50"/><rect x="238" y="96" width="70" height="8" fill="#b5573a"/></svg>`;
const ruthSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#2f5d50"/><path d="M60 400c8-92 62-132 140-132s132 40 140 132z" fill="#e8d9b8"/><path d="M160 262h80v40c-20 22-60 22-80 0z" fill="#d79f7c"/><ellipse cx="200" cy="184" rx="68" ry="82" fill="#e6b391"/><path d="M126 190c-10-92 40-122 78-120 50 2 82 40 70 122-14-44-40-62-74-66-34 4-60 22-74 64z" fill="#6b6460"/><g fill="none" stroke="#2b2420" stroke-width="5"><circle cx="172" cy="190" r="18"/><circle cx="228" cy="190" r="18"/><path d="M190 190h20M178 230c14 12 30 12 44 0"/></g></svg>`;
const page1 = {
  name: "piano-tuning",
  routes: o => ({
    "/": [HTML, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Piano Tuning in Burlington, VT | Fernhill Piano Tuning</title>
<meta name="description" content="Home piano tuning in Burlington and Chittenden County for $145, travel included. Pick a day, get a reply within one working day, pay after the visit.">
<link rel="canonical" href="${o}/">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:title" content="Piano tuning at your home in Burlington, Vermont">
<meta property="og:description" content="$145 with travel included. Reply within one working day.">
<meta property="og:url" content="${o}/">
<meta property="og:image" content="${o}/share.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Upright piano keys in warm colours">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "LocalBusiness", name: "Fernhill Piano Tuning", url: `${o}/`, image: `${o}/share.png`, telephone: "+1-802-555-0136", email: "ruth@fernhillpiano.example", priceRange: "$145-$320", address: { "@type": "PostalAddress", streetAddress: "18 Fernhill Road", addressLocality: "Burlington", addressRegion: "VT", postalCode: "05401", addressCountry: "US" }, areaServed: "Chittenden County, Vermont", openingHours: "Mo-Fr 08:30-17:30" })}</script>
<script defer src="/umami.js" data-website-id="6f1d0f52-0000-4000-8000-000000000001"></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="wrap top">
  <a class="brand" href="/">Fernhill Piano Tuning</a>
  <nav aria-label="Main"><a href="#prices">Prices</a><a href="#visit">Your visit</a><a href="#book">Book</a></nav>
</header>
<main id="main">
<section class="wrap hero">
  <div>
    <h1>Your piano, back in tune at home</h1>
    <p class="lead">Ruth Amsel tunes uprights and grands across Burlington and Chittenden County. A visit takes about 90 minutes and costs $145, travel included.</p>
    <a class="btn" href="#book">Request a visit</a>
  </div>
  <img src="/piano.svg" width="640" height="520" alt="Upright piano with its front panel open, showing the strings, in a bright living room">
</section>

<section class="band" aria-labelledby="inc">
  <div class="wrap">
    <h2 id="inc">What a tuning includes</h2>
    <ul class="three">
      <li><h3>Full tuning</h3><p>All 88 notes set to concert pitch, A at 440 Hz, by ear and checked with a meter.</p></li>
      <li><h3>Small repairs</h3><p>Sticking keys, squeaky pedals and loose hinges are fixed on the spot at no extra cost.</p></li>
      <li><h3>Written report</h3><p>You get a one page note on the state of the hammers, strings and soundboard.</p></li>
    </ul>
  </div>
</section>

<section class="wrap" id="prices">
  <h2>Prices</h2>
  <p>You pay after the visit, by card, check or cash.</p>
  <dl class="prices">
    <div><dt>Standard tuning</dt><dd>$145</dd></div>
    <div><dt>Pitch raise, for pianos not tuned in three years or more</dt><dd>$210</dd></div>
    <div><dt>Two pianos at the same address</dt><dd>$250</dd></div>
    <div><dt>Buying advice, one hour at the seller’s home</dt><dd>$95</dd></div>
  </dl>
</section>

<section class="wrap" id="visit">
  <h2>How your visit goes</h2>
  <ol class="three steps">
    <li><h3>You ask for a day</h3><p>Send the form or call. Ruth replies within one working day with two or three times.</p></li>
    <li><h3>Ruth tunes the piano</h3><p>Please keep the room quiet for about 90 minutes. Pets and children can stay next door.</p></li>
    <li><h3>You play it</h3><p>Try your favorite pieces before Ruth leaves. If a note drifts within 30 days, she comes back free.</p></li>
  </ol>
</section>

<section class="band" aria-labelledby="rev">
  <div class="wrap">
    <h2 id="rev">What customers say</h2>
    <div class="two">
      <figure><blockquote><p>Our 1962 Baldwin had not been touched in ten years. Ruth explained the pitch raise before starting, and the price did not change.</p></blockquote><figcaption>Marta Ellison, Winooski</figcaption></figure>
      <figure><blockquote><p>I teach twelve students a week. Ruth has looked after both studio pianos since 2019 and has never missed a date.</p></blockquote><figcaption>Owen Tran, piano teacher, Burlington</figcaption></figure>
    </div>
  </div>
</section>

<section class="wrap about" aria-labelledby="abo">
  <img src="/ruth.svg" width="400" height="400" loading="lazy" alt="Portrait of Ruth Amsel, piano tuner, with grey hair and round glasses">
  <div>
    <h2 id="abo">About Ruth</h2>
    <p>Ruth trained at a piano factory in Boston and has worked on her own in Vermont since 2008.</p>
    <p>She tunes around 400 pianos a year, from first uprights to the concert grand at the Fernhill Arts Center.</p>
  </div>
</section>

<section class="band" id="book">
  <div class="wrap two">
    <div>
      <h2>Request a visit</h2>
      <p>Tell Ruth where the piano is. She replies within one working day.</p>
      <p>Prefer to talk? Call or write:</p>
      <p><a href="tel:+18025550136">802 555 0136</a><br><a href="mailto:ruth@fernhillpiano.example">ruth@fernhillpiano.example</a></p>
      <address>18 Fernhill Road, Burlington, VT 05401</address>
    </div>
    <form action="/thanks" method="post">
      <label for="name">Your name</label><input id="name" name="name" autocomplete="name" required>
      <label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required>
      <label for="msg">Town, type of piano and good days for you</label><textarea id="msg" name="message" rows="4" required></textarea>
      <button class="btn" type="submit">Request a visit</button>
      <p class="small">Your details are only used to arrange the visit and are deleted after 12 months.<br><a href="/privacy">Read the privacy notice</a></p>
    </form>
  </div>
</section>
</main>
<footer class="wrap small foot">
  <p>© 2026 Fernhill Piano Tuning. Monday to Friday, 8:30 to 17:30.</p>
  <p><a href="/privacy">Privacy notice</a></p>
</footer>
</body>
</html>`],
    "/style.css": [CSS, `*{box-sizing:border-box}
html{scroll-padding-top:1rem}
body{margin:0;background:#fffdf8;color:#2b2420;font:1.0625rem/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;overflow-wrap:break-word}
h1,h2,h3{font-family:Georgia,"Times New Roman",serif;line-height:1.15;margin:0 0 1rem;font-weight:700}
.hero>*,.three>*,.two>*,.about>*,form>*{min-width:0}
h1,h2,h3{overflow-wrap:anywhere}h1{font-size:3.25rem;letter-spacing:-.01em}h2{font-size:2rem}h3{font-size:1.25rem;margin-bottom:.4rem}
p{margin:0 0 1rem;max-width:34rem}
img{max-width:100%;height:auto;display:block;border-radius:10px}
a{color:#22564a;display:inline-block;max-width:100%;padding:.55rem 0;min-height:2.75rem}
:focus-visible{outline:3px solid #b5573a;outline-offset:3px}
.wrap{max-width:68rem;margin:0 auto;padding-left:1.25rem;padding-right:1.25rem}
section{padding-top:4.5rem;padding-bottom:4.5rem}
.band{background:#f3ecdc}
.skip{position:absolute;left:1rem;top:-6rem;background:#fff;padding:.75rem 1rem}.skip:focus{top:1rem}
.top{display:flex;flex-wrap:wrap;gap:.25rem 2rem;justify-content:space-between;align-items:center;padding-top:1rem;padding-bottom:.5rem}
.brand{font:700 1.25rem/1.4 Georgia,"Times New Roman",serif;text-decoration:none;color:#2b2420}
nav{display:flex;flex-wrap:wrap;gap:0 1.5rem}
.hero{display:grid;grid-template-columns:1fr 1fr;gap:3.5rem;align-items:center;padding-top:2.5rem}
.btn{display:inline-block;font:inherit;font-weight:600;background:#22564a;color:#fff;border:0;border-radius:8px;padding:.85rem 1.6rem;text-decoration:none;cursor:pointer}
.btn:hover{background:#173e35}
.three{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:2.5rem}
.two{display:grid;grid-template-columns:1fr 1fr;gap:3rem}
.prices{margin:1.5rem 0 0;max-width:44rem}.prices div{display:flex;justify-content:space-between;gap:1.5rem;border-top:1px solid #d9cdb4;padding:.9rem 0}.prices dt{max-width:30rem;min-width:0}.prices dd{margin:0;font-weight:700}
figure{margin:0}blockquote{margin:0 0 .5rem}figcaption{font-weight:600}
.about{display:grid;grid-template-columns:16rem 1fr;gap:3rem;align-items:center}
form{display:grid;gap:.5rem}label{font-weight:600;margin-top:.5rem}
input,textarea{font:inherit;color:inherit;width:100%;padding:.7rem .8rem;border:1px solid #7a6c58;border-radius:8px;background:#fff}
form .btn{margin-top:1rem;justify-self:start}
address{font-style:normal}
.small{font-size:.9375rem}
.foot{display:flex;flex-wrap:wrap;gap:0 2rem;justify-content:space-between;padding-top:2rem;padding-bottom:2rem}
@media(max-width:48em){h1{font-size:2.5rem}.hero,.three,.two,.about{grid-template-columns:1fr;gap:2rem}section{padding-top:3rem;padding-bottom:3rem}.hero{padding-top:1rem}.about img{max-width:min(14rem,100%)}}
`],
    "/piano.svg": [SVG, pianoSvg],
    "/ruth.svg": [SVG, ruthSvg],
    "/icon.svg": icon("#22564a", "#fffdf8", "F"),
    "/favicon.ico": [SVG, icon("#22564a", "#fffdf8", "F")[1]],
    "/share.png": [PNG, png("p1share", 1200, 630, (u, v) => { const k = Math.floor(u * 21), f = u * 21 - k, black = v < .72 && ![2, 6].includes(k % 7) && f > .68 || v < .72 && k > 0 && ![2, 6].includes((k - 1) % 7) && f < .32; return v < .16 ? mix([94, 58, 39], [59, 34, 22], v / .16) : black ? [29, 21, 18] : f < .015 ? [170, 158, 138] : mix([251, 248, 240], [226, 214, 190], v); })],
    "/thanks": sub(o, "/thanks", "en", "Fernhill Piano Tuning", "Thank you", "Your request has been sent to Ruth.", "<p>Your request is on its way. Ruth replies within one working day.</p>", "Back to the home page"),
    "/privacy": sub(o, "/privacy", "en", "Fernhill Piano Tuning", "Privacy notice", "How Fernhill Piano Tuning uses the details you send.", "<p>Fernhill Piano Tuning, 18 Fernhill Road, Burlington, is responsible for your data.</p><h2>What we keep</h2><p>Your name, email and message, only to arrange your visit. We delete them after 12 months.</p><h2>Visits to this site</h2><p>We count visits without cookies and without identifying you.</p><h2>Your rights</h2><p>Write to ruth@fernhillpiano.example to see, correct or delete your details.</p>", "Back to the home page"),
    "/robots.txt": robots(o),
    "/sitemap.xml": sitemap(o, ["/", "/privacy"]),
    ...measured,
  }),
  key: {
    "copy-paragraphs": ok("No paragraph passes 30 words"),
    "attention-headline": ok("The h1 'Your piano, back in tune at home' is by far the largest text on the first screen"),
    "attention-cta-visible": ok("'Request a visit' in the hero is visible without scrolling on desktop and phone"),
    "attention-scanning": ok("Short sections with clear headings, a price list and numbered steps"),
    "design-type-scale": ok("Five font sizes in all"),
    "design-typefaces": ok("Georgia for headings and the system sans for text"),
    "design-line-length": ok("Paragraphs are limited to 34rem, about 70 characters"),
    "conversion-final-cta": ok("The page ends with the booking form and its 'Request a visit' button"),
    "conversion-form": ok("Three labelled fields: name, email and message"),
    "conversion-popups": ok("Nothing opens on arrival"),
    "conversion-anchors": ok("#prices, #visit, #book and #main all exist"),
    "trust-contact": ok("Phone, email and street address in the 'Request a visit' section"),
    "mobile-viewport": ok("width=device-width, initial-scale=1"),
    "mobile-overflow": ok("No sideways scroll at 390 or 320 px"),
    "mobile-menu": ok("The three menu links stay visible on phones, under the brand"),
    "mobile-tap-targets": ok("Links and buttons are at least 44 px high"),
    "mobile-text-size": ok("The smallest text is 15 px"),
    "mobile-keyboard": ok("The email field is type=email; name and message are ordinary text"),
    "speed-lcp": ok("Plain HTML, one small stylesheet and a small SVG"),
    "speed-shifts": ok("Images have width and height; nothing is inserted later"),
    "speed-blocking": ok("The only script is a tiny deferred counter"),
    "speed-weight": ok("Well under 100 KB"),
    "speed-images": ok("Two small SVG drawings"),
    "speed-render-blocking": ok("One small stylesheet"),
    "seo-title": ok("'Piano Tuning in Burlington, VT | Fernhill Piano Tuning': service, place and brand"),
    "seo-description": ok("Says what, where, the price and what happens next"),
    "seo-headings": ok("One h1, then h2 sections with h3 items"),
    "seo-indexable": ok("No noindex and robots.txt allows everything"),
    "seo-canonical": ok("Points to the page's own address"),
    "seo-sitemap": ok("robots.txt names sitemap.xml, which exists and is valid"),
    "seo-language": ok("lang=en and the text is in English"),
    "robots-text": ok("All the text is in the HTML"),
    "robots-structured-data": ok("Valid LocalBusiness data that matches the page"),
    "robots-access": ok("robots.txt lets every robot in"),
    "robots-sharing": ok("og:title, og:description and a 1200x630 og:image that loads"),
    "robots-links": ok("Every link names its destination"),
    "accessibility-contrast": ok("Dark brown and dark green on cream; white on dark green"),
    "accessibility-names": ok("Every field has a label and every button has text"),
    "accessibility-keyboard": ok("Native links, fields and button, a skip link and a visible focus ring"),
    "accessibility-alt-text": ok("The piano and the portrait of Ruth are described"),
    "accessibility-large-text": ok("Sizes in rem, no fixed heights; nothing is cut at 200%"),
    "accessibility-motion": ok("There is no animation"),
    "technical-resources": ok("Every file loads"),
    "technical-links": ok("/, /privacy and /thanks exist"),
    "technical-errors": ok("No errors in the console"),
    "technical-secrets": ok("No keys in the page or its files; the analytics id is public by design"),
    "analytics-visits": ok("Self-hosted Umami at /umami.js"),
    "legal-privacy": ok("'Read the privacy notice' beside the form button and in the footer"),
  },
};

/* =====================================================================
   2. Taller Piñón: well made, Spanish, unusual but correct patterns
   ===================================================================== */
const wheel = (cx, cy, r, c) => `<g fill="none" stroke="${c}"><circle cx="${cx}" cy="${cy}" r="${r}" stroke-width="9"/><circle cx="${cx}" cy="${cy}" r="${r - 9}" stroke-width="2"/><g stroke-width="1.6">${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8; return `<path d="M${cx} ${cy}L${(cx + Math.cos(a) * (r - 9)).toFixed(1)} ${(cy + Math.sin(a) * (r - 9)).toFixed(1)}"/>`; }).join("")}</g></g><circle cx="${cx}" cy="${cy}" r="8" fill="${c}"/>`;
const biciSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 560"><rect width="720" height="560" fill="#f2b632"/><path d="M0 440h720v120H0z" fill="#d99a16"/><path d="M360 0v96M250 0l60 96h100L470 0" stroke="#17201c" stroke-width="6" fill="none"/>${wheel(210, 366, 112, "#17201c")}${wheel(520, 366, 112, "#17201c")}<g fill="none" stroke="#b3261e" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"><path d="M210 366l84-168 176 6-134 168z"/><path d="M336 372l-54-198M210 366h126M520 366l-62-206"/></g><path d="M244 170h76" stroke="#17201c" stroke-width="17" stroke-linecap="round"/><path d="M458 160l-10-26h50c22 0 26 32 6 36" fill="none" stroke="#17201c" stroke-width="11" stroke-linecap="round"/><circle cx="336" cy="372" r="27" fill="#17201c"/><circle cx="336" cy="372" r="13" fill="#f2b632"/><path d="M336 372l32 44h26" stroke="#17201c" stroke-width="9" fill="none"/></svg>`;
const page2 = {
  name: "taller-bicicletas",
  routes: o => ({
    "/": [HTML, `<!DOCTYPE html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Taller Piñón: reparación de bicicletas en Oaxaca</title>
<meta name="description" content="Reparamos tu bicicleta en Oaxaca en 48 horas, con presupuesto cerrado antes de empezar. Afinación desde $350 y tres meses de garantía. Llama y aparta tu lugar.">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#17201c">
<link rel="canonical" href="${o}/">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<meta property="og:type" content="website"><meta property="og:locale" content="es_MX">
<meta property="og:title" content="Tu bicicleta lista en 48 horas | Taller Piñón, Oaxaca">
<meta property="og:description" content="Presupuesto cerrado antes de empezar y tres meses de garantía.">
<meta property="og:url" content="${o}/">
<meta property="og:image" content="${o}/compartir.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<style>
*{box-sizing:border-box}
html{scroll-padding-top:5.5rem}
body{margin:0;background:#17201c;color:#f4f1e8;font:1.0625rem/1.6 "Trebuchet MS","Segoe UI",sans-serif;overflow-wrap:break-word}
h1,h2,h3{margin:0 0 .9rem;line-height:1.1}
h1,h2,h3{overflow-wrap:anywhere}h1{font-size:3.5rem;letter-spacing:-.02em}h2{font-size:2rem}h3,summary,.marca{font-size:1.25rem;font-weight:700}
p{margin:0 0 1rem;max-width:33rem}
a{color:inherit}
:focus{outline:none}
:focus-visible{outline:3px solid #f2b632;outline-offset:3px;border-radius:4px}
.claro :focus-visible{outline-color:#8c1d17}
.caja{max-width:72rem;margin:0 auto;padding:0 1.25rem}
.oculto{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.salto{position:absolute;left:1rem;top:.5rem;transform:translateY(-200%);background:#f2b632;color:#17201c;padding:.7rem 1rem;z-index:9}.salto:focus{transform:none}
header{position:sticky;top:0;z-index:5;background:#17201c;border-bottom:1px solid #3c4a43}
header .caja{display:flex;align-items:center;gap:.5rem 1rem;min-height:4rem;flex-wrap:wrap}
.marca{margin-right:auto;text-decoration:none;padding:.5rem 0}
nav ul{display:flex;list-style:none;margin:0;padding:0;gap:1.5rem}nav a{display:block;padding:.65rem 0;text-decoration:none}nav a:hover{text-decoration:underline}
.icono{display:inline-grid;place-items:center;width:2.75rem;height:2.75rem;min-width:44px;min-height:44px;border:1px solid #6d7d75;border-radius:50%;background:none;color:inherit;cursor:pointer;padding:0}
.icono svg{width:1.25rem;height:1.25rem}
#abrir{display:none}
.portada{display:grid;grid-template-columns:1.1fr 1fr;align-items:stretch}
.portada>div{padding:4.5rem 3.5rem 4rem max(1.25rem,calc((100vw - 72rem)/2 + 1.25rem))}
.portada img{width:100%;height:100%;min-height:20rem;object-fit:cover;display:block}
.boton{display:inline-block;background:#f2b632;color:#17201c;font-weight:700;text-decoration:none;border-radius:999px;padding:.85rem 1.7rem}
.boton:hover{background:#ffcb55}
#hoy{min-height:1.7rem;margin:1rem 0 0}
section{padding:4.5rem 0}
.claro{background:#f4f1e8;color:#17201c}
.tira{display:flex;gap:1rem;overflow-x:auto;padding:0 1.25rem 1rem;list-style:none;margin:1.5rem auto 0;max-width:72rem;scroll-snap-type:x proximity}
.tira li{flex:0 0 17rem;background:#fff;border:1px solid #cfc8b4;border-radius:14px;padding:1.4rem;scroll-snap-align:center}
.tira p{margin:0}
table{width:100%;max-width:46rem;border-collapse:collapse}caption{text-align:left;padding-bottom:1rem}th,td{text-align:left;font-weight:400;padding:.85rem 0;border-top:1px solid #3c4a43;vertical-align:top}td{text-align:right;font-weight:700;padding-left:1rem;white-space:nowrap}
.pasos{counter-reset:p;list-style:none;padding:0;margin:1.5rem 0 0;display:grid;gap:1.75rem;max-width:40rem}.pasos li{counter-increment:p;padding-left:3.5rem;position:relative}.pasos li::before{content:counter(p);position:absolute;left:0;top:0;width:2.25rem;height:2.25rem;border-radius:50%;background:#8c1d17;color:#fff;display:grid;place-items:center;font-weight:700}.pasos p{margin:0}
details{border-top:1px solid #cfc8b4;max-width:46rem}summary{cursor:pointer;padding:1rem 0;line-height:1.35}details p{padding-bottom:.5rem}
.lugar{display:grid;grid-template-columns:1fr 1fr;gap:3rem;align-items:center}.lugar img{width:100%;height:auto;border-radius:14px;display:block}
address{font-style:normal;margin-bottom:.75rem}
.dir{display:flex;gap:1rem;align-items:center;flex-wrap:wrap}
.cierre{text-align:center;background:#8c1d17}.cierre p{margin-inline:auto}
footer{padding:2rem 0;font-size:.9375rem}footer .caja{display:flex;flex-wrap:wrap;gap:0 2rem;justify-content:space-between;align-items:center}footer a{display:inline-block;padding:.65rem 0}
@media(prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}.portada img{animation:entra .6s ease-out both}@keyframes entra{from{transform:translateX(24px)}to{transform:none}}}
.portada{overflow:hidden}.portada>*,.lugar>*{min-width:0}
@media(max-width:50em){
h1{font-size:2.5rem}
.portada,.lugar{grid-template-columns:1fr}.portada>div{padding:2rem 1.25rem}.portada img{min-height:0;height:16rem}
section{padding:3rem 0}
.js #abrir{display:inline-grid}
.js nav{display:none;order:9;flex-basis:100%}.js nav.abierto{display:block}
nav ul{flex-direction:column;gap:0;padding-bottom:.75rem}nav a{padding:.75rem 0;border-top:1px solid #3c4a43}
}
</style>
<script>document.documentElement.classList.add("js")</script>
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [{ "@type": "BikeStore", "@id": `${o}/#taller`, name: "Taller Piñón", url: `${o}/`, image: `${o}/compartir.png`, telephone: "+52 951 555 0142", email: "hola@tallerpinon.example", priceRange: "$350-$1900", address: { "@type": "PostalAddress", streetAddress: "Calle de los Tejedores 27", addressLocality: "Oaxaca de Juárez", addressRegion: "Oaxaca", postalCode: "68000", addressCountry: "MX" }, openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "09:00", closes: "19:00" }, { "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: "09:00", closes: "14:00" }] }, { "@type": "WebSite", name: "Taller Piñón", url: `${o}/`, inLanguage: "es-MX", publisher: { "@id": `${o}/#taller` } }] })}</script>
<script defer src="/umami.js" data-website-id="6f1d0f52-0000-4000-8000-000000000002"></script>
</head>
<body id="arriba">
<a class="salto" href="#contenido">Saltar al contenido</a>
<header>
  <div class="caja">
    <a class="marca" href="#arriba">Taller Piñón</a>
    <a class="icono" href="tel:+529515550142" aria-label="Llamar al taller"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 3h4l2 6-3 2c1 2 3 4 5 5l2-3 6 2v4c0 1-1 2-2 2C10 21 3 14 3 5c0-1 1-2 2-2z"/></svg></a>
    <button class="icono" id="abrir" type="button" aria-expanded="false" aria-controls="menu"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span class="oculto">Menú</span></button>
    <nav id="menu" aria-label="Principal"><ul><li><a href="#servicios">Servicios</a></li><li><a href="#precios">Precios</a></li><li><a href="#preguntas">Preguntas</a></li><li><a href="#donde">Dónde estamos</a></li></ul></nav>
  </div>
</header>
<main id="contenido">
<div class="portada">
  <div>
    <h1>Tu bicicleta lista en 48 horas</h1>
    <p>Reparamos bicicletas de ciudad, montaña y ruta en el centro de Oaxaca. Te damos el precio cerrado antes de tocar un tornillo.</p>
    <a class="boton" href="tel:+529515550142">Llama y aparta tu lugar</a>
    <p id="hoy" role="status"></p>
  </div>
  <img src="/bici.svg" width="720" height="560" alt="Bicicleta roja colgada en el soporte del taller, lista para revisión">
</div>

<section class="claro" id="servicios">
  <div class="caja"><h2>Lo que hacemos</h2><p>Trabajamos con cualquier marca, comprada aquí o en otro lado.</p></div>
  <ul class="tira" tabindex="0" aria-label="Servicios, desliza para ver más">
    <li><h3>Afinación</h3><p>Frenos, cambios, presión y tornillería. Sales con la bicicleta lista para diario.</p></li>
    <li><h3>Ruedas</h3><p>Centrado, cambio de rayos y montaje de llantas sin cámara.</p></li>
    <li><h3>Transmisión</h3><p>Cadena, piñones y platos. Te enseñamos el desgaste antes de cambiar nada.</p></li>
    <li><h3>Frenos de disco</h3><p>Purga de líquido y cambio de pastillas, en el mismo día.</p></li>
    <li><h3>Armado</h3><p>Montamos la bicicleta que compraste en caja y la ajustamos a tu altura.</p></li>
  </ul>
</section>

<section id="precios">
  <div class="caja">
    <h2>Precios claros</h2>
    <table><caption>Mano de obra con IVA incluido. Las refacciones se cotizan aparte.</caption>
      <tbody>
      <tr><th scope="row">Afinación básica</th><td>$350</td></tr>
      <tr><th scope="row">Afinación completa con lavado de transmisión</th><td>$690</td></tr>
      <tr><th scope="row">Centrado de una rueda</th><td>$180</td></tr>
      <tr><th scope="row">Purga de un freno de disco</th><td>$260</td></tr>
      <tr><th scope="row">Armado de bicicleta en caja</th><td>$850</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="claro" id="como">
  <div class="caja">
    <h2>Cómo funciona</h2>
    <ol class="pasos">
      <li><h3>Llamas y apartas lugar</h3><p>Nos cuentas qué le pasa a la bicicleta y te decimos qué día traerla.</p></li>
      <li><h3>La revisamos contigo</h3><p>Tardamos diez minutos. Te vas con el presupuesto por escrito.</p></li>
      <li><h3>La recoges en 48 horas</h3><p>La pruebas en la calle antes de pagar. La reparación tiene tres meses de garantía.</p></li>
    </ol>
  </div>
</section>

<section class="claro" id="preguntas">
  <div class="caja">
    <h2>Preguntas frecuentes</h2>
    <details open><summary>¿Puedo llegar sin cita?</summary><p>Sí, para ponchaduras y ajustes de menos de 15 minutos. Para lo demás, llama antes y te apartamos lugar.</p></details>
    <details><summary>¿Reparan bicicletas eléctricas?</summary><p>Reparamos frenos, ruedas y transmisión. El motor y la batería los ve el servicio de la marca.</p></details>
    <details><summary>¿Qué pasa si no acepto el presupuesto?</summary><p>Nada. La revisión es gratis y te llevas la bicicleta como la trajiste.</p></details>
    <details><summary>¿Cómo puedo pagar?</summary><p>Con efectivo, tarjeta o transferencia, al recoger la bicicleta.</p></details>
  </div>
</section>

<section id="donde">
  <div class="caja lugar">
    <div>
      <h2>Dónde estamos</h2>
      <div class="dir"><address id="dir">Calle de los Tejedores 27, Centro, 68000 Oaxaca de Juárez</address>
      <button class="icono" type="button" id="copiar" aria-label="Copiar la dirección"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/></svg></button><span id="copiado" role="status"></span></div>
      <p>Lunes a viernes de 9 a 19 h. Sábados de 9 a 14 h.</p>
      <p>Correo: hola@tallerpinon.example<br>Teléfono: 951 555 0142</p>
    </div>
    <img src="/fachada.png" srcset="/fachada.png 640w, /fachada-2x.png 1280w" sizes="(max-width:50em) calc(100vw - 2.5rem), 34rem" width="640" height="420" loading="lazy" alt="Fachada amarilla del taller, con toldo rojo y dos ventanas">
  </div>
</section>

<section class="cierre">
  <div class="caja">
    <h2>¿Rechina, brinca o no frena?</h2>
    <p>Cuéntanos por teléfono y te decimos cuándo traerla.</p>
    <a class="boton" href="tel:+529515550142">Llama y aparta tu lugar</a>
  </div>
</section>
</main>
<footer><div class="caja"><p>© 2026 Taller Piñón</p><a href="/privacidad">Aviso de privacidad</a></div></footer>
<script>
(function(){
  var b=document.getElementById("abrir"),m=document.getElementById("menu");
  function pon(v){m.classList.toggle("abierto",v);b.setAttribute("aria-expanded",v)}
  b.addEventListener("click",function(){pon(!m.classList.contains("abierto"))});
  m.addEventListener("click",function(e){if(e.target.closest("a"))pon(false)});
  addEventListener("keydown",function(e){if(e.key==="Escape"&&m.classList.contains("abierto")){pon(false);b.focus()}});
  var d=new Date().getDay();
  document.getElementById("hoy").textContent=d===0?"Hoy domingo está cerrado. Abrimos el lunes a las 9.":d===6?"Hoy sábado abrimos de 9 a 14 h.":"Hoy abrimos de 9 a 19 h.";
  document.getElementById("copiar").addEventListener("click",function(){
    var t=document.getElementById("dir").textContent,s=document.getElementById("copiado");
    (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){s.textContent="Copiada"},function(){s.textContent="No se pudo copiar"});
  });
})();
</script>
</body>
</html>`],
    "/bici.svg": [SVG, biciSvg],
    "/fachada.png": [PNG, png("p2f1", 640, 420, fachada)],
    "/fachada-2x.png": [PNG, png("p2f2", 1280, 840, fachada)],
    "/compartir.png": [PNG, png("p2share", 1200, 630, (u, v) => { const x = (u - .5) * 1.905, y = v - .5, r = Math.hypot(x, y), a = Math.atan2(y, x), t = Math.abs(((a / Math.PI * 12) % 1 + 1) % 1 - .5); return r < .06 ? [179, 38, 30] : r > .36 && r < .41 ? [23, 32, 28] : r < .36 && t < .02 / Math.max(r, .05) * .6 ? [23, 32, 28] : v > .92 ? [179, 38, 30] : mix([242, 182, 50], [226, 162, 30], v); })],
    "/icon.svg": icon("#f2b632", "#17201c", "P"),
    "/favicon.ico": [SVG, icon("#f2b632", "#17201c", "P")[1]],
    "/privacidad": sub(o, "/privacidad", "es-MX", "Taller Piñón", "Aviso de privacidad", "Qué datos usa Taller Piñón y para qué.", "<p>Taller Piñón, Calle de los Tejedores 27, Oaxaca, es responsable de tus datos.</p><h2>Qué datos usamos</h2><p>Tu nombre y teléfono, si llamas, solo para darte cita y avisarte cuando la bicicleta esté lista.</p><h2>Visitas a este sitio</h2><p>Contamos visitas sin cookies y sin identificarte.</p><h2>Tus derechos</h2><p>Escribe a hola@tallerpinon.example para ver, corregir o borrar tus datos.</p>", "Volver al inicio"),
    "/robots.txt": [TXT, `# Taller Piñón\nUser-agent: *\nDisallow: /borradores/\n\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: PerplexityBot\nAllow: /\n\nSitemap: ${o}/sitemap.xml\n`],
    "/sitemap.xml": sitemap(o, ["/", "/privacidad"]),
    ...measured,
  }),
  key: {
    "copy-paragraphs": ok("No paragraph passes 30 words"),
    "attention-headline": ok("The h1 'Tu bicicleta lista en 48 horas' is the largest text by far"),
    "attention-cta-visible": ok("'Llama y aparta tu lugar' is on the first screen on desktop and phone"),
    "attention-scanning": ok("Clear headings, a price table, numbered steps and folding questions"),
    "design-type-scale": ok("Five font sizes in all"),
    "design-typefaces": ok("A single family, Trebuchet MS"),
    "design-line-length": ok("Paragraphs are limited to 33rem"),
    "conversion-final-cta": ok("The last section repeats 'Llama y aparta tu lugar'"),
    "conversion-form": na("There is no form; the action is a phone call"),
    "conversion-popups": ok("The sticky header is thin and nothing opens on arrival"),
    "conversion-anchors": ok("All four menu links, #arriba and #contenido exist; scroll-padding clears the sticky header"),
    "trust-contact": ok("Phone, email, address and opening hours in 'Dónde estamos'"),
    "mobile-viewport": ok("width=device-width, initial-scale=1; viewport-fit=cover is harmless"),
    "mobile-overflow": ok("The page does not scroll sideways; only the services strip scrolls inside its own box"),
    "mobile-menu": ok("The 'Menú' button opens the four links and reports aria-expanded"),
    "mobile-tap-targets": ok("Icon buttons, links and questions are at least 44 px high"),
    "mobile-text-size": ok("The smallest text is 15 px"),
    "mobile-keyboard": na("There are no fields"),
    "speed-lcp": ok("Inline styles and a small SVG"),
    "speed-shifts": ok("The hours line has reserved space and images have sizes; the entrance only moves with transform"),
    "speed-blocking": ok("Only a few lines of script"),
    "speed-weight": ok("Well under 300 KB"),
    "speed-images": ok("SVG in the hero and a photo with srcset in two sizes"),
    "speed-render-blocking": ok("No external stylesheet or blocking script file"),
    "seo-title": ok("'Taller Piñón: reparación de bicicletas en Oaxaca': brand, service and place"),
    "seo-description": ok("Says service, place, time, price and guarantee, and asks people to call"),
    "seo-headings": ok("One h1, h2 sections and h3 items, with no jumps"),
    "seo-indexable": ok("robots meta is index, follow; only an unused /borradores/ folder is disallowed"),
    "seo-canonical": ok("Points to the page's own address"),
    "seo-sitemap": ok("robots.txt names sitemap.xml, which exists"),
    "seo-language": ok("lang=es-MX and the text is in Spanish"),
    "robots-text": ok("All the text is in the HTML except the line with today's hours, which is also written in 'Dónde estamos'"),
    "robots-structured-data": ok("Valid @graph with BikeStore and WebSite"),
    "robots-access": ok("robots.txt lets everyone in, and AI robots by name"),
    "robots-sharing": ok("Own title, description and 1200x630 image that loads"),
    "robots-links": ok("Links have clear text; the phone icon has aria-label 'Llamar al taller'"),
    "accessibility-contrast": ok("Cream on dark green, dark on yellow and cream on dark red all pass"),
    "accessibility-names": ok("Icon buttons are named with aria-label or hidden text"),
    "accessibility-keyboard": ok("outline:none on :focus is replaced by a :focus-visible ring; native buttons, links and details; Escape closes the menu"),
    "accessibility-alt-text": ok("The bicycle and the shop front are described; icons are aria-hidden"),
    "accessibility-large-text": ok("Sizes in rem and nothing is cut at 200%"),
    "accessibility-motion": ok("The only animation, a 0.6 s entrance, runs only with no-preference"),
    "technical-resources": ok("Every file loads"),
    "technical-links": ok("/privacidad exists; the rest are anchors and tel:"),
    "technical-errors": ok("No errors in the console"),
    "technical-secrets": ok("No keys; the analytics id is public by design"),
    "analytics-visits": ok("Self-hosted Umami at /umami.js"),
    "legal-privacy": ok("'Aviso de privacidad' in the footer, though the page has no form"),
  },
};
function fachada(u, v) {
  if (v > .88) return mix([150, 140, 124], [120, 112, 98], (v - .88) / .12);
  if (v < .12) return mix([150, 196, 214], [186, 216, 224], v / .12);
  if (inBox(u, v, .4, .42, .6, .88)) return inBox(u, v, .43, .47, .57, .7) ? [54, 74, 70] : [92, 52, 34];
  if (inBox(u, v, .1, .46, .32, .74) || inBox(u, v, .68, .46, .9, .74)) return inBox(u, v, .115, .48, .305, .72) || inBox(u, v, .695, .48, .885, .72) ? mix([70, 98, 96], [110, 140, 136], u % .22 * 4) : [92, 52, 34];
  if (inBox(u, v, .06, .32, .94, .42)) return Math.floor(u * 25) % 2 ? [179, 38, 30] : [244, 241, 232];
  return mix([242, 182, 50], [222, 160, 34], v);
}

/* =====================================================================
   3. Tallyroom: software product, English. Planted: content and structure
   ===================================================================== */
const stockSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 500"><rect width="760" height="500" rx="16" fill="#101a3a"/><rect x="16" y="16" width="728" height="468" rx="10" fill="#f8f9fd"/><rect x="16" y="16" width="150" height="468" rx="10" fill="#e3e8f8"/><g fill="#9fb0e4"><rect x="36" y="44" width="80" height="12" rx="6"/><rect x="36" y="84" width="104" height="10" rx="5"/><rect x="36" y="112" width="88" height="10" rx="5"/><rect x="36" y="140" width="96" height="10" rx="5"/></g><rect x="190" y="44" width="170" height="16" rx="8" fill="#101a3a"/><g><rect x="190" y="84" width="164" height="86" rx="10" fill="#dfe7ff"/><rect x="370" y="84" width="164" height="86" rx="10" fill="#ffe5d2"/><rect x="550" y="84" width="170" height="86" rx="10" fill="#d8f3e4"/></g><g font-family="system-ui,sans-serif" font-weight="700" font-size="30" fill="#101a3a"><text x="206" y="138">4,218</text><text x="386" y="138">37</text><text x="566" y="138">99.2%</text></g><g stroke="#d5daea">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M190 ${238 + i * 40}h530"/>`).join("")}</g>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="190" y="${212 + i * 40}" width="${150 + (i * 47) % 90}" height="10" rx="5" fill="#56628c"/><rect x="450" y="${212 + i * 40}" width="60" height="10" rx="5" fill="#9aa4c4"/><rect x="640" y="${208 + i * 40}" width="${46 + (i * 13) % 30}" height="18" rx="9" fill="${i === 2 ? "#e0703a" : "#3c9a6c"}"/>`).join("")}</svg>`;
const t3 = (o, p, title, desc, body) => sub(o, p, "en", "Tallyroom", title, desc, body, "Back to Tallyroom");
const page3 = {
  name: "stock-software",
  routes: o => ({
    "/": [HTML, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Welcome to Our Official Website | Home Page</title>
<meta name="description" content="This is the home page of our website. Here you will find information about our company, our products, our services and much more. Thank you for visiting.">
<link rel="canonical" href="${o}/">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:title" content="Tallyroom: count your stock with the phone you already have">
<meta property="og:description" content="Stock counts for shops with one to twenty locations. Free for 14 days.">
<meta property="og:url" content="${o}/">
<meta property="og:image" content="${o}/social.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/app.css">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Tallyroom", applicationCategory: "BusinessApplication", operatingSystem: "iOS, Android, Web", url: `${o}/`, image: `${o}/social.png`, description: "Stock counting for shops with one to twenty locations.", offers: [{ "@type": "Offer", name: "Shop", price: "29", priceCurrency: "USD" }, { "@type": "Offer", name: "Group", price: "89", priceCurrency: "USD" }] })}</script>
<script defer src="/umami.js" data-website-id="6f1d0f52-0000-4000-8000-000000000003"></script>
<script defer src="/app.js"></script>
</head>
<body>
<header class="w bar">
  <a class="logo" href="/">Tallyroom</a>
  <button id="burger" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav id="nav" aria-label="Main"><a href="#features">Features</a><a href="#pricing">Pricing</a><a href="#customers">Customers</a><a href="#faq">Questions</a></nav>
</header>
<main>
<section class="w hero">
  <div>
    <h1>Count your stock with the phone you already have</h1>
    <p>Tallyroom turns any phone into a barcode scanner. Your team counts, you see the differences as they happen.</p>
    <a class="btn" href="#trial">Start your free trial</a>
  </div>
  <img src="/screen.svg" width="760" height="500" alt="Tallyroom screen with 4,218 items counted, 37 differences and a list of products">
</section>

<section class="tint" id="features">
  <div class="w">
    <h2>Everything a count needs</h2>
    <div class="grid3">
      <div><h4>Scan with the camera</h4><p>Reads EAN, UPC and QR codes in under a second, even in a dim stockroom.</p><a href="/features/scanning">Click here</a></div>
      <div><h4>Work without signal</h4><p>Counts are saved on the phone and sent when the connection returns.</p><a href="/features/offline">Click here</a></div>
      <div><h4>See differences live</h4><p>Compare the shelf with your sales system while people are still counting.</p><a href="/features/differences">Read more</a></div>
    </div>
  </div>
</section>

<section class="w" id="plans">
  <h2>Two plans, no contract</h2>
  <div class="grid2">
    <div class="card"><h3>Shop</h3><p class="price">$29 a month</p><p>One location, five people counting at once and unlimited products.</p><a class="btn line" href="#trial">Try the Shop plan</a></div>
    <div class="card"><h3>Group</h3><p class="price">$89 a month</p><p>Up to twenty locations, transfers between them and roles for each person.</p><a class="btn line" href="#trial">Try the Group plan</a></div>
  </div>
</section>

<section class="tint" id="trial">
  <div class="w">
    <h2>Start your 14 day free trial</h2>
    <p>No card needed. Every field is required.</p>
    <form action="/welcome" method="post">
      <div><label for="fn">First name</label><input id="fn" name="first_name" autocomplete="given-name" required></div>
      <div><label for="ln">Last name</label><input id="ln" name="last_name" autocomplete="family-name" required></div>
      <div><label for="em">Work email</label><input id="em" name="email" type="email" autocomplete="email" required></div>
      <div><label for="ph">Mobile phone</label><input id="ph" name="phone" type="tel" autocomplete="tel" required></div>
      <div><label for="jt">Job title</label><input id="jt" name="job" autocomplete="organization-title" required></div>
      <div><label for="co">Company</label><input id="co" name="company" autocomplete="organization" required></div>
      <div><label for="ws">Company website</label><input id="ws" name="website" type="url" autocomplete="url" required></div>
      <div><label for="sz">Number of employees</label><select id="sz" name="size" required><option value="">Choose one</option><option>1 to 10</option><option>11 to 50</option><option>51 or more</option></select></div>
      <div><label for="tx">Tax number</label><input id="tx" name="tax" required></div>
      <div><label for="ad">Billing address</label><input id="ad" name="address" autocomplete="street-address" required></div>
      <div><label for="cs">Current stock system</label><input id="cs" name="system" required></div>
      <div><label for="hd">How did you hear about us?</label><select id="hd" name="source" required><option value="">Choose one</option><option>Search engine</option><option>A colleague</option><option>Trade fair</option></select></div>
      <button class="btn" type="submit">Create my account</button>
    </form>
  </div>
</section>

<section class="w" id="how">
  <h2>From install to first count in an hour</h2>
  <ol>
    <li>Upload your product list as a spreadsheet or connect your sales system.</li>
    <li>Invite your team by text message. They open the link and start scanning.</li>
    <li>Review the differences and close the count. Your stock is updated.</li>
  </ol>
</section>

<section class="tint" id="customers">
  <div class="w">
    <h2>Shops that count with Tallyroom</h2>
    <div class="grid2">
      <figure><blockquote><p>We used to close for a full Sunday. The last count took three people and two hours.</p></blockquote><figcaption>Priya Nair, Marlow Hardware</figcaption></figure>
      <figure><blockquote><p>We found $6,400 of stock that the system said we did not have. It was in the wrong shop.</p></blockquote><figcaption>Tom Okafor, Birch &amp; Bell, four shops</figcaption></figure>
    </div>
  </div>
</section>

<section class="w" id="faq">
  <h2>Common questions</h2>
  <div class="grid2">
    <div><h5>Which phones work?</h5><p>Any iPhone or Android phone from the last six years.</p></div>
    <div><h5>Can I cancel at any time?</h5><p>Yes. Cancel from your account and you will not be charged again.</p></div>
    <div><h5>Does it work with my till?</h5><p>It connects with the most common systems, and with any other through a spreadsheet.</p></div>
    <div><h5>What happens after the trial?</h5><p>You choose a plan or the account closes. Nothing is charged on its own.</p></div>
  </div>
</section>

<section class="end">
  <div class="w">
    <h2>News from the stockroom</h2>
    <p>We write every month about retail, warehouses and life in the office.</p>
    <a class="btn inv" href="/blog">Visit our blog</a>
  </div>
</section>
</main>
<footer class="w bar"><p>© 2026 Tallyroom. All rights reserved.</p><p><a href="/blog">Blog</a> <a href="#pricing">Pricing</a></p></footer>

<dialog id="news" aria-labelledby="nt">
  <h2 id="nt">Wait! Don’t miss our newsletter</h2>
  <p>Join 12,000 readers and get stockroom tips every week.</p>
  <form action="/welcome" method="post"><div><label for="ne">Email</label><input id="ne" name="email" type="email" autocomplete="email" required></div><button class="btn" type="submit">Subscribe</button></form>
  <button id="no" type="button">No thanks, close</button>
</dialog>
</body>
</html>`],
    "/app.css": [CSS, `*{box-sizing:border-box}
html{scroll-padding-top:1rem}
body{margin:0;font:1rem/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;color:#17203f;background:#fff;overflow-wrap:break-word}
h1,h2,h3,h4,h5{margin:0 0 .75rem;line-height:1.15;letter-spacing:-.015em}
h1{font-size:3.25rem}h2{font-size:2rem}h3,h4,h5,.logo,.price{font-size:1.25rem;line-height:1.3}
p,ol{margin:0 0 1rem;max-width:32rem}li{margin-bottom:.75rem}ol{padding-left:1.4rem}
img{max-width:100%;height:auto;display:block}
a{color:#2340b0;display:inline-block;padding:.65rem 0}
:focus-visible{outline:3px solid #e0703a;outline-offset:3px}
.w{max-width:70rem;margin:0 auto;padding-left:1.25rem;padding-right:1.25rem}
section{padding-top:4.5rem;padding-bottom:4.5rem}
.tint{background:#eff2fc}
.bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.25rem 2rem;padding-top:1rem;padding-bottom:1rem}.bar p{margin:0}
footer a+a{margin-left:1.5rem}
.logo{font-weight:800;text-decoration:none;color:#17203f}
nav{display:flex;gap:1.75rem}nav a{text-decoration:none}
#burger{display:none;font:inherit;font-weight:600;padding:.6rem 1rem;min-height:2.75rem;border:1px solid #6a76a3;border-radius:8px;background:#fff;color:inherit}
.hero{display:grid;grid-template-columns:1fr 1.1fr;gap:3.5rem;align-items:center;padding-top:3rem}
.btn{display:inline-block;font:inherit;font-weight:700;background:#2340b0;color:#fff;border:2px solid #2340b0;border-radius:10px;padding:.75rem 1.5rem;text-decoration:none;cursor:pointer}
.btn.line{background:#fff;color:#2340b0}.btn.inv{background:#fff;color:#17203f;border-color:#fff}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:2.5rem;margin-top:2rem}.grid2{display:grid;grid-template-columns:1fr 1fr;gap:2rem 3rem;margin-top:1.5rem}
.card{border:1px solid #c6cee8;border-radius:14px;padding:1.75rem}.price{font-weight:700}
form{display:grid;grid-template-columns:1fr 1fr;gap:1.1rem 1.5rem;max-width:48rem;align-items:end}label{display:block;font-weight:600;margin-bottom:.3rem}
input,select{width:100%;font:inherit;color:inherit;background:#fff;border:1px solid #6a76a3;border-radius:8px;padding:.7rem .8rem;min-height:2.9rem}
form .btn{justify-self:start}
figure{margin:0}blockquote{margin:0 0 .5rem}figcaption{font-weight:600}
.end{background:#17203f;color:#fff}
dialog{border:0;border-radius:16px;padding:2rem;width:min(34rem,calc(100vw - 2rem));color:inherit}dialog::backdrop{background:rgba(16,26,58,.75)}
dialog form{grid-template-columns:1fr}#no{margin-top:1rem;font:inherit;background:none;border:0;color:#2340b0;text-decoration:underline;padding:.65rem 0;min-height:2.75rem;cursor:pointer}
@media(max-width:48em){h1{font-size:2.5rem}section{padding-top:3rem;padding-bottom:3rem}.hero,.grid3,.grid2,form{grid-template-columns:1fr;gap:1.75rem}form{gap:1rem}.hero{padding-top:1.5rem}#burger{display:block}nav{display:none;flex-basis:100%;flex-direction:column;gap:0}nav.open{display:flex}}
`],
    "/app.js": [JS, `(function () {
  var burger = document.getElementById("burger"), nav = document.getElementById("nav");
  function set(open) { nav.classList.toggle("open", open); burger.setAttribute("aria-expanded", String(open)); }
  burger.addEventListener("click", function () { set(!nav.classList.contains("open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
  var news = document.getElementById("news");
  document.getElementById("no").addEventListener("click", function () { news.close(); });
  // greet every new visitor
  setTimeout(function () { news.showModal(); }, 700);
})();
`],
    "/screen.svg": [SVG, stockSvg],
    "/icon.svg": icon("#2340b0", "#ffffff", "T"),
    "/favicon.ico": [SVG, icon("#2340b0", "#ffffff", "T")[1]],
    "/social.png": [PNG, png("p3share", 1200, 630, (u, v) => { const bars = [.05, .02, .04, .02, .06, .03, .02, .05, .03, .04, .02, .06, .03, .02, .05]; if (inBox(u, v, .16, .2, .84, .8)) { let x = .2; if (v > .27 && v < .73) for (let i = 0; i < bars.length; i++) { const w = bars[i] * .62; if (u > x && u < x + w) return [23, 32, 63]; x += w + .018; } return [255, 255, 255]; } return mix([35, 64, 176], [58, 96, 224], (u + v) / 2); })],
    "/features/scanning": t3(o, "/features/scanning", "Scan with the camera", "How Tallyroom reads barcodes with the phone camera.", "<p>Point the camera at the code. Tallyroom reads EAN, UPC and QR codes and adds one unit for each scan.</p>"),
    "/features/offline": t3(o, "/features/offline", "Work without signal", "How Tallyroom keeps counting with no connection.", "<p>Every scan is saved on the phone first. When the signal returns, the counts are sent in order.</p>"),
    "/features/differences": t3(o, "/features/differences", "See differences live", "How Tallyroom compares the shelf with your system.", "<p>Each scanned product is compared with your sales system, and the differences appear at the top.</p>"),
    "/blog": t3(o, "/blog", "Blog", "Monthly notes about shops and stockrooms from Tallyroom.", "<h2>How to label a small stockroom</h2><p>Start with the shelves you use every day and leave the top ones for last.</p>"),
    "/welcome": t3(o, "/welcome", "Thank you", "Your details have been received by Tallyroom.", "<p>We have received your details. Check your email to continue.</p>"),
    "/robots.txt": robots(o),
    "/sitemap.xml": sitemap(o, ["/", "/features/scanning", "/features/offline", "/features/differences", "/blog"]),
    ...measured,
  }),
  key: {
    "copy-paragraphs": ok("No paragraph passes 25 words"),
    "attention-scanning": ok("Short sections with clear headings, plans side by side and numbered steps"),
    "design-type-scale": ok("Four font sizes in all"),
    "design-typefaces": ok("Only the system sans"),
    "design-line-length": ok("Paragraphs are limited to 32rem"),
    "conversion-final-cta": bad("The last section, 'News from the stockroom', has only the button 'Visit our blog'. The free trial is not offered again after the form in the middle of the page"),
    "conversion-form": bad("The #trial form has 12 required fields, among them tax number, billing address and job title, for a free trial"),
    "conversion-popups": bad("dialog#news, 'Wait! Don’t miss our newsletter', covers the page 0.7 s after arrival"),
    "conversion-anchors": bad("'Pricing' in the menu and the footer points to #pricing, but the section's id is 'plans'"),
    "trust-contact": bad("No email, phone, address, chat or contact page anywhere; the only forms are the trial and the newsletter"),
    "mobile-viewport": ok("width=device-width, initial-scale=1"),
    "mobile-overflow": ok("No sideways scroll at 390 or 320 px"),
    "mobile-menu": ok("The 'Menu' button opens the links on phones"),
    "mobile-tap-targets": ok("Links, fields and buttons are at least 44 px high"),
    "mobile-text-size": ok("The smallest text is 16 px"),
    "mobile-keyboard": ok("Email, phone and website fields use type email, tel and url"),
    "speed-lcp": ok("Plain HTML, one small stylesheet and a small SVG"),
    "speed-shifts": ok("The image has width and height; the dialog floats over the page"),
    "speed-blocking": ok("Two tiny deferred scripts"),
    "speed-weight": ok("Well under 100 KB"),
    "speed-images": ok("One small SVG"),
    "speed-render-blocking": ok("One small stylesheet; scripts are deferred"),
    "seo-title": bad("'Welcome to Our Official Website | Home Page' has a normal length but names neither the product nor what it does"),
    "seo-description": bad("'This is the home page of our website. Here you will find information about our company…' would fit any site and gives no reason to enter"),
    "seo-headings": bad("Levels jump: the feature cards go from h2 to h4 and the questions from h2 to h5"),
    "seo-indexable": ok("No noindex and robots.txt allows everything"),
    "seo-canonical": ok("Points to the page's own address"),
    "seo-sitemap": ok("robots.txt names sitemap.xml, which exists"),
    "seo-language": ok("lang=en and the text is in English"),
    "robots-text": ok("All the text is in the HTML"),
    "robots-structured-data": ok("Valid SoftwareApplication data with the two prices shown on the page"),
    "robots-access": ok("robots.txt lets every robot in"),
    "robots-sharing": ok("The og:title, og:description and 1200x630 image are good, unlike the page title"),
    "robots-links": bad("The feature cards link with 'Click here', 'Click here' and 'Read more'"),
    "accessibility-contrast": ok("Dark navy on white and pale blue; white on dark blue"),
    "accessibility-names": ok("Every field has a label and every button has text"),
    "accessibility-keyboard": ok("Native links and buttons, visible focus, and a native dialog that closes with Escape"),
    "accessibility-alt-text": ok("The screenshot is described"),
    "accessibility-large-text": ok("Sizes in rem and nothing is cut at 200%"),
    "accessibility-motion": ok("There is no animation"),
    "technical-resources": ok("Every file loads"),
    "technical-links": ok("/features/…, /blog and /welcome all exist; the #pricing fault belongs to anchors"),
    "technical-errors": ok("No errors in the console"),
    "technical-secrets": ok("No keys in the page or its files"),
    "analytics-visits": ok("Self-hosted Umami at /umami.js"),
    "legal-privacy": bad("The trial form asks for name, phone, tax number and address, and there is no privacy notice in the form, the footer or anywhere else"),
  },
};

/* =====================================================================
   4. Clínica Veterinaria Arroyo: Spanish. Planted: phones and accessibility
   ===================================================================== */
const perroSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 520"><rect width="640" height="520" fill="#cfe8e4"/><rect y="390" width="640" height="130" fill="#8fbfb8"/><rect x="60" y="376" width="520" height="26" rx="6" fill="#f7fbfa"/><path d="M230 380c-10-90 20-150 90-150s110 60 100 150z" fill="#c98d56"/><ellipse cx="318" cy="180" rx="86" ry="78" fill="#d79e68"/><path d="M240 132c-52 0-62 90-36 118 20-6 40-50 52-96zM396 132c52 0 62 90 36 118-20-6-40-50-52-96z" fill="#8a5a33"/><ellipse cx="318" cy="212" rx="40" ry="30" fill="#f3dcc3"/><ellipse cx="318" cy="198" rx="15" ry="11" fill="#2a1d14"/><circle cx="286" cy="164" r="9" fill="#2a1d14"/><circle cx="350" cy="164" r="9" fill="#2a1d14"/><path d="M318 209v12m-16 4c10 8 22 8 32 0" stroke="#2a1d14" stroke-width="4" fill="none"/><path d="M262 262c36 20 78 20 112 0l4 18c-38 22-84 22-120 0z" fill="#0f6e66"/><circle cx="318" cy="300" r="14" fill="#e9b949"/><path d="M500 390c4-120 30-160 70-168 30 10 44 60 46 168z" fill="#fff"/><circle cx="560" cy="172" r="42" fill="#b97a56"/><path d="M516 170c-4-60 90-66 90 4-20-26-60-30-90-4z" fill="#2a1d14"/></svg>`;
const gatoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360"><rect width="480" height="360" fill="#f3e3c8"/><path d="M130 360c-6-120 30-170 110-170s116 50 110 170z" fill="#6d7480"/><path d="M166 90l14-62 44 38h40l44-38 14 62c12 70-24 114-78 114s-90-44-78-114z" fill="#7d8592"/><circle cx="208" cy="112" r="13" fill="#e9b949"/><circle cx="276" cy="112" r="13" fill="#e9b949"/><path d="M208 102v20M276 102v20" stroke="#20242a" stroke-width="5"/><path d="M234 140h16l-8 10zM242 150v8M150 138h50M150 154l50-6M334 138h-50M334 154l-50-6" stroke="#20242a" stroke-width="2.5" fill="#d98282"/></svg>`;
const vetSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360"><rect width="480" height="360" fill="#bcdcd7"/><path d="M90 360c10-100 70-136 150-136s140 36 150 136z" fill="#fff"/><path d="M200 220h80l-40 70z" fill="#0f6e66"/><ellipse cx="240" cy="136" rx="62" ry="76" fill="#c88f6a"/><path d="M174 148c-14-96 30-122 66-122s82 26 66 122c-10-44-30-66-66-66s-56 22-66 66z" fill="#3a2418"/><circle cx="216" cy="140" r="6" fill="#20242a"/><circle cx="264" cy="140" r="6" fill="#20242a"/><path d="M216 174c14 14 34 14 48 0" stroke="#20242a" stroke-width="4" fill="none"/><path d="M190 232c-10 60 20 80 50 80s60-20 50-80" stroke="#20242a" stroke-width="7" fill="none"/></svg>`;
const page4 = {
  name: "clinica-veterinaria",
  routes: o => ({
    "/": [HTML, `<!DOCTYPE html>
<html lang="es-ES">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Veterinario en Valladolid | Clínica Veterinaria Arroyo</title>
<meta name="description" content="Clínica veterinaria en el barrio de La Rubia, Valladolid. Consulta desde 32 €, cirugía y vacunas. Pide cita y te confirmamos la hora en el mismo día.">
<link rel="canonical" href="${o}/">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:title" content="Clínica Veterinaria Arroyo, Valladolid">
<meta property="og:description" content="Consulta desde 32 €. Pide cita y te confirmamos la hora en el mismo día.">
<meta property="og:url" content="${o}/">
<meta property="og:image" content="${o}/compartir.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/estilos.css">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "VeterinaryCare", name: "Clínica Veterinaria Arroyo", url: `${o}/`, image: `${o}/compartir.png`, telephone: "+34 983 555 014", email: "hola@veterinariaarroyo.example", address: { "@type": "PostalAddress", streetAddress: "Calle del Molino 12", addressLocality: "Valladolid", postalCode: "47008", addressCountry: "ES" }, openingHours: ["Mo-Fr 09:30-20:00", "Sa 10:00-13:30"] })}</script>
<script defer src="/umami.js" data-website-id="6f1d0f52-0000-4000-8000-000000000004"></script>
<script defer src="/sitio.js"></script>
</head>
<body>
<header class="m cab">
  <a class="logo" href="/">Clínica Arroyo</a>
  <nav aria-label="Principal"><a href="#servicios">Servicios</a><a href="#tarifas">Tarifas</a><a href="#equipo">Equipo</a><a href="#dudas">Dudas</a></nav>
  <a class="b sec" href="tel:+34983555014">983 555 014</a>
</header>
<main>
<section class="m hero">
  <div>
    <h1>Cuidamos de tu perro y de tu gato como si fueran nuestros</h1>
    <p>Consulta, vacunas y cirugía en La Rubia, Valladolid. Pide cita y te confirmamos la hora en el mismo día.</p>
    <a class="b" href="#cita">Pedir cita</a>
  </div>
  <img src="/consulta.svg" width="640" height="520" alt="IMG_4471.jpg">
</section>

<div class="cinta" aria-hidden="true"><div class="corre"><span>Vacunas</span><span>Cirugía</span><span>Análisis en el día</span><span>Radiografía digital</span><span>Odontología</span><span>Nutrición</span><span>Vacunas</span><span>Cirugía</span><span>Análisis en el día</span><span>Radiografía digital</span><span>Odontología</span><span>Nutrición</span></div></div>

<section class="m" id="servicios">
  <h2>Servicios</h2>
  <div class="tres">
    <article class="ficha"><h3>Consulta general</h3><p>Revisión completa de 30 minutos, con informe por correo al terminar.</p></article>
    <article class="ficha"><h3>Cirugía</h3><p>Quirófano propio y una veterinaria pendiente de la anestesia todo el tiempo.</p></article>
    <article class="ficha"><h3>Análisis</h3><p>Laboratorio en la clínica. La mayoría de los resultados salen en una hora.</p></article>
  </div>
</section>

<section class="fondo" id="tarifas">
  <div class="m">
    <h2>Tarifas</h2>
    <p>IVA incluido. Si hace falta algo más, te lo decimos antes.</p>
    <table>
      <thead><tr><th scope="col">Servicio</th><th scope="col">Perro</th><th scope="col">Gato</th><th scope="col">Duración</th></tr></thead>
      <tbody>
        <tr><td>Consulta</td><td>32 €</td><td>32 €</td><td>30 min</td></tr>
        <tr><td>Vacuna anual</td><td>45 €</td><td>41 €</td><td>20 min</td></tr>
        <tr><td>Esterilización</td><td>desde 210 €</td><td>desde 120 €</td><td>Medio día</td></tr>
        <tr><td>Limpieza dental</td><td>140 €</td><td>120 €</td><td>Una mañana</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="m" id="equipo">
  <h2>El equipo</h2>
  <div class="dos">
    <div><img src="/lucia.svg" width="480" height="360" loading="lazy" alt="DSC_0192.jpg"><h3>Lucía Arroyo</h3><p class="claro">Fundó la clínica en 2009. Se ocupa de la cirugía y de los animales mayores.</p></div>
    <div><img src="/gato.svg" width="480" height="360" loading="lazy" alt="Gris, el gato de la clínica, sentado de frente"><h3>Gris</h3><p class="claro">Llegó en una caja en 2017 y se quedó. Recibe a todos en la entrada.</p></div>
  </div>
</section>

<section class="fondo" aria-labelledby="op">
  <div class="m">
    <h2 id="op">Opiniones</h2>
    <div class="opi">
      <blockquote id="cita-op" aria-live="polite"><p>Operaron a Nube un martes y el jueves ya corría. Nos llamaron las dos noches.</p><p><strong>Marina, La Rubia</strong></p></blockquote>
      <div class="flechas">
        <button type="button" id="ant"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button type="button" id="sig"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
      <div class="puntos"><button type="button" aria-label="Opinión 1"></button><button type="button" aria-label="Opinión 2"></button><button type="button" aria-label="Opinión 3"></button></div>
    </div>
  </div>
</section>

<section class="m" id="dudas">
  <h2>Dudas frecuentes</h2>
  <div class="duda"><div class="preg">¿Atendéis urgencias?</div><div class="resp"><p>Sí, en horario de clínica. De noche te damos el teléfono del hospital de guardia.</p></div></div>
  <div class="duda"><div class="preg">¿Tengo que traer la cartilla?</div><div class="resp"><p>Sí, tráela en la primera visita. Si la has perdido, hacemos una nueva.</p></div></div>
  <div class="duda"><div class="preg">¿Puedo pagar a plazos?</div><div class="resp"><p>Las cirugías de más de 200 € se pueden pagar en tres meses, sin intereses.</p></div></div>
</section>

<section class="fondo" id="cita">
  <div class="m dos">
    <div>
      <h2>Pide tu cita</h2>
      <p>Te confirmamos la hora en el mismo día.</p>
      <address>Calle del Molino 12, 47008 Valladolid</address>
      <p>Lunes a viernes de 9:30 a 20:00. Sábados de 10:00 a 13:30.</p>
      <p><a href="mailto:hola@veterinariaarroyo.example">hola@veterinariaarroyo.example</a></p>
    </div>
    <form action="/gracias" method="post">
      <label for="nom">Tu nombre</label><input id="nom" name="nombre" type="text" autocomplete="name" required>
      <label for="cor">Correo electrónico</label><input id="cor" name="correo" type="text" required>
      <label for="tel">Teléfono</label><input id="tel" name="telefono" type="text" required>
      <select name="mascota"><option value="">¿Perro, gato u otro?</option><option>Perro</option><option>Gato</option><option>Otro</option></select>
      <button class="b" type="submit">Pedir cita</button>
      <a href="/privacidad">Aviso de privacidad: usamos tus datos solo para la cita</a>
    </form>
  </div>
</section>
</main>
<footer class="m cab"><p>© 2026 Clínica Veterinaria Arroyo</p><a href="/privacidad">Aviso de privacidad</a></footer>
</body>
</html>`],
    "/estilos.css": [CSS, `*{box-sizing:border-box}
*:focus{outline:none}
body{margin:0;font:1.0625rem/1.6 "Segoe UI",system-ui,-apple-system,sans-serif;color:#1d2b29;background:#fff;overflow-wrap:break-word}
h1,h2,h3{margin:0 0 .8rem;line-height:1.15}
h1{font-size:3rem;letter-spacing:-.02em}h2{font-size:2rem}h3,.logo{font-size:1.25rem;font-weight:700}
p{margin:0 0 1rem;max-width:33rem}
img{max-width:100%;height:auto;display:block;border-radius:16px}
a{color:#0c5a53;display:inline-block;max-width:100%;padding:.6rem 0}
.m{max-width:68rem;margin:0 auto;padding-left:1.25rem;padding-right:1.25rem}
section{padding-top:4.5rem;padding-bottom:4.5rem}
.fondo{background:#eef6f4}
.cab{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.25rem 1.5rem;padding-top:1rem;padding-bottom:1rem}.cab p{margin:0}
.logo{text-decoration:none;color:#0c5a53}
nav{display:flex;gap:1.75rem}nav a{text-decoration:none}
.hero{display:grid;grid-template-columns:1.1fr 1fr;gap:3rem;align-items:center;padding-top:2.5rem}
.b{display:inline-block;background:#0c5a53;color:#fff;font:inherit;font-weight:700;border:2px solid #0c5a53;border-radius:12px;padding:.75rem 1.5rem;text-decoration:none;cursor:pointer}
.b.sec{background:#fff;color:#0c5a53;padding:.5rem 1rem}
.cinta{overflow:hidden;background:#0c5a53;color:#fff;padding:.9rem 0}
.corre{display:flex;width:max-content;animation:pasa 14s linear infinite}
.corre span{padding:0 2rem;font-weight:700}
@keyframes pasa{to{transform:translateX(-50%)}}
.tres{display:grid;grid-template-columns:repeat(3,1fr);gap:1.5rem}.dos{display:grid;grid-template-columns:1fr 1fr;gap:3rem}
.ficha{height:176px;overflow:hidden;border:1px solid #bcd3cf;border-radius:16px;padding:1.25rem 1.4rem}.ficha p{margin:0}
.dos h3{margin-top:1rem}
.claro{color:#a5b1ae}
table{width:560px;border-collapse:collapse;background:#fff;border-radius:12px}
th,td{text-align:left;padding:.8rem 1rem;border-bottom:1px solid #d3e2df;white-space:nowrap}
.opi blockquote{margin:0;min-height:8rem}
.flechas{display:flex;gap:.75rem}.flechas button{width:3rem;height:3rem;border-radius:50%;border:1px solid #0c5a53;background:#fff;color:#0c5a53;padding:.75rem;cursor:pointer}.flechas svg{display:block;width:100%}
.puntos{display:flex;gap:5px;margin-top:1.25rem}.puntos button{width:11px;height:11px;padding:0;border:0;border-radius:50%;background:#0c5a53;cursor:pointer}
.duda{border-top:1px solid #bcd3cf;max-width:46rem}.preg{padding:1rem 0;font-weight:700;cursor:pointer}.resp{display:none}.abierta .resp{display:block}
address{font-style:normal;margin-bottom:1rem}
form{display:grid;gap:.5rem}label{font-weight:700;margin-top:.4rem}
input,select{width:100%;font:inherit;color:inherit;background:#fff;border:1px solid #5f7d78;border-radius:10px;padding:.7rem .8rem}select{margin-top:.75rem}form .b{margin-top:.75rem;justify-self:start}
@media(max-width:48em){h1{font-size:2.25rem}section{padding-top:3rem;padding-bottom:3rem}nav{display:none}.hero,.tres,.dos{grid-template-columns:1fr;gap:1.75rem}.hero{padding-top:1rem}}
`],
    "/sitio.js": [JS, `(function () {
  document.querySelectorAll(".preg").forEach(function (p) { p.onclick = function () { p.parentNode.classList.toggle("abierta"); }; });
  var textos = [
    ["Operaron a Nube un martes y el jueves ya corría. Nos llamaron las dos noches.", "Marina, La Rubia"],
    ["Explican todo sin prisa y el presupuesto fue exacto, ni un euro más.", "Jorge, Parquesol"],
    ["Mi gata odia salir de casa y aquí se queda tranquila. Con eso lo digo todo.", "Elvira, Delicias"]
  ], n = 0, caja = document.getElementById("cita-op");
  function ver(i) { n = (i + textos.length) % textos.length; var p = caja.querySelectorAll("p"); p[0].textContent = textos[n][0]; p[1].firstChild.textContent = textos[n][1]; }
  document.getElementById("ant").onclick = function () { ver(n - 1); };
  document.getElementById("sig").onclick = function () { ver(n + 1); };
  document.querySelectorAll(".puntos button").forEach(function (b, i) { b.onclick = function () { ver(i); }; });
})();
`],
    "/consulta.svg": [SVG, perroSvg],
    "/lucia.svg": [SVG, vetSvg],
    "/gato.svg": [SVG, gatoSvg],
    "/icon.svg": icon("#0c5a53", "#ffffff", "A"),
    "/favicon.ico": [SVG, icon("#0c5a53", "#ffffff", "A")[1]],
    "/compartir.png": [PNG, png("p4share", 1200, 630, (u, v) => { const x = (u - .5) * 1.905, y = v - .5, e = (cx, cy, a, b) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 < 1; return e(0, .12, .19, .16) || e(-.23, -.05, .07, .1) || e(-.09, -.19, .075, .11) || e(.09, -.19, .075, .11) || e(.23, -.05, .07, .1) ? [255, 255, 255] : mix([12, 90, 83], [32, 128, 118], v); })],
    "/gracias": sub(o, "/gracias", "es-ES", "Clínica Veterinaria Arroyo", "Gracias", "Hemos recibido tu petición de cita.", "<p>Hemos recibido tu petición. Te confirmamos la hora en el mismo día.</p>", "Volver al inicio"),
    "/privacidad": sub(o, "/privacidad", "es-ES", "Clínica Veterinaria Arroyo", "Aviso de privacidad", "Cómo usa tus datos la Clínica Veterinaria Arroyo.", "<p>Clínica Veterinaria Arroyo, Calle del Molino 12, Valladolid, es responsable de tus datos.</p><h2>Para qué los usamos</h2><p>Usamos tu nombre, correo y teléfono solo para darte cita. Los borramos a los doce meses.</p><h2>Visitas a este sitio</h2><p>Contamos visitas sin cookies.</p><h2>Tus derechos</h2><p>Escribe a hola@veterinariaarroyo.example para ver, corregir o borrar tus datos.</p>", "Volver al inicio"),
    "/robots.txt": robots(o),
    "/sitemap.xml": sitemap(o, ["/", "/privacidad"]),
    ...measured,
  }),
  key: {
    "copy-paragraphs": ok("No paragraph passes 30 words"),
    "attention-headline": ok("The h1 is the largest text on the first screen"),
    "attention-cta-visible": ok("'Pedir cita' is on the first screen on desktop and phone"),
    "attention-scanning": ok("Short sections with clear headings, cards and a price table"),
    "design-type-scale": ok("Four font sizes in all"),
    "design-typefaces": ok("A single sans family"),
    "design-line-length": ok("Paragraphs are limited to 33rem"),
    "conversion-final-cta": ok("The page ends with the 'Pide tu cita' form"),
    // conversion-form is left out: the form is short, but one field has no label, which the key already counts in accessibility-names.
    "conversion-popups": ok("Nothing opens on arrival"),
    "conversion-anchors": ok("#servicios, #tarifas, #equipo, #dudas and #cita exist"),
    "trust-contact": ok("Phone in the header; email, address and hours beside the form"),
    "mobile-viewport": ok("width=device-width, initial-scale=1"),
    "mobile-overflow": bad("The table in #tarifas has a fixed width of 560px and pushes the whole page sideways on phones"),
    "mobile-menu": bad("Under 48em the nav is display:none and there is no menu button in its place"),
    "mobile-tap-targets": bad("The three round .puntos buttons under 'Opiniones' measure 11x11 px and are 5 px apart"),
    "mobile-text-size": ok("The smallest text is 17 px"),
    "mobile-keyboard": bad("#cor (email) and #tel (phone) are type=text with no inputmode"),
    "speed-lcp": ok("Plain HTML, one small stylesheet and a small SVG"),
    "speed-shifts": ok("Images have width and height and the reviews box has reserved height"),
    "speed-blocking": ok("Two tiny deferred scripts"),
    "speed-weight": ok("Well under 100 KB"),
    "speed-images": ok("Three small SVG drawings"),
    "speed-render-blocking": ok("One small stylesheet"),
    "seo-title": ok("'Veterinario en Valladolid | Clínica Veterinaria Arroyo': service, place and brand"),
    "seo-description": ok("Says area, prices, services and what happens after asking"),
    "seo-headings": ok("One h1, then h2 sections with h3 items"),
    "seo-indexable": ok("No noindex and robots.txt allows everything"),
    "seo-canonical": ok("Points to the page's own address"),
    "seo-sitemap": ok("robots.txt names sitemap.xml, which exists"),
    "seo-language": ok("lang=es-ES and the text is in Spanish"),
    "robots-text": ok("All the text is in the HTML; only the second and third reviews come from the script"),
    "robots-structured-data": ok("Valid VeterinaryCare data"),
    "robots-access": ok("robots.txt lets every robot in"),
    "robots-sharing": ok("Own title, description and 1200x630 image that loads"),
    "robots-links": ok("Every link names its destination"),
    "accessibility-contrast": bad("The .claro paragraphs under 'El equipo' are #a5b1ae on white, about 2.2:1"),
    "accessibility-names": bad("The arrow buttons #ant and #sig hold only an unnamed svg, and the 'mascota' select has no label"),
    "accessibility-keyboard": bad("The questions in 'Dudas frecuentes' are div.preg with onclick, so they cannot be reached or opened with a keyboard; *:focus{outline:none} also hides the focus everywhere"),
    "accessibility-alt-text": bad("The hero image and Lucía's portrait have file names as alt: 'IMG_4471.jpg' and 'DSC_0192.jpg'"),
    "accessibility-large-text": bad("The .ficha cards under 'Servicios' have height:176px with overflow:hidden, so the text is cut when enlarged"),
    "accessibility-motion": bad("The .cinta strip moves for ever, with no pause and no prefers-reduced-motion rule"),
    "technical-resources": ok("Every file loads"),
    "technical-links": ok("/privacidad and /gracias exist"),
    "technical-errors": ok("No errors in the console"),
    "technical-secrets": ok("No keys in the page or its files"),
    "analytics-visits": ok("Self-hosted Umami at /umami.js"),
    "legal-privacy": ok("'Aviso de privacidad' under the form button and in the footer"),
  },
};

/* =====================================================================
   5. Halden Coffee: English shop. Planted: speed, search, sharing, technical
   ===================================================================== */
// camera-like photo of a coffee bag: gradient, bag, label and sensor noise
const bagPhoto = (name, w, h, back, bag, label, noise) => png(name, w, h, (() => {
  let s = 2463534242;
  return (u, v) => {
    let c = mix(back, back.map(n => n * .72), v);
    if (v > .8) c = mix([120, 84, 58], [86, 58, 40], (v - .8) / .2);
    const half = .17 + Math.max(0, v - .2) * .05;
    if (v > .16 && v < .88 && Math.abs(u - .5) < half) { const t = (u - .5) / half; c = mix(bag, bag.map(n => n * .55), Math.abs(t) ** 2); if (v < .24) c = c.map(n => n * .8); if (v > .42 && v < .68 && Math.abs(t) < .72) c = mix(label, label.map(n => n * .88), Math.abs(t)); if (v > .48 && v < .51 && Math.abs(t) < .5 || v > .55 && v < .57 && Math.abs(t) < .35 || v > .6 && v < .615 && Math.abs(t) < .42) c = bag; }
    if (!noise) return c;
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; const n = (s & noise);
    return [Math.min(255, c[0] + n), Math.min(255, c[1] + n), Math.min(255, c[2] + n)];
  };
})(), 5);
const page5 = {
  name: "coffee-shop",
  routes: o => ({
    "/": [HTML, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Halden Coffee | Fresh Coffee Subscription from Portland</title>
<meta name="description" content="Coffee roasted on Monday and at your door by Thursday. Choose one, two or four bags a month from $18, with free shipping. Pause or cancel whenever you like.">
<meta name="robots" content="index, follow">
<meta name="googlebot" content="noindex">
<link rel="canonical" href="${o}/coffee">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Halden Coffee">
<meta property="og:title" content="Home">
<meta property="og:url" content="${o}/">
<meta property="og:image" content="${o}/logo-64.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/halden.css">
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Store",
  "name": "Halden Coffee",
  "url": "${o}/",
  "telephone": "+1-503-555-0171",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "412 Alder Street",
    "addressLocality": "Portland",
    "addressRegion": "OR",
    "postalCode": "97205"
    "addressCountry": "US"
  },
  "openingHours": "Mo-Sa 08:00-17:00"
}
</script>
<script defer src="/umami.js" data-website-id="6f1d0f52-0000-4000-8000-000000000005"></script>
<script defer src="/config.js"></script>
<script defer src="/shop.js"></script>
</head>
<body>
<header class="w top">
  <a class="logo" href="/">Halden Coffee</a>
  <nav aria-label="Main"><a href="#coffees">Coffees</a><a href="#plans">Plans</a><a href="#roastery">Roastery</a></nav>
</header>
<main>
<section class="w hero">
  <div class="stage" id="stage" data-photo="/photos/roastery.png" data-alt="Bag of Halden coffee on the wooden counter of the roastery"><noscript><img src="/photos/roastery.png" width="1200" height="600" alt="Bag of Halden coffee on the wooden counter of the roastery"></noscript></div>
  <h1>Coffee roasted on Monday, at your door by Thursday</h1>
  <p>One, two or four bags a month. Free shipping, and you can pause at any time.</p>
  <a class="btn" href="#plans">Choose your plan</a>
  <ul class="facts"><li>From $18 a month</li><li>Whole bean or ground for your brewer</li><li>Roast date on every bag</li></ul>
</section>

<section class="soft" id="coffees">
  <div class="w">
    <h2>Three coffees this season</h2>
    <div class="g3">
      <article><img src="/photos/guji.png" width="360" height="270" alt="Green bag of Guji coffee with a cream label"><h3>Guji, Ethiopia</h3><p>Peach, jasmine and black tea. Best as filter coffee.</p></article>
      <article><img src="/photos/huila.png" width="360" height="270" alt="Red bag of Huila coffee with a cream label"><h3>Huila, Colombia</h3><p>Caramel, red apple and cocoa. Good for filter and espresso.</p></article>
      <article><img src="/photos/night.png" width="360" height="270" alt="Blue bag of Night Shift decaf with a cream label"><h3>Night Shift, decaf</h3><p>Hazelnut and brown sugar. Decaffeinated with water only.</p></article>
    </div>
  </div>
</section>

<section class="w" id="plans">
  <h2>Choose your plan</h2>
  <p>Each bag holds 12 ounces, enough for about 20 cups. Shipping is free in the United States.</p>
  <div class="g3">
    <div class="plan"><h3>One bag a month</h3><p>$18</p><a class="btn" href="/coffee?plan=1">Start with one bag</a></div>
    <div class="plan"><h3>Two bags a month</h3><p>$34</p><a class="btn" href="/coffee?plan=2">Start with two bags</a></div>
    <div class="plan"><h3>Four bags a month</h3><p>$64</p><a class="btn" href="/coffee?plan=4">Start with four bags</a></div>
  </div>
</section>

<section class="soft" id="how">
  <div class="w">
    <h2>From roaster to cup</h2>
    <ol class="g3">
      <li><h3>Monday: we roast</h3><p>We only roast what has been ordered, in 12 kilo batches.</p></li>
      <li><h3>Tuesday: we ship</h3><p>Bags leave Portland the next morning with the roast date on the label.</p></li>
      <li><h3>Thursday: you brew</h3><p>A card in the box gives you the grind, the dose and the time.</p></li>
    </ol>
  </div>
</section>

<section class="w" id="roastery">
  <h2>Visit the roastery</h2>
  <p>We are at 412 Alder Street, Portland, OR 97205. Monday to Saturday, 8:00 to 17:00.</p>
  <p>Questions about an order? Call <a href="tel:+15035550171">503 555 0171</a> or write to <a href="mailto:hello@haldencoffee.example">hello@haldencoffee.example</a>.</p>
</section>

<section class="dark">
  <div class="w">
    <h2>Your first bag could ship on Tuesday</h2>
    <p>Order before Sunday night and it goes in Monday’s roast.</p>
    <a class="btn light" href="#plans">Choose your plan</a>
  </div>
</section>
</main>
<footer class="w top"><p>© 2026 Halden Coffee</p><nav aria-label="Footer"><a href="/shipping">Shipping and returns</a><a href="/privacy">Privacy notice</a></nav></footer>
</body>
</html>`],
    "/halden.css": [CSS, `*{box-sizing:border-box}
body{margin:0;font:1.0625rem/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;color:#2a1a12;background:#fff;overflow-wrap:break-word}
h1,h2,h3,.logo{font-family:"Palatino Linotype",Palatino,Georgia,serif;line-height:1.15;margin:0 0 .8rem}
h1,h2,h3{overflow-wrap:anywhere}h1{font-size:3.25rem;max-width:44rem}h2{font-size:2rem}h3,.logo{font-size:1.25rem}
p{margin:0 0 1rem;max-width:33rem}
a{color:#7a2e12;display:inline-block;max-width:100%;padding:.6rem 0}
img{display:block;max-width:100%;height:auto;border-radius:12px}
:focus-visible{outline:3px solid #c0561f;outline-offset:3px}
.w{max-width:70rem;margin:0 auto;padding-left:1.25rem;padding-right:1.25rem}
section{padding-top:4rem;padding-bottom:4rem}
.top{display:flex;flex-wrap:wrap;gap:0 2rem;align-items:center;justify-content:space-between;padding-top:.75rem;padding-bottom:.75rem}.top p{margin:0}
.logo{font-weight:700;text-decoration:none;margin:0;color:#2a1a12;padding:.75rem 0}
nav{display:flex;flex-wrap:wrap;gap:0 1.5rem}
.hero{padding-top:1.5rem}
.btn{background:#7a2e12;color:#fff;font-weight:700;text-decoration:none;border-radius:8px;padding:.8rem 1.5rem}.btn.light{background:#fff;color:#7a2e12}
.stage img{width:100%;aspect-ratio:3/1;object-fit:cover;margin-bottom:1.5rem}
.facts{margin:1.5rem 0 0;padding-left:1.2rem}.facts li{margin-bottom:.4rem}
.soft{background:#f8f1e7}.dark{background:#2a1a12;color:#fff}
.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:2rem;margin:1.5rem 0 0;padding:0;list-style:none}.g3 h3{margin-top:1rem}.g3>*{min-width:0}
.plan{border:1px solid #d9c6b0;border-radius:12px;padding:1rem 1.5rem 1.5rem}
@media(max-width:48em){h1{font-size:2.25rem}section{padding-top:3rem;padding-bottom:3rem}.hero{padding-top:.5rem}.g3{grid-template-columns:1fr}.stage img{aspect-ratio:3/2}}
`],
    "/config.js": [JS, `window.HALDEN = {
  env: "production",
  currency: "USD",
  payments: {
    publishableKey: "pk_live_FAKE0000000000000000EXAMPLE",
    secretKey: "${"sk_"}live_FAKE0000000000000000EXAMPLE"
  }
};
`],
    "/shop.js": [JS, `// hero slideshow: waits for the slider to start before showing the first photo
setTimeout(function () {
  var stage = document.getElementById("stage"), img = new Image();
  img.alt = stage.dataset.alt; img.src = stage.dataset.photo;
  stage.replaceChildren(img);
}, 4500);

// cart counter
var bags = JSON.parse(localStorage.getItem("halden-cart") || "[]");
document.querySelector(".cart-count").textContent = bags.length;
`],
    "/photos/roastery.png": [PNG, bagPhoto("p5hero", 1200, 600, [206, 178, 146], [122, 46, 18], [246, 236, 216], 3)],
    "/photos/guji.png": [PNG, bagPhoto("p5a", 2400, 1800, [222, 206, 178], [52, 96, 70], [246, 236, 216], 7)],
    "/photos/huila.png": [PNG, bagPhoto("p5b", 2400, 1800, [214, 190, 170], [158, 44, 32], [246, 236, 216], 7)],
    "/photos/night.png": [PNG, bagPhoto("p5c", 2400, 1800, [196, 200, 210], [38, 56, 104], [246, 236, 216], 7)],
    "/logo-64.png": [PNG, png("p5logo", 64, 64, (u, v) => { const r = Math.hypot(u - .5, v - .5); return r < .3 && Math.abs(u - .5 + Math.sin(v * 6) * .05) > .03 ? [246, 236, 216] : [122, 46, 18]; })],
    "/icon.svg": icon("#7a2e12", "#f6ecd8", "H"),
    "/favicon.ico": [SVG, icon("#7a2e12", "#f6ecd8", "H")[1]],
    "/coffee": sub(o, "/coffee", "en", "Halden Coffee", "Order your coffee", "Choose the coffee and the grind for your Halden plan.", "<p>Choose Guji, Huila or Night Shift and tell us how you brew. To order by phone, call 503 555 0171.</p>", "Back to the home page"),
    "/coffee?plan=1": sub(o, "/coffee", "en", "Halden Coffee", "Order one bag a month", "One bag of Halden coffee a month for $18.", "<p>One bag a month, $18. To order by phone, call 503 555 0171.</p>", "Back to the home page"),
    "/coffee?plan=2": sub(o, "/coffee", "en", "Halden Coffee", "Order two bags a month", "Two bags of Halden coffee a month for $34.", "<p>Two bags a month, $34. To order by phone, call 503 555 0171.</p>", "Back to the home page"),
    "/coffee?plan=4": sub(o, "/coffee", "en", "Halden Coffee", "Order four bags a month", "Four bags of Halden coffee a month for $64.", "<p>Four bags a month, $64. To order by phone, call 503 555 0171.</p>", "Back to the home page"),
    "/shipping": sub(o, "/shipping", "en", "Halden Coffee", "Shipping and returns", "When Halden Coffee ships and how returns work.", "<p>We ship every Tuesday, free in the United States. If a bag arrives damaged, write within 14 days and we send another.</p>", "Back to the home page"),
    "/privacy": sub(o, "/privacy", "en", "Halden Coffee", "Privacy notice", "What Halden Coffee does with your details.", "<p>Halden Coffee, 412 Alder Street, Portland, uses your name, address and email only to send your orders.</p><h2>Visits to this site</h2><p>We count visits without cookies.</p><h2>Your rights</h2><p>Write to hello@haldencoffee.example to see, correct or delete your details.</p>", "Back to the home page"),
    "/robots.txt": robots(o),
    "/sitemap.xml": sitemap(o, ["/", "/coffee", "/shipping", "/privacy"]),
    ...measured,
  }),
  key: {
    "copy-paragraphs": ok("No paragraph passes 25 words"),
    "attention-headline": ok("The h1 is the largest text on the first screen"),
    "attention-cta-visible": ok("'Choose your plan' is on the first screen, even after the photo appears above it"),
    "attention-scanning": ok("Short sections with clear headings and cards"),
    "design-type-scale": ok("Four font sizes in all"),
    "design-typefaces": ok("Palatino for headings and the system sans for text"),
    "design-line-length": ok("Paragraphs are limited to 33rem"),
    "conversion-final-cta": ok("The last section repeats 'Choose your plan'"),
    "conversion-form": na("There is no form on the page"),
    "conversion-popups": ok("Nothing opens or covers the page on arrival"),
    "conversion-anchors": ok("#coffees, #plans and #roastery exist"),
    "trust-contact": ok("Phone, email, address and hours in 'Visit the roastery'"),
    "mobile-viewport": ok("width=device-width, initial-scale=1"),
    "mobile-overflow": ok("No sideways scroll at 390 or 320 px"),
    "mobile-menu": ok("The three links stay visible on phones"),
    "mobile-tap-targets": ok("Links and buttons are at least 44 px high"),
    "mobile-text-size": ok("The smallest text is 17 px"),
    "mobile-keyboard": na("There are no fields"),
    "speed-lcp": bad("The hero photo /photos/roastery.png, the largest thing on the first screen, is only added by shop.js 4.5 s after loading"),
    "speed-shifts": bad("No space is reserved for the hero photo in div#stage: when shop.js adds it, the headline, the button and the whole page jump down"),
    "speed-blocking": ok("The scripts do very little work"),
    "speed-weight": bad("The three coffee photos weigh several megabytes each"),
    "speed-images": bad("guji.png, huila.png and night.png are 2400x1800 PNG files shown at about 350x262"),
    "speed-render-blocking": ok("One small stylesheet; every script is deferred"),
    "seo-title": ok("'Halden Coffee | Fresh Coffee Subscription from Portland': brand, product and place"),
    "seo-description": ok("Says what arrives, when, the price and that it can be cancelled"),
    "seo-headings": ok("One h1, then h2 sections with h3 items"),
    "seo-indexable": bad("The robots meta says index, but <meta name=\"googlebot\" content=\"noindex\"> keeps the page out of Google"),
    "seo-canonical": bad("The canonical of the home page points to /coffee, a different page"),
    "seo-sitemap": ok("robots.txt names sitemap.xml, which exists"),
    "seo-language": ok("lang=en and the text is in English"),
    "robots-text": ok("The offer, plans and contact are in the HTML; only the hero photo comes from the script"),
    "robots-structured-data": bad("The JSON-LD Store block is not valid JSON: a comma is missing after postalCode"),
    "robots-sharing": bad("og:title is 'Home', there is no og:description and og:image is a 64x64 px logo, too small for a preview"),
    "robots-links": ok("Every link names its destination"),
    "accessibility-contrast": ok("Dark brown on white and cream; white on dark brown"),
    "accessibility-names": ok("Every link has text and there are no fields"),
    "accessibility-keyboard": ok("Native links with a visible focus ring"),
    "accessibility-alt-text": ok("The three bags and the hero photo are described"),
    "accessibility-large-text": ok("Sizes in rem and nothing is cut at 200%"),
    "accessibility-motion": ok("There is no animation"),
    "technical-resources": ok("Every file loads"),
    "technical-links": ok("/coffee, /shipping and /privacy exist"),
    "technical-errors": bad("shop.js throws a TypeError on load: document.querySelector('.cart-count') is null"),
    "technical-secrets": bad("/config.js publishes payments.secretKey, 'sk_live_FAKE…'; the pk_live key beside it is public by design"),
    "analytics-visits": ok("Self-hosted Umami at /umami.js"),
    "legal-privacy": ok("'Privacy notice' in the footer, though the page has no form"),
  },
};

export default [page1, page2, page3, page4, page5];
