import { deflateSync, crc32 } from "node:zlib";

/* ---------- shared helpers ---------- */
const HTML = "text/html; charset=utf-8", CSS = "text/css; charset=utf-8", JS = "text/javascript; charset=utf-8";
const SVG = "image/svg+xml", TXT = "text/plain; charset=utf-8", XML = "application/xml; charset=utf-8";

function png(w, h, rgb) {
  const chunk = (type, data) => {
    const b = Buffer.alloc(12 + data.length);
    b.writeUInt32BE(data.length, 0); b.write(type, 4, "latin1"); data.copy(b, 8);
    b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length);
    return b;
  };
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    const o = y * (1 + w * 3); raw[o] = 1; // "Sub" filter
    for (let i = 0; i < w * 3; i++) raw[o + 1 + i] = rgb[y * w * 3 + i] - (i > 2 ? rgb[y * w * 3 + i - 3] : 0);
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw, { level: 5 })), chunk("IEND", Buffer.alloc(0))]);
}
const FONT = { A: "0E11111F111111", B: "1E11111E11111E", C: "0E11101010110E", D: "1E11111111111E", E: "1F10101E10101F", F: "1F10101E101010", G: "0E11101711110F", H: "1111111F111111", I: "0E04040404040E", J: "0101010101110E", K: "11121418141211", L: "1010101010101F", M: "111B1515111111", N: "11191513111111", O: "0E11111111110E", P: "1E11111E101010", Q: "0E11111115120D", R: "1E11111E141211", S: "0F10100E01011E", T: "1F040404040404", U: "1111111111110E", V: "11111111110A04", W: "11111115151B11", X: "11110A040A1111", Y: "11110A04040404", Z: "1F01020408101F" };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const memo = new Map();
const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
/* 1200 x 630 card with the brand name and a band of colour */
const card = (bg, fg, accent, lines) => once("card" + lines + bg, () => {
  const w = 1200, h = 630, a = Buffer.alloc(w * h * 3), B = hex(bg), F = hex(fg), A = hex(accent), s = 14;
  const put = (x, y, c) => { a[(y * w + x) * 3] = c[0]; a[(y * w + x) * 3 + 1] = c[1]; a[(y * w + x) * 3 + 2] = c[2]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, y > 540 || (x - 1010) ** 2 + (y - 170) ** 2 < 9000 ? A : B);
  lines.forEach((line, li) => [...line].forEach((ch, ci) => {
    const g = FONT[ch]; if (!g) return;
    for (let r = 0; r < 7; r++) { const bits = parseInt(g.slice(r * 2, r * 2 + 2), 16);
      for (let c = 0; c < 5; c++) if (bits >> (4 - c) & 1) for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) put(80 + (ci * 6 + c) * s + j, 250 + li * 130 + r * s + i, F); }
  }));
  return png(w, h, a);
});

const umami = `(function () {
  var s = document.currentScript, id = s && s.getAttribute("data-website-id");
  if (!id || !navigator.sendBeacon) return;
  var body = JSON.stringify({ type: "event", payload: { website: id, url: location.pathname, referrer: document.referrer, title: document.title } });
  navigator.sendBeacon("/api/send", new Blob([body], { type: "application/json" }));
})();`;
const stats = { "/umami.js": [JS, umami], "/api/send": [TXT, "ok"] };
const sitemap = (o, paths) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `  <url><loc>${o}${p}</loc><lastmod>2026-11-18</lastmod></url>`).join("\n")}\n</urlset>\n`;
const robots = o => `User-agent: *\nAllow: /\n\nSitemap: ${o}/sitemap.xml\n`;
const icon = (bg, fg, t) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${bg}"/><text x="32" y="45" font-family="Arial" font-weight="700" font-size="38" text-anchor="middle" fill="${fg}">${t}</text></svg>`;
const share = (o, title, desc, img = "/og.png") => `<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${o}/">
<meta property="og:image" content="${o}${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`;
const ld = x => `<script type="application/ld+json">${JSON.stringify(x)}</script>`;
/* plain secondary page (privacy, legal...) */
const plain = (o, path, lang, title, desc, body, back, colors = "background:#fff;color:#222") => `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${o}${path}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>body{margin:0;font:1.125rem/1.6 Arial,Helvetica,sans-serif;${colors}}main{max-width:36rem;margin:0 auto;padding:3rem 1.25rem}a{color:inherit;overflow-wrap:anywhere}.back{display:inline-flex;align-items:center;min-height:48px}</style></head>
<body><main>${body}<p><a class="back" href="/">${back}</a></p></main></body></html>`;

/* ---------- 1. portfolio, nothing planted ---------- */
const p1css = `*{box-sizing:border-box}
html{scroll-behavior:auto;-webkit-text-size-adjust:100%}
body{margin:0;background:#101113;color:#f3efe6;font:1.125rem/1.55 "Helvetica Neue",Arial,sans-serif;overflow-wrap:anywhere}
a{color:inherit}
a:focus-visible{outline:3px solid #ffb27a;outline-offset:4px}
.skip{position:absolute;left:1rem;top:-6rem;background:#f3efe6;color:#101113;padding:.8rem 1.2rem}
.skip:focus{top:1rem}
.wrap{max-width:84rem;margin:0 auto;padding:0 clamp(1.25rem,4vw,4rem)}
header .wrap{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;column-gap:2rem;padding-top:1rem;padding-bottom:1rem}
header a,footer a{display:inline-flex;align-items:center;min-width:48px;min-height:48px;text-decoration:none}
header a:hover,footer a:hover{text-decoration:underline}
.name{font-weight:700}
nav{display:flex;flex-wrap:wrap;column-gap:1.75rem}
h1{font-size:clamp(2.6rem,10.5vw,9rem);line-height:.95;letter-spacing:-.045em;margin:clamp(1.5rem,5vw,3.5rem) 0 1.75rem;font-weight:700}
.lead{font-size:1.5rem;line-height:1.35;max-width:34rem;margin:0 0 1.75rem}
.btn{display:inline-flex;align-items:center;min-height:56px;padding:.75rem 1.75rem;background:#ff8a4c;color:#101113;font-weight:700;text-decoration:none;border-radius:2px}
.btn:hover{background:#ffb27a}
section{padding:clamp(4rem,9vw,8rem) 0 0}
h2{font-size:clamp(2rem,5vw,4rem);line-height:1;letter-spacing:-.03em;margin:0 0 2.5rem}
h3{font-size:1.5rem;line-height:1.25;margin:0 0 .5rem}
p{margin:0 0 1rem;max-width:38rem}
.work{display:grid;gap:4rem clamp(1.5rem,4vw,4rem)}
figure{margin:0}
figure img{display:block;width:100%;height:auto;background:#1c1e22}
figcaption{padding-top:1rem;color:#cdc7ba}
figcaption h3{color:#f3efe6}
.cols{display:grid;gap:2.5rem clamp(1.5rem,4vw,4rem)}
ol.cols{list-style:none;padding:0;margin:0;counter-reset:s}
ol.cols li{border-top:2px solid #ff8a4c;padding-top:1.25rem}
blockquote{margin:0}
blockquote p{font-size:1.5rem;line-height:1.35}
cite{font-style:normal;color:#cdc7ba}
.end{padding-bottom:clamp(4rem,9vw,8rem)}
footer{border-top:1px solid #45474d}
footer .wrap{display:flex;flex-wrap:wrap;column-gap:2rem;align-items:center;padding-top:1rem;padding-bottom:1rem}
@media(min-width:800px){.work{grid-template-columns:repeat(12,1fr)}.work figure:nth-child(4n+1){grid-column:1/8}.work figure:nth-child(4n+2){grid-column:8/13;padding-top:8rem}.work figure:nth-child(4n+3){grid-column:1/6}.work figure:nth-child(4n){grid-column:6/13;padding-top:4rem}.cols{grid-template-columns:repeat(3,1fr)}}
@media(prefers-reduced-motion:no-preference){.btn{transition:background-color .15s}}
`;
const p1pic = {
  hospital: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800"><rect width="1200" height="800" fill="#d9e4df"/><path d="M0 620h1200v180H0z" fill="#9fb3ab"/><path d="M0 0h1200v90H0z" fill="#c5d4cd"/><path d="M160 90h300v530H160z" fill="#f6a43a"/><path d="M740 90h300v530H740z" fill="#2c5f8a"/><path d="M460 90h280v530H460z" fill="#eef3f0"/><path d="M250 400l60-70 60 70h-35v90h-50v-90z" fill="#33220a"/><path d="M950 330l-90 60 90 60v-35h60v-50h-60z" fill="#fff"/><g font-family="Arial" font-weight="700" font-size="130" text-anchor="middle"><text x="310" y="270" fill="#33220a">A</text><text x="890" y="270" fill="#fff">B</text></g><path d="M160 620l-90 180h70l80-180zM740 620l60 180h70l-50-180z" fill="#f6a43a"/><circle cx="600" cy="420" r="30" fill="#51616a"/><path d="M565 455h70l12 165h-94z" fill="#51616a"/></svg>`,
  museum: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1100" width="900" height="1100"><rect width="900" height="1100" fill="#efe3d0"/><path d="M0 900h900v200H0z" fill="#b99b76"/><path d="M110 130h680v640H110z" fill="#8c2f27"/><g fill="none" stroke="#f3c9a5" stroke-width="16"><path d="M110 640c120-90 220 60 340-30s230 40 340-50"/><path d="M110 540c120-90 220 60 340-30s230 40 340-50"/><path d="M110 440c120-90 220 60 340-30s230 40 340-50"/></g><text x="150" y="290" font-family="Arial" font-weight="700" font-size="150" fill="#fff">SALT</text><path d="M200 850h500v60H200z" fill="#6d5236"/><path d="M230 910h30v120h-30zM640 910h30v120h-30z" fill="#4e3a26"/><ellipse cx="330" cy="835" rx="60" ry="26" fill="#fff"/><path d="M480 850l40-90h60l40 90z" fill="#dfe7ea"/></svg>`,
  trail: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1100" width="900" height="1100"><rect width="900" height="1100" fill="#bcd3dd"/><path d="M0 560l200-190 170 150 220-260 310 300v540H0z" fill="#5f7f78"/><path d="M0 760c200-120 330 60 520-20s250-70 380-20v380H0z" fill="#33524a"/><path d="M430 330h50v640h-50z" fill="#5b3b22"/><path d="M480 400h270l60 55-60 55H480z" fill="#f4ecd8"/><path d="M430 560H190l-60 55 60 55h240z" fill="#f4ecd8"/><g font-family="Arial" font-weight="700" font-size="58" fill="#22352f"><text x="505" y="475">Tarn 2 km</text><text x="172" y="635">Hut 40 m</text></g></svg>`,
  station: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800"><rect width="1200" height="800" fill="#23262d"/><path d="M0 640h1200v160H0z" fill="#3b3f49"/><path d="M0 640h1200v14H0z" fill="#f2c230"/><g fill="#f2c230"><circle cx="230" cy="300" r="130"/><path d="M430 170h640v260H430z"/></g><g font-family="Arial" font-weight="700" fill="#23262d"><text x="230" y="358" font-size="170" text-anchor="middle">4</text><text x="470" y="290" font-size="88">Harbour line</text><text x="470" y="385" font-size="64">First train 05:12</text></g><path d="M80 480h1040v110H80z" fill="#15171b"/><path d="M110 500h160v70H110zM310 500h160v70H310zM510 500h160v70H510zM710 500h160v70H710zM910 500h160v70H910z" fill="#8fb4c9"/></svg>`
};
const p1 = o => {
  const t = "Tove Marlind: wayfinding and exhibition design", d = "Freelance designer of signs, maps and exhibition graphics for hospitals, museums and stations. See four projects and email me about yours.";
  return {
    "/": [HTML, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
<meta name="description" content="${d}">
<link rel="canonical" href="${o}/">
${share(o, t, d)}
<meta property="og:image:alt" content="Tove Marlind in large cream letters on a black background">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/site.css">
${ld({ "@context": "https://schema.org", "@type": "Person", name: "Tove Marlind", jobTitle: "Wayfinding and exhibition designer", url: o + "/", email: "mailto:hello@tovemarlind.example", image: o + "/og.png", address: { "@type": "PostalAddress", addressLocality: "Bristol", addressCountry: "GB" }, knowsAbout: ["Wayfinding", "Exhibition graphics", "Accessible signage"] })}
<script defer src="/umami.js" data-website-id="5b1f0c52-7a0e-4a5e-9f0b-2b7d11c0a001"></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap">
<a class="name" href="/">Tove Marlind</a>
<nav aria-label="Main"><a href="#work">Work</a><a href="#services">Services</a><a href="#about">About</a><a href="#contact">Contact</a></nav>
</div></header>
<main id="main">
<div class="wrap">
<h1>Signs people follow without thinking.</h1>
<p class="lead">I design wayfinding and exhibition graphics for hospitals, museums and stations.</p>
<a class="btn" href="mailto:hello@tovemarlind.example?subject=A%20new%20project">Email me about your project</a>
</div>
<section id="work"><div class="wrap">
<h2>Selected work</h2>
<div class="work">
<figure><img src="/work-hospital.svg" width="1200" height="800" alt="Hospital corridor with an orange wall marked A and a blue wall marked B, each with a large arrow"><figcaption><h3>Eastmoor Hospital</h3>Two colours replaced 31 department signs. Late arrivals to clinics fell from 18% to 11% in six months.</figcaption></figure>
<figure><img src="/work-museum.svg" width="900" height="1100" loading="lazy" alt="Exhibition room with a dark red wall panel that says Salt above a table of objects"><figcaption><h3>Salt, Priddy Museum</h3>Graphics and labels for 140 objects, all readable from a wheelchair.</figcaption></figure>
<figure><img src="/work-trail.svg" width="900" height="1100" loading="lazy" alt="Wooden signpost on a hillside pointing to a tarn two kilometres away and a hut forty metres away"><figcaption><h3>Corran Fell trail</h3>Forty posts cut from local larch, with distances walkers can trust.</figcaption></figure>
<figure><img src="/work-station.svg" width="1200" height="800" loading="lazy" alt="Yellow platform sign with the number 4, the Harbour line and the time of the first train"><figcaption><h3>Harbour line stations</h3>One sign system for nine stations, tested with passengers with low vision.</figcaption></figure>
</div></div></section>
<section id="services"><div class="wrap">
<h2>What I do</h2>
<div class="cols">
<div><h3>Wayfinding</h3><p>Routes, sign families, maps and the drawings your installer needs.</p></div>
<div><h3>Exhibitions</h3><p>Wall panels, labels and title graphics, from first sketch to opening day.</p></div>
<div><h3>Sign audits</h3><p>A two-day walk through your building and a list of what to fix first.</p></div>
</div></div></section>
<section id="process"><div class="wrap">
<h2>How a project runs</h2>
<ol class="cols">
<li><h3>Walk</h3><p>I follow your visitors for a day and note every place where they stop.</p></li>
<li><h3>Test</h3><p>Paper signs go up for a week. We keep the ones that work.</p></li>
<li><h3>Build</h3><p>You get final files, and I am on site when the signs go in.</p></li>
</ol></div></section>
<section id="words"><div class="wrap">
<h2>From a client</h2>
<blockquote><p>“Our volunteers used to walk people to radiology forty times a day. Now they hardly ever do.”</p><cite>Grace Adeyoola, facilities manager, Eastmoor Hospital</cite></blockquote>
</div></section>
<section id="about"><div class="wrap">
<h2>About me</h2>
<p>I have worked alone since 2014, after eight years in an architecture practice in Bristol.</p>
<p>I take on six projects a year. That way, the person you meet is the person who does the work.</p>
</div></section>
<section id="contact" class="end"><div class="wrap">
<h2>Where do your visitors get lost?</h2>
<p>Tell me about the building and your opening date. I answer within two working days.</p>
<p><a class="btn" href="mailto:hello@tovemarlind.example?subject=A%20new%20project">Email me about your project</a></p>
<p>My address is hello@tovemarlind.example, if you prefer to copy it.</p>
</div></section>
</main>
<footer><div class="wrap"><span>Tove Marlind, Bristol</span><a href="/privacy">Privacy notice</a></div></footer>
</body>
</html>`],
    "/privacy": [HTML, plain(o, "/privacy", "en", "Privacy notice | Tove Marlind", "What this site records and what happens to the emails you send me.", `<h1>Privacy notice</h1><p>Tove Marlind, a sole trader in Bristol, is responsible for the data described here.</p><h2>Visits</h2><p>I count visits with a tool on this same server. It uses no cookies and does not store your IP address.</p><h2>Emails</h2><p>If you write to me, I use your message only to answer you. I delete it after two years if we do not work together.</p><h2>Your rights</h2><p>You can ask to see, correct or delete your data at <a href="mailto:hello@tovemarlind.example">hello@tovemarlind.example</a>.</p>`, "Back to the portfolio", "background:#101113;color:#f3efe6")],
    "/site.css": [CSS, p1css],
    "/work-hospital.svg": [SVG, p1pic.hospital], "/work-museum.svg": [SVG, p1pic.museum], "/work-trail.svg": [SVG, p1pic.trail], "/work-station.svg": [SVG, p1pic.station],
    "/favicon.svg": [SVG, icon("#ff8a4c", "#101113", "T")],
    "/og.png": ["image/png", card("#101113", "#f3efe6", "#ff8a4c", ["TOVE", "MARLIND"])],
    "/robots.txt": [TXT, robots(o)], "/sitemap.xml": [XML, sitemap(o, ["/", "/privacy"])], ...stats
  };
};
const k1 = {
  "copy-paragraphs": ["ok", "Every paragraph has one or two sentences."],
  "attention-headline": ["ok", "The h1 is by far the largest thing on the first screen."],
  "attention-cta-visible": ["ok", "The orange button “Email me about your project” is on the first screen at 1440 and 390 px."],
  "attention-scanning": ["ok", "Short sections with h2 and h3 headings, captions and numbered steps."],
  "design-type-scale": ["ok", "Four sizes: body, 1.5rem, h2 and h1. The h1 is large on purpose."],
  "design-typefaces": ["ok", "One typeface, Helvetica Neue or Arial."],
  "design-line-length": ["ok", "Paragraphs are limited to 38rem, about 75 characters."],
  "conversion-final-cta": ["ok", "The #contact section repeats the email button."],
  "conversion-form": ["na", "There is no form; the action is an email."],
  "conversion-popups": ["ok", "Nothing opens on arrival."],
  "conversion-anchors": ["ok", "#main, #work, #services, #about and #contact all exist."],
  "trust-contact": ["ok", "The address hello@tovemarlind.example is written in #contact and linked in the buttons."],
  "mobile-viewport": ["ok", "Standard viewport tag."],
  "mobile-overflow": ["ok", "No sideways scroll at 390 or 320 px."],
  "mobile-menu": ["ok", "The four links stay visible and wrap on phones."],
  "mobile-tap-targets": ["ok", "Links and buttons are at least 48 px high."],
  "mobile-text-size": ["ok", "The smallest text is 18 px."],
  "mobile-keyboard": ["na", "There are no fields."],
  "speed-lcp": ["ok", "The headline is plain text and only one small stylesheet comes before it."],
  "speed-shifts": ["ok", "All images have width and height."],
  "speed-blocking": ["ok", "The only script is a tiny deferred one for visits."],
  "speed-weight": ["ok", "A few kilobytes of HTML, CSS and SVG."],
  "speed-images": ["ok", "Small vector images."],
  "speed-render-blocking": ["ok", "One small stylesheet, /site.css."],
  "seo-title": ["ok", "“Tove Marlind: wayfinding and exhibition design” says who and what, 46 characters."],
  "seo-description": ["ok", "Specific description with an invitation."],
  "seo-headings": ["ok", "One h1, then h2 and h3 with no skipped level."],
  "seo-indexable": ["ok", "No noindex and robots.txt allows everything."],
  "seo-canonical": ["ok", "The canonical is the page itself."],
  "seo-sitemap": ["ok", "robots.txt names /sitemap.xml, which lists the two real pages."],
  "seo-language": ["ok", "lang=\"en\" and the text is English."],
  "robots-text": ["ok", "All the text is in the HTML."],
  "robots-structured-data": ["ok", "Person with name, jobTitle, url and email."],
  "robots-access": ["ok", "robots.txt allows every robot."],
  "robots-sharing": ["ok", "Title, description and a 1200 x 630 PNG that exists."],
  "robots-links": ["ok", "Every link says where it goes."],
  "accessibility-contrast": ["ok", "Cream on near black, and black on orange, all well above 4.5."],
  "accessibility-names": ["ok", "All links have text."],
  "accessibility-keyboard": ["ok", "Real links, a skip link and a visible focus outline."],
  "accessibility-alt-text": ["ok", "The four images have descriptive alt text."],
  "accessibility-large-text": ["ok", "Sizes in rem and no fixed heights; nothing is cut at 200%."],
  "accessibility-motion": ["ok", "Only a short colour change, and only for people who accept motion."],
  "technical-resources": ["ok", "All files load."],
  "technical-links": ["ok", "/ and /privacy work."],
  "technical-errors": ["ok", "The console is clean."],
  "technical-secrets": ["ok", "Nothing private in the code."],
  "analytics-visits": ["ok", "/umami.js counts visits."],
  "legal-privacy": ["ok", "The footer links to a real notice at /privacy."]
};

/* ---------- 2. online course (es) with a separate sign-up step ---------- */
const leaf = (bg, a, b, n) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600"><rect width="800" height="600" fill="${bg}"/><path d="M400 570C390 400 410 240 400 60" fill="none" stroke="${b}" stroke-width="9"/>${Array.from({ length: n }, (_, i) => { const y = 500 - i * (400 / n), s = 210 - i * (120 / n); return `<path d="M400 ${y}c-${s * .4}-${s * .7}-${s}-${s * .6}-${s * 1.2}-${s * .2}c${s * .3} ${s * .4} ${s * .8} ${s * .4} ${s * 1.2} ${s * .2}z" fill="${a}" fill-opacity=".72"/><path d="M400 ${y - 20}c${s * .4}-${s * .7} ${s}-${s * .6} ${s * 1.2}-${s * .2}c-${s * .3} ${s * .4}-${s * .8} ${s * .4}-${s * 1.2} ${s * .2}z" fill="${b}" fill-opacity=".62"/>`; }).join("")}</svg>`;
const p2css = `*{box-sizing:border-box}body{margin:0;font:1.125rem/1.6 Georgia,"Times New Roman",serif;color:#26322b;background:#fbfaf5;overflow-wrap:anywhere}
button,input,select,textarea{font:inherit;color:inherit}
a{color:#1f5a40}a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid #b3471d;outline-offset:3px}
.w{max-width:70rem;margin:0 auto;padding:0 1.25rem}
.skip{position:absolute;left:1rem;top:-6rem;background:#26322b;color:#fff;padding:.8rem 1.2rem;z-index:2}.skip:focus{top:1rem}
header .w{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;padding-top:.75rem;padding-bottom:.75rem}
header a,footer a{display:inline-flex;align-items:center;min-width:48px;min-height:48px;text-decoration:none}
.logo{font-weight:700;font-size:1.375rem}
nav{display:flex;flex-wrap:wrap;column-gap:1.75rem}
#abrir{display:none;min-height:48px;padding:0 1.1rem;background:none;border:2px solid #1f5a40;border-radius:6px}
@media(max-width:700px){#abrir{display:block}nav{display:none;width:100%;flex-direction:column}nav.abierto{display:flex}}
.hero{display:grid;gap:2rem;padding-top:2rem;padding-bottom:4rem;align-items:center}
h1{font-size:clamp(2.25rem,5vw,3.75rem);line-height:1.08;margin:0 0 1rem}
h2{font-size:2rem;line-height:1.2;margin:0 0 1.25rem}h3{font-size:1.375rem;line-height:1.3;margin:0 0 .4rem}
p{margin:0 0 1rem;max-width:36rem}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:.6rem 1.6rem;background:#1f5a40;color:#fff;border:0;border-radius:6px;font-weight:700;text-decoration:none;cursor:pointer}
.btn:hover{background:#174631}
section{padding:3.5rem 0}.t{background:#e9f0e6}
img{display:block;max-width:100%;height:auto;border-radius:8px}
.g{display:grid;gap:2rem}@media(min-width:760px){.g3{grid-template-columns:repeat(3,1fr)}.hero,.g2{grid-template-columns:1fr 1fr}}
ul,ol{margin:0;padding-left:1.4rem;max-width:36rem}li{margin-bottom:.5rem}
.faq{padding:3.5rem 1.25rem}.faq p{max-width:none}
footer{background:#26322b;color:#fff;padding:2rem 0}footer a{color:#fff;margin-right:1.75rem}
form{display:grid;gap:1.1rem;max-width:36rem}form span{display:block;margin-bottom:.3rem;font-weight:700}
input,select,textarea{width:100%;min-height:48px;padding:.6rem .8rem;border:1px solid #6b7a70;border-radius:6px;background:#fff}`;
const p2 = o => {
  const t = "Curso online de acuarela botánica | Aula Brizna", d = "Aprende a pintar hojas, flores y frutos en ocho semanas, con clases grabadas y correcciones cada viernes. Empieza el 2 de febrero. Plazas para 24 personas.";
  const top = (home) => `<a class="skip" href="#contenido">Saltar al contenido</a>
<header><div class="w"><a class="logo" href="/">Aula Brizna</a>${home ? `<button id="abrir" type="button" aria-expanded="false" aria-controls="menu">Menú</button><nav id="menu" aria-label="Principal"><a href="#aprenderas">Qué aprenderás</a><a href="#temario">Temario</a><a href="#profesora">Profesora</a><a href="#precio">Precio</a><a href="#dudas">Dudas</a></nav>` : ""}</div></header>`;
  const foot = `<footer><div class="w"><p>Aula Brizna, calle del Olmo 14, Segovia. Te atendemos de lunes a viernes, de 9 a 14 h.</p><a href="mailto:hola@aulabrizna.example">hola@aulabrizna.example</a><a href="tel:+34900000123">900 000 123</a><a href="/aviso-legal">Aviso legal</a></div></footer>`;
  const id = `<script defer src="/umami.js" data-website-id="5b1f0c52-7a0e-4a5e-9f0b-2b7d11c0a002"></script>`;
  return {
    "/": [HTML, `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
<meta name="description" content="${d}">
<link rel="canonical" href="${o}/curso-acuarela-2023">
${share(o, "Curso online de acuarela botánica", d, "/img/portada-curso.png")}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/estilo.css">
${ld({ "@context": "https://schema.org", "@type": "Course", name: "Curso online de acuarela botánica", description: d, url: o + "/", inLanguage: "es", provider: { "@type": "Organization", name: "Aula Brizna", url: o + "/" }, offers: { "@type": "Offer", price: "140", priceCurrency: "EUR", category: "Paid", url: o + "/inscripcion" }, hasCourseInstance: { "@type": "CourseInstance", courseMode: "Online", startDate: "2027-02-02", courseWorkload: "PT3H" } })}
${id}
</head>
<body>
${top(true)}
<main id="contenido">
<div class="w hero"><div>
<h1>Pinta plantas en acuarela, aunque nunca hayas cogido un pincel</h1>
<p>Ocho semanas de clases grabadas, con tus láminas corregidas cada viernes.</p>
<a class="btn" href="/inscripcion">Reservar mi plaza</a>
</div><img src="/helecho.svg" width="800" height="600" alt="Lámina de un helecho pintado en dos tonos de verde sobre papel crema"></div>
<section id="aprenderas" class="t"><div class="w"><h2>Qué aprenderás</h2><div class="g g3">
<div><h3>Mirar una planta</h3><p>Medirás hojas y tallos con un lápiz, sin reglas ni calcos.</p></div>
<div><h3>Mezclar verdes</h3><p>Con cinco colores sacarás más de treinta verdes distintos.</p></div>
<div><h3>Terminar una lámina</h3><p>Acabarás el curso con cuatro láminas listas para enmarcar.</p></div>
</div></div></section>
<section id="programa"><div class="w g g2"><div><h2>Temario</h2><ol>
<li>Materiales y primeras manchas</li><li>Dibujo de hojas simples</li><li>Verdes, sombras y brillos</li><li>Helechos y hojas compuestas</li><li>Flores blancas sobre papel blanco</li><li>Frutos, semillas y texturas</li><li>Composición de una lámina</li><li>Tu lámina final</li></ol></div>
<img src="/olivo.svg" width="800" height="600" loading="lazy" alt="Lámina de una rama de olivo con hojas verdes y grises"></div></section>
<section id="profesora" class="t"><div class="w"><h2>Tu profesora</h2>
<p>Me llamo Nerea Aldabe y pinto plantas desde que mi abuela me dejó, con nueve años, su caja de acuarelas y un cuaderno a medio usar, en una casa de pueblo donde no había mucho más que hacer en verano que sentarse en el huerto y mirar cómo crecían las judías. Estudié Biología en Salamanca y trabajé once años en el herbario de un jardín botánico, donde dibujaba cada pieza antes de prensarla, y allí aprendí que una buena lámina no es la más bonita sino la que permite reconocer la especie sin leer la etiqueta. Después empecé a dar talleres los sábados por la mañana en una librería del barrio, primero para seis personas y luego para veinte, y como muchas venían de lejos grabé las primeras clases con el teléfono apoyado en una pila de libros. De aquellas grabaciones nació este curso, que ya va por la novena edición, y en el que sigo corrigiendo yo misma todas las láminas, una por una, con un vídeo corto en el que pinto encima de una copia de la tuya para que veas exactamente qué cambiaría.</p>
</div></section>
<section id="opiniones"><div class="w"><h2>Lo que cuentan los alumnos</h2><div class="g g2">
<div><h3>Julián Prats, Teruel</h3><p>«Las correcciones de los viernes valen el curso entero. Se ve cada error y cómo arreglarlo.»</p></div>
<div><h3>Maite Echarri, Vigo</h3><p>«Trabajo a turnos y pude seguirlo a mi ritmo. Mi lámina del limón está en la cocina.»</p></div>
</div></div></section>
<section id="precio" class="t"><div class="w"><h2>Precio y fechas</h2>
<h3>140 € en un solo pago</h3>
<ul><li>Empieza el 2 de febrero de 2027</li><li>Ocho clases, que puedes ver durante un año</li><li>Ocho correcciones en vídeo</li><li>Devolución completa los primeros 14 días</li></ul></div></section>
<section id="dudas" class="faq"><h2>Dudas frecuentes</h2>
<h3>¿Qué materiales necesito?</h3><p>Un pincel redondo del número 6, un bloc de papel de acuarela de 300 gramos y una caja de cinco colores que te decimos en la primera clase. Todo junto cuesta unos 35 € en cualquier tienda de bellas artes, y si ya tienes algo parecido en casa puedes empezar con eso.</p>
<h3>¿Y si me pierdo una semana?</h3><p>No pasa nada, porque las clases quedan grabadas y puedes verlas durante un año entero. Si mandas una lámina con retraso, la corregimos el viernes siguiente, y si faltas más de tres semanas te guardamos la plaza para la próxima edición sin pagar otra vez.</p>
<h3>¿Hace falta saber dibujar?</h3><p>No, la segunda semana está dedicada a dibujar hojas sencillas desde cero, con un método de medir a ojo que funciona aunque no hayas dibujado desde la escuela. Más de la mitad de las personas que han hecho el curso no habían pintado nunca antes de empezar.</p></section>
<section class="t"><div class="w"><h2>Quedan 9 de las 24 plazas</h2><p>Las inscripciones se cierran el 29 de enero.</p><a class="btn" href="/inscripcion">Reservar mi plaza</a></div></section>
</main>
${foot}
<script>var b=document.getElementById("abrir"),m=document.getElementById("menu");b.addEventListener("click",function(){var a=m.classList.toggle("abierto");b.setAttribute("aria-expanded",a)});</script>
</body>
</html>`],
    "/inscripcion": [HTML, `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reserva tu plaza | Aula Brizna</title>
<meta name="description" content="Reserva tu plaza en el curso online de acuarela botánica que empieza el 2 de febrero de 2027.">
<link rel="canonical" href="${o}/inscripcion">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/estilo.css">
${id}
</head>
<body>
${top(false)}
<main id="contenido"><section><div class="w">
<h1>Reserva tu plaza</h1>
<p>Rellena tus datos y te escribiremos en 24 horas con las instrucciones de pago.</p>
<form action="/gracias" method="post">
<div><span>Nombre</span><input type="text" name="c1" required></div>
<div><span>Apellidos</span><input type="text" name="c2" required></div>
<div><span>Correo electrónico</span><input type="text" name="c3" required></div>
<div><span>Teléfono móvil</span><input type="text" name="c4" required></div>
<div><span>DNI o NIE</span><input type="text" name="c5" required></div>
<div><span>Fecha de nacimiento</span><input type="text" name="c6" required></div>
<div><span>Dirección</span><input type="text" name="c7" required></div>
<div><span>Ciudad</span><input type="text" name="c8" required></div>
<div><span>Código postal</span><input type="text" name="c9" required></div>
<div><span>Profesión</span><input type="text" name="c10" required></div>
<div><span>¿Cómo nos has conocido?</span><select name="c11" required><option value="">Elige una opción</option><option>Por un amigo</option><option>En internet</option><option>En la prensa</option></select></div>
<div><span>¿Por qué quieres hacer el curso?</span><textarea name="c12" rows="4" required></textarea></div>
<div><button class="btn" type="submit">Enviar mi reserva</button></div>
</form></div></section></main>
${foot}
</body>
</html>`],
    "/gracias": [HTML, plain(o, "/gracias", "es", "Reserva recibida | Aula Brizna", "Hemos recibido tu reserva.", "<h1>Hemos recibido tu reserva</h1><p>Te escribiremos en 24 horas con las instrucciones de pago.</p>", "Volver al curso")],
    "/aviso-legal": [HTML, plain(o, "/aviso-legal", "es", "Aviso legal | Aula Brizna", "Titular del sitio y condiciones de uso de Aula Brizna.", "<h1>Aviso legal</h1><p>Este sitio pertenece a Aula Brizna S.L., con domicilio en la calle del Olmo 14, Segovia.</p><h2>Contenidos</h2><p>Las láminas y los vídeos son de Aula Brizna. No se pueden copiar ni vender sin permiso por escrito.</p><h2>Ley aplicable</h2><p>Cualquier desacuerdo se resolverá en los juzgados de Segovia.</p>", "Volver al curso")],
    "/estilo.css": [CSS, p2css],
    "/helecho.svg": [SVG, leaf("#f3eedd", "#4f8a5b", "#2f6246", 7)], "/olivo.svg": [SVG, leaf("#eef0e4", "#8fa07a", "#56684d", 5)],
    "/favicon.svg": [SVG, icon("#1f5a40", "#ffffff", "B")],
    "/robots.txt": [TXT, robots(o)], "/sitemap.xml": [XML, sitemap(o, ["/", "/inscripcion", "/aviso-legal"])], ...stats
  };
};
const k2 = {
  "copy-paragraphs": ["problem", "The teacher's biography in #profesora is one block of more than 170 words."],
  "design-line-length": ["problem", "The answers in #dudas run across the whole window, about 165 characters per line on a desktop screen."],
  "conversion-anchors": ["problem", "The menu link “Temario” goes to #temario, but the section's id is “programa”, so nothing happens."],
  "conversion-form": ["problem", "To reserve a place, /inscripcion asks for 12 required fields, among them ID number, date of birth, home address and profession."],
  "mobile-keyboard": ["problem", "In /inscripcion the email (c3), phone (c4) and postcode (c9) fields are type=\"text\" with no inputmode or autocomplete."],
  "accessibility-names": ["problem", "In /inscripcion the field names are loose span elements, not labels, so none of the 12 fields has an accessible name."],
  "seo-canonical": ["problem", "The canonical points to /curso-acuarela-2023, an old address that answers 404."],
  "robots-sharing": ["problem", "og:image points to /img/portada-curso.png, which does not exist, so the preview has no picture."],
  "legal-privacy": ["problem", "/inscripcion collects ID number, address and phone with no privacy notice there or anywhere on the site; “Aviso legal” does not mention data."],
  "attention-headline": ["ok", "The h1 is clearly the largest element."],
  "attention-cta-visible": ["ok", "“Reservar mi plaza” is on the first screen at 1440 and 390 px."],
  "design-type-scale": ["ok", "Four sizes: body, 1.375rem, 2rem and h1."],
  "design-typefaces": ["ok", "Only Georgia."],
  "conversion-final-cta": ["ok", "The last section repeats “Reservar mi plaza”."],
  "conversion-popups": ["ok", "Nothing opens on arrival."],
  "trust-contact": ["ok", "Email, phone and street address in the footer."],
  "mobile-viewport": ["ok", "Standard viewport tag."],
  "mobile-overflow": ["ok", "No sideways scroll at 390 or 320 px."],
  "mobile-menu": ["ok", "The “Menú” button opens and closes the links on phones."],
  "mobile-tap-targets": ["ok", "Links and buttons are at least 48 px high."],
  "mobile-text-size": ["ok", "The smallest text is 18 px."],
  "speed-lcp": ["ok", "Light static page with one stylesheet."],
  "speed-shifts": ["ok", "Images have width and height."],
  "speed-blocking": ["ok", "Only two tiny scripts."],
  "speed-weight": ["ok", "A few kilobytes in total."],
  "speed-images": ["ok", "Small vector images."],
  "speed-render-blocking": ["ok", "One small stylesheet, /estilo.css."],
  "seo-title": ["ok", "“Curso online de acuarela botánica | Aula Brizna” names the course and the brand."],
  "seo-description": ["ok", "Specific: duration, corrections, start date and places."],
  "seo-headings": ["ok", "One h1, then h2 and h3 with no skipped level."],
  "seo-indexable": ["ok", "No noindex and robots.txt allows everything."],
  "seo-sitemap": ["ok", "robots.txt names /sitemap.xml, which lists the real pages."],
  "seo-language": ["ok", "lang=\"es\" and the text is Spanish."],
  "robots-text": ["ok", "All the text is in the HTML."],
  "robots-structured-data": ["ok", "Course with name, description, provider, offer and dates."],
  "robots-access": ["ok", "robots.txt allows every robot."],
  "robots-links": ["ok", "Every link says where it goes."],
  "accessibility-contrast": ["ok", "Dark green text on cream and white text on dark green."],
  "accessibility-keyboard": ["ok", "Real links, buttons and fields, with a visible focus outline."],
  "accessibility-alt-text": ["ok", "Both images have descriptive alt text."],
  "accessibility-large-text": ["ok", "Sizes in rem and no fixed heights."],
  "accessibility-motion": ["ok", "There is no animation."],
  "technical-resources": ["ok", "Everything the page loads exists."],
  "technical-errors": ["ok", "The console is clean."],
  "technical-secrets": ["ok", "Nothing private in the code."],
  "analytics-visits": ["ok", "/umami.js counts visits on both pages."]
};

/* ---------- 3. hotel (en), heavy on photos ---------- */
let R = 0, G = 0, B = 0;
const set = (r, g, b) => { R = r; G = g; B = b; };
const box = (x, y, a, b, c, d) => x > a && x < c && y > b && y < d;
const oval = (x, y, a, b, r, s) => ((x - a) / r) ** 2 + ((y - b) / s) ** 2;
const sea = (x, y, hz) => { // sky, hills and water
  if (y < hz) { const k = y / hz; set(70 + 170 * k, 96 + 80 * k, 140 - 10 * k); const g = Math.exp(-oval(x, y, .68, hz, .28, .3) * 2.2); R += 60 * g; G += 50 * g; B += 10 * g;
    if (y > hz - .07 - .035 * Math.sin(x * 9) - .015 * Math.sin(x * 23)) set(62 + 20 * k, 70, 88); }
  else { const k = (y - hz) / (1 - hz), w = Math.sin(y * 420 / (k + .35) + Math.sin(x * 14) * 3) * 9; set(150 - 95 * k + w, 128 - 55 * k + w, 128 - 25 * k + w); const g = Math.exp(-(((x - .68) / (.05 + .1 * k)) ** 2)) * (.6 + .4 * Math.sin(y * 300)); R += 90 * g; G += 66 * g; B += 20 * g; }
};
const scenes = {
  quay(x, y) { sea(x, y, .52); const i = Math.floor(x * 9), top = .3 + .09 * Math.abs(Math.sin(i * 2.3)); if (x < .45 && y > top && y < .74) { const s = Math.sin(i * 7) * 22; set(150 + s, 118 + s, 98 + s); const u = x * 9 - i, v = (y - top) * 11 % 1; if (u > .3 && u < .68 && v > .3 && v < .8 && y < .68) (i * 3 + Math.floor((y - top) * 11)) % 3 ? set(255, 214, 136) : set(66, 62, 74); if (y < top + .018) set(92, 56, 50); } if (y > .74 && x < .5 + (y - .74) * .5) { const j = Math.floor(y * 40), m = Math.sin(j * 12.9 + Math.floor(x * 22 + j * .5) * 4.1) * 10; set(88 + m, 80 + m, 78 + m); } },
  room(x, y) { set(222 - 34 * x, 211 - 34 * x, 194 - 34 * x); if (y > .78) { const p = Math.sin(Math.floor((x - .5) / (y - .5) * 9) * 3.7) * 9; set(136 + p, 98 + p, 66 + p); } if (box(x, y, .08, .12, .38, .6)) { sea((x - .08) / .3, (y - .12) / .48, .55); if (Math.abs(x - .23) < .006 || Math.abs(y - .36) < .007 || !box(x, y, .092, .138, .368, .582)) set(245, 242, 234); } if (box(x, y, .47, .36, .96, .62)) set(96, 74, 58); if (box(x, y, .45, .56, .98, .86)) { const f = Math.sin(x * 50 + y * 8) * 5; set(240 + f, 237 + f, 230 + f); if (y > .7) set(54 + f, 88 + f, 104 + f); } if (oval(x, y, .6, .53, .1, .06) < 1 || oval(x, y, .83, .53, .1, .06) < 1) set(250, 248, 243); const g = Math.exp(-oval(x, y, .43, .4, .1, .16)); R += 40 * g; G += 26 * g; if (box(x, y, .405, .34, .455, .42)) set(255, 226, 160); if (box(x, y, .426, .42, .434, .6)) set(70, 60, 50); },
  breakfast(x, y) { const j = Math.floor(y * 7), p = Math.sin(j * 5) * 12 + Math.sin(x * 60 + Math.sin(y * 40) * 2) * 5; set(148 + p, 104 + p, 68 + p); const a = oval(x, y, .4, .52, .24, .34); if (a < 1.12) { R *= .7; G *= .7; B *= .7; } if (a < 1) set(238, 236, 230); if (a < .62) set(248, 247, 243); if (oval(x, y, .34, .46, .08, .1) < 1) set(252, 250, 240); if (oval(x, y, .345, .46, .033, .05) < 1) set(247, 178, 40); if (box(x, y, .42, .42, .56, .66)) set(196, 140 + 20 * Math.sin(x * 90), 78); const b = oval(x, y, .78, .34, .12, .18); if (b < 1) set(232, 236, 238); if (b < .68) set(84, 50, 32); if (box(x, y, .7, .66, .71, .95) || box(x, y, .76, .66, .775, .95)) set(202, 204, 208); },
  boats(x, y) { sea(x, y, .4); for (const [a, b, s] of [[.25, .66, 1], [.6, .55, .6], [.83, .74, 1.25]]) { const u = (x - a) / s, v = (y - b) / s; if (Math.abs(u) < .11 - v * .45 && v > 0 && v < .07) s === .6 ? set(168, 52, 44) : set(38, 70, 98); if (v < .012 && v > 0 && Math.abs(u) < .11) set(240, 236, 226); if (Math.abs(u) < .0035 && v < 0 && v > -.36) set(226, 220, 208); if (u > .006 && v < -.03 && v > -.34 && u < (v + .34) * .3) set(236, 226, 206); } },
  bar(x, y) { set(56, 40, 36); const g = Math.exp(-oval(x, y, .5, .2, .45, .4)); R += 90 * g; G += 56 * g; B += 24 * g; for (let r = 0; r < 3; r++) { const t = .14 + r * .19; if (y > t && y < t + .15) { const i = Math.floor(x * 26), u = x * 26 - i, c = Math.sin(i * 3.3 + r * 5), hgt = .03 + .03 * Math.abs(c); if ((u > .2 && u < .8 && y > t + hgt + .04) || (u > .4 && u < .6 && y > t + hgt)) c > .3 ? set(126, 160, 96) : c > -.3 ? set(190, 116, 44) : set(150, 60, 44); } if (y > t + .15 && y < t + .165) set(120, 80, 50); } if (y > .74) { const p = Math.sin(x * 40 + y * 90) * 4; set(112 + p, 70 + p, 42 + p); if (y < .77) set(168, 114, 70); } }
};
const photo = (w, h, name, amp = 3) => once(name + w, () => {
  const a = Buffer.alloc(w * h * 3), f = scenes[name]; let s = 12345;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 3) {
    f(x / w, y / h); s = Math.imul(s, 1103515245) + 12345 | 0; const n = ((s >>> 16 & 255) / 128 - 1) * amp;
    a[i] = Math.max(0, Math.min(255, R + n)); a[i + 1] = Math.max(0, Math.min(255, G + n * .8)); a[i + 2] = Math.max(0, Math.min(255, B + n * 1.2));
  }
  return png(w, h, a);
});
const p3script = function () {
  document.querySelectorAll(".step button").forEach(function (b) {
    b.addEventListener("click", function () {
      var f = document.getElementById("guests");
      f.value = Math.min(4, Math.max(1, Number(f.value) + Number(b.dataset.by)));
    });
  });
  var club = document.getElementById("club");
  function close() { club.hidden = true; }
  document.getElementById("club-close").addEventListener("click", close);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  setTimeout(function () { club.hidden = false; document.getElementById("club-email").focus({ preventScroll: true }); }, 500);
};
const p3 = o => {
  const t = "Harrow Quay Hotel: sea-view rooms in Penmorrow", d = "Eleven rooms above the old harbour in Penmorrow, with breakfast until eleven and the beach four minutes away on foot. Book direct from £118 a night.";
  const big = (src, alt, cap) => `<figure><img src="${src}" width="2400" height="1600" alt="${alt}"><figcaption>${cap}</figcaption></figure>`;
  const room = (src, alt, name, text, price) => `<article><img src="${src}" width="800" height="534" alt="${alt}"><h5>${name}</h5><p>${text}</p><p class="price">From ${price} a night</p></article>`;
  return {
    "/": [HTML, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
<meta name="description" content="${d}">
<meta name="robots" content="noindex, nofollow">
<link rel="canonical" href="${o}/">
${share(o, t, d)}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${ld({ "@context": "https://schema.org", "@type": "Hotel", name: "Harrow Quay Hotel", url: o + "/", image: o + "/og.png", description: d, telephone: "+44 1632 960118", email: "stay@harrowquay.example", priceRange: "£118 to £210", numberOfRooms: 11, address: { "@type": "PostalAddress", streetAddress: "3 Harrow Quay", addressLocality: "Penmorrow", postalCode: "ZZ1 1ZZ", addressCountry: "GB" } })}
<script defer src="/umami.js" data-website-id="5b1f0c52-7a0e-4a5e-9f0b-2b7d11c0a003"></script>
<style>
*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;font:1.0625rem/1.6 "Trebuchet MS",Verdana,sans-serif;color:#2b2622;background:#faf6ee}
button,input{font:inherit;color:inherit}
h1,h2,h5{font-family:Georgia,serif;font-weight:400;line-height:1.15;margin:0}
h2{font-size:2.25rem;margin-bottom:1.5rem}h5{font-size:1.5rem;margin:1rem 0 .3rem}p{margin:0 0 1rem;max-width:36rem}
a{color:#7a3b1e}.w{max-width:76rem;margin:0 auto;padding:0 1.25rem}
header{background:#2b2622}header .w{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center}
header a,footer a{display:inline-flex;align-items:center;min-width:48px;min-height:48px;color:#fff;text-decoration:none}
header nav{display:flex;flex-wrap:wrap;column-gap:1.6rem}
.hero{position:relative;overflow:hidden;background:#2b2622;color:#fff;min-height:36rem;display:flex;align-items:flex-end}
.hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:drift 14s ease-in-out infinite alternate}
.hero:after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(20,16,14,.35),rgba(20,16,14,.85))}
.hero .w{position:relative;z-index:1;width:100%;padding-top:3rem;padding-bottom:3rem}
h1{font-size:clamp(2.5rem,6vw,5rem);max-width:14em;margin-bottom:1rem}
@keyframes drift{from{transform:scale(1)}to{transform:scale(1.18) translate(-3%,2%)}}
.btn{display:inline-flex;align-items:center;min-height:52px;padding:.6rem 1.6rem;background:#a5431f;color:#fff;border:0;border-radius:3px;font-weight:700;text-decoration:none;cursor:pointer}
.strip{overflow:hidden;white-space:nowrap;background:#e6dcc8;padding:.9rem 0}
.strip div{display:inline-block;animation:slide 18s linear infinite}.strip span{margin-right:3rem}
@keyframes slide{from{transform:translateX(0)}to{transform:translateX(-50%)}}
section{padding:4rem 0}.alt{background:#f1e9da}
.g{display:grid;gap:2rem}@media(min-width:760px){.g3{grid-template-columns:repeat(3,1fr)}.g4{grid-template-columns:repeat(4,1fr)}}
.g img{display:block;width:100%;height:auto}figure{margin:0}figcaption{padding-top:.6rem}
figcaption,.price{color:#c9ad7c}
table{border-collapse:collapse;min-width:760px}th,td{text-align:left;padding:.8rem 1.6rem .8rem 0;border-bottom:1px solid #b9ab93;white-space:nowrap}
form.book{display:grid;gap:1.1rem;max-width:30rem}label{display:block;font-weight:700;margin-bottom:.3rem}
input{width:100%;min-height:48px;padding:.6rem .8rem;border:1px solid #7d7164;border-radius:3px;background:#fff}
.step{display:flex;align-items:center;gap:4px}.step input{width:5rem;margin-right:6px}
.step button{width:20px;height:20px;padding:0;line-height:1;border:1px solid #7d7164;border-radius:3px;background:#fff;cursor:pointer}
footer{background:#2b2622;color:#fff;padding:2rem 0}footer a{margin-right:1.6rem}
#club{position:fixed;inset:0;z-index:9;background:rgba(20,16,14,.82);display:flex;align-items:center;justify-content:center;padding:1rem}
#club>div{background:#fff;max-width:30rem;width:100%;padding:2rem}#club .no{min-height:48px;margin-top:.8rem;background:none;border:0;text-decoration:underline;cursor:pointer}
#club .btn{margin-top:1rem}
</style>
</head>
<body>
<header><div class="w"><a href="/">Harrow Quay Hotel</a><nav aria-label="Main"><a href="#rooms">Rooms</a><a href="#rates">Rates</a><a href="#gallery">Photos</a><a href="#find-us">Find us</a><a href="#book">Book</a></nav></div></header>
<main>
<div class="hero"><img src="/hero.png" width="1600" height="900" alt="Houses with lit windows along the quay at sunset"><div class="w"><h1>Sleep above the old harbour</h1><p>Eleven rooms with sea views, four minutes on foot from the beach.</p><a class="btn" href="#book">Book a room</a></div></div>
<div class="strip"><div><span>Breakfast until eleven</span><span>Dogs stay free</span><span>Free parking on the quay</span><span>Late arrival until midnight</span><span aria-hidden="true">Breakfast until eleven</span><span aria-hidden="true">Dogs stay free</span><span aria-hidden="true">Free parking on the quay</span><span aria-hidden="true">Late arrival until midnight</span></div></div>
<section id="rooms"><div class="w"><h2>Three kinds of room</h2><div class="g g3">
${room("/room-harbour.png", "Bedroom with a double bed, a blue blanket and a window over the sea", "Harbour room", "A double bed and a window seat over the boats.", "£142")}
${room("/room-boats.png", "View from the sail loft of three boats at anchor", "Sail loft", "Under the roof, with a bath and the widest view.", "£210")}
${room("/room-quay.png", "The quay and its houses seen from the street rooms", "Quayside room", "On the ground floor, with a step-free shower.", "£118")}
</div></div></section>
<section id="rates" class="alt"><div class="w"><h2>Rates for 2027</h2>
<table><thead><tr><th scope="col">Room</th><th scope="col">January to March</th><th scope="col">April to June</th><th scope="col">July and August</th><th scope="col">September to December</th></tr></thead>
<tbody><tr><th scope="row">Quayside room</th><td>£118</td><td>£132</td><td>£158</td><td>£124</td></tr><tr><th scope="row">Harbour room</th><td>£142</td><td>£156</td><td>£186</td><td>£148</td></tr><tr><th scope="row">Sail loft</th><td>£210</td><td>£228</td><td>£264</td><td>£216</td></tr></tbody></table>
<p>Breakfast and parking are included.</p></div></section>
<section id="gallery"><div class="w"><h2>Around the hotel</h2><div class="g g4">
${big("/photos/breakfast.png", "Plate with a fried egg and toast next to a cup of coffee", "Eggs from Tolver Farm")}
${big("/photos/bar.png", "Three lit shelves of bottles behind a wooden bar", "The bar, open from five")}
${big("/photos/boats.png", "Three small boats with raised masts at dusk", "The harbour from the terrace")}
${big("/photos/quay.png", "Row of stone houses with lit windows by the water", "Harrow Quay in October")}
</div></div></section>
<section id="find-us" class="alt"><div class="w"><h2>Find us</h2><p>3 Harrow Quay, Penmorrow. The station is ten minutes away on foot, and we can fetch your bags.</p><p>Call <a href="tel:+441632960118">01632 960118</a> or write to <a href="mailto:stay@harrowquay.example">stay@harrowquay.example</a>.</p></div></section>
<section id="book"><div class="w"><h2>Book your stay</h2><p>We hold the room and confirm by email within two hours. You pay at the hotel.</p>
<form class="book" action="/thank-you" method="post">
<div><label for="arrive">Arrival</label><input id="arrive" name="arrive" type="date" required></div>
<div><label for="leave">Departure</label><input id="leave" name="leave" type="date" required></div>
<div><label for="guests">Guests</label><div class="step"><input id="guests" name="guests" type="number" inputmode="numeric" min="1" max="4" value="2" required><button type="button" data-by="-1" aria-label="One guest fewer">−</button><button type="button" data-by="1" aria-label="One guest more">+</button></div></div>
<div><label for="name">Your name</label><input id="name" name="name" type="text" autocomplete="name" required></div>
<div><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required></div>
<p>We use your details only for this booking. Read our <a href="/privacy">privacy notice</a>.</p>
<div><button class="btn" type="submit">Book a room</button></div>
</form></div></section>
</main>
<footer><div class="w"><p>Harrow Quay Hotel, 3 Harrow Quay, Penmorrow</p><a href="tel:+441632960118">01632 960118</a><a href="mailto:stay@harrowquay.example">stay@harrowquay.example</a><a href="/privacy">Privacy notice</a></div></footer>
<div id="club" role="dialog" aria-modal="true" aria-labelledby="club-title" hidden><div><h2 id="club-title">Join the Quay Club</h2><p>Get 10% off your next stay and our monthly letter.</p><form action="/thank-you" method="post"><label for="club-email">Email</label><input id="club-email" name="club" type="email" autocomplete="email" required><button class="btn" type="submit">Join the club</button></form><button class="no" id="club-close" type="button">No thanks, close this window</button></div></div>
<script>(${p3script})();</script>
</body>
</html>`],
    "/privacy": [HTML, plain(o, "/privacy", "en", "Privacy notice | Harrow Quay Hotel", "How Harrow Quay Hotel uses the details in your booking.", `<h1>Privacy notice</h1><p>Harrow Quay Hotel Ltd, 3 Harrow Quay, Penmorrow, is responsible for your data.</p><h2>What we collect</h2><p>Your name, email, dates and number of guests, to manage the booking. If you join the Quay Club, we use your email to send you a monthly letter.</p><h2>How long we keep it</h2><p>Bookings for six years, as tax law asks. Club emails until you leave the club.</p><h2>Your rights</h2><p>You can ask to see, correct or delete your data at <a href="mailto:stay@harrowquay.example">stay@harrowquay.example</a>.</p>`, "Back to the hotel")],
    "/thank-you": [HTML, plain(o, "/thank-you", "en", "Thank you | Harrow Quay Hotel", "We have received your request.", "<h1>Thank you</h1><p>We have received your request and will write to you within two hours.</p>", "Back to the hotel")],
    "/hero.png": ["image/png", photo(1600, 900, "quay")],
    "/room-harbour.png": ["image/png", photo(800, 534, "room")], "/room-boats.png": ["image/png", photo(800, 534, "boats")], "/room-quay.png": ["image/png", photo(800, 534, "quay")],
    "/photos/breakfast.png": ["image/png", photo(2400, 1600, "breakfast")], "/photos/bar.png": ["image/png", photo(2400, 1600, "bar")], "/photos/boats.png": ["image/png", photo(2400, 1600, "boats")], "/photos/quay.png": ["image/png", photo(2400, 1600, "quay")],
    "/favicon.svg": [SVG, icon("#2b2622", "#e6dcc8", "H")],
    "/og.png": ["image/png", card("#2b2622", "#faf6ee", "#a5431f", ["HARROW", "QUAY HOTEL"])],
    "/robots.txt": [TXT, robots(o)], "/sitemap.xml": [XML, sitemap(o, ["/", "/privacy"])], ...stats
  };
};
const k3 = {
  "conversion-popups": ["problem", "Half a second after arrival, #club (“Join the Quay Club”) covers the whole screen."],
  "mobile-overflow": ["problem", "The rates table has min-width 760px and no scrolling container, so the page moves sideways on phones."],
  "mobile-tap-targets": ["problem", "The − and + buttons next to “Guests” measure 20 x 20 px and are 4 px apart."],
  "speed-weight": ["problem", "The four photos in #gallery alone weigh several megabytes, and none is loaded lazily."],
  "speed-images": ["problem", "The photos in /photos/ are 2400 x 1600 px and are shown about 280 px wide on desktop."],
  "seo-indexable": ["problem", "The head has <meta name=\"robots\" content=\"noindex, nofollow\">."],
  "seo-headings": ["problem", "Room names are h5 directly under an h2; h3 and h4 are skipped."],
  "accessibility-contrast": ["problem", "Prices (.price) and photo captions are pale gold #c9ad7c on cream #faf6ee, about 2 to 1."],
  "accessibility-motion": ["problem", "The hero photo zooms and the .strip text slides forever, with no prefers-reduced-motion rule and no pause."],
  "copy-paragraphs": ["ok", "Paragraphs have one or two sentences."],
  "attention-scanning": ["ok", "Clear headings, short cards and a table."],
  "design-type-scale": ["ok", "Four sizes: body, h5, h2 and h1."],
  "design-typefaces": ["ok", "Two: Georgia for headings and Trebuchet MS for text."],
  "design-line-length": ["ok", "Paragraphs are limited to 36rem."],
  "conversion-final-cta": ["ok", "The page ends with the booking form and its button."],
  "conversion-form": ["ok", "Five fields, all needed for a booking, with clear labels."],
  "conversion-anchors": ["ok", "#rooms, #rates, #gallery, #find-us and #book exist."],
  "trust-contact": ["ok", "Phone, email and address in #find-us and in the footer."],
  "mobile-viewport": ["ok", "Standard viewport tag."],
  "mobile-menu": ["ok", "The five links stay visible and wrap on phones."],
  "mobile-keyboard": ["ok", "Date, number and email fields have the right type."],
  "speed-shifts": ["ok", "Images have width and height."],
  "speed-blocking": ["ok", "Only two tiny scripts."],
  "speed-render-blocking": ["ok", "The styles are in the HTML and the script is deferred."],
  "seo-title": ["ok", "“Harrow Quay Hotel: sea-view rooms in Penmorrow” gives name, offer and place."],
  "seo-description": ["ok", "Specific, with location and starting price."],
  "seo-canonical": ["ok", "The canonical is the page itself."],
  "seo-sitemap": ["ok", "robots.txt names /sitemap.xml, which lists the real pages."],
  "seo-language": ["ok", "lang=\"en\" and the text is English."],
  "robots-text": ["ok", "All the text is in the HTML."],
  "robots-structured-data": ["ok", "Hotel with name, address, phone and price range."],
  "robots-sharing": ["ok", "Title, description and a 1200 x 630 PNG that exists."],
  "robots-links": ["ok", "Every link says where it goes."],
  "accessibility-names": ["ok", "Fields have labels and the − and + buttons have aria-label."],
  "accessibility-alt-text": ["ok", "Every photo has descriptive alt text."],
  "technical-resources": ["ok", "All files load."],
  "technical-links": ["ok", "/ and /privacy work."],
  "technical-errors": ["ok", "The console is clean."],
  "technical-secrets": ["ok", "Nothing private in the code."],
  "analytics-visits": ["ok", "/umami.js counts visits."],
  "legal-privacy": ["ok", "The form and the footer link to a real notice at /privacy."]
};

/* ---------- 4. finance service (en) rendered with JavaScript ---------- */
const p4app = function () {
  var config = {
    apiBase: "/api",
    currency: "GBP",
    paymentsSecretKey: "SECRET_KEY"
  };
  var data = {
    steps: [["Connect", "Link the account where your clients pay you."], ["Choose a share", "We suggest a percentage from your last tax return."], ["Forget it", "Each payment is split within a minute. You see both amounts."]],
    fees: [["Monthly fee", "£3, taken on the first day of each month. We do not charge it if your pot is empty."], ["Withdrawals", "Free to your own account. They arrive the next working day."], ["Payments to HMRC", "Free. You approve each one in the app before it leaves."], ["Closing the pot", "Free at any time. We return the full balance and the interest earned."]],
    faq: [["Can I take the money out early?", "Yes. It is your money, and it reaches your account the next working day."], ["What if I set the wrong percentage?", "Change it whenever you like. The new share applies from the next payment."], ["Who holds my savings?", "They sit in a separate account at our partner bank, in your name."], ["Does it work for limited companies?", "Not yet. Penrow is for sole traders in the United Kingdom."]]
  };
  var pair = function (tag) { return function (x) { return `<div><${tag}>${x[0]}</${tag}><p>${x[1]}</p></div>`; }; };
  document.getElementById("app").innerHTML = `
<header><div class="w"><a class="logo" href="/">Penrow</a><nav aria-label="Main"><a href="#how">How it works</a><a href="#open">Open a pot</a><a href="#fees">Fees</a><a href="#faq">Questions</a></nav></div></header>
<main>
<div class="w hero"><div><h1>Never be surprised by a tax bill again</h1><p>Penrow moves a share of every client payment into a savings pot, ready for your tax return.</p><a class="btn" href="#open">Open a tax pot</a></div>
<img src="/split.svg" width="640" height="480" alt="A payment of £1,000 divided into £750 to spend and £250 in the tax pot"></div>
<section id="how" class="tint"><div class="w"><h2>How it works</h2><div class="g">${data.steps.map(pair("h3")).join("")}</div></div></section>
<section id="calculator"><div class="w"><h2>See what to set aside</h2><label for="income">Income this year</label><input id="income" type="range" min="10000" max="90000" step="1000" value="38000"><p>With an income of <strong id="shown">£38,000</strong>, put aside about <strong id="aside">£6,500</strong>.</p></div></section>
<section id="open" class="tint"><div class="w"><h2>Open your tax pot</h2><p>It takes four minutes. We email you a link to continue on your phone.</p>
<form action="/check-your-email" method="post"><div><label for="name">Full name</label><input id="name" name="name" type="text" autocomplete="name" required></div><div><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required></div><p>We use these details only to open your pot. Read our <a href="/privacy">privacy notice</a>.</p><button class="btn" type="submit">Open a tax pot</button></form></div></section>
<section id="safe"><div class="w"><h2>Where your money sits</h2><p>Your pot is a separate account at our partner bank. Penrow cannot lend it or invest it.</p><p>You can withdraw it at any time, even if you stop using the app.</p></div></section>
<section id="fees" class="tint"><div class="w"><h2>Fees</h2><div class="g fees">${data.fees.map(pair("h3")).join("")}</div></div></section>
<section id="faq"><div class="w"><h2>Common questions</h2>${data.faq.map(function (q) { return `<div class="q"><div class="ask">${q[0]}</div><p hidden>${q[1]}</p></div>`; }).join("")}</div></section>
</main>
<footer><div class="w"><p>Penrow Savings Ltd, 40 Tanner Row, Leeds</p><a href="mailto:help@penrow.example">help@penrow.example</a><a href="tel:+441632960240">01632 960240</a><a href="/privacy">Privacy notice</a><a href="/terms">Terms</a></div></footer>`;

  document.querySelectorAll(".ask").forEach(function (el) {
    el.addEventListener("click", function () { el.nextElementSibling.hidden = !el.nextElementSibling.hidden; });
  });

  // Rate notice
  setTimeout(function () {
    var n = document.createElement("div");
    n.className = "notice";
    n.innerHTML = `<div class="w"><strong>New interest rate from 1 February</strong><p>Tax pots will earn 3.1% a year, paid on the last day of each month. You do not need to do anything.</p></div>`;
    document.body.prepend(n);
  }, 2200);

  // Projections for the calculator
  setTimeout(function () {
    var end = performance.now() + 1300, runs = [];
    while (performance.now() < end) {
      var total = 0;
      for (var m = 0; m < 12; m++) total += 3000 * (0.7 + Math.random() * 0.6);
      runs[runs.length % 5000] = total;
    }
    window.projections = runs;
  }, 300);

  document.querySelector("#referral-code").addEventListener("input", function (e) { config.referral = e.target.value; });

  document.getElementById("income").addEventListener("input", function (e) {
    var v = Number(e.target.value);
    document.getElementById("shown").textContent = "£" + v.toLocaleString("en-GB");
    document.getElementById("aside").textContent = "£" + Math.round(Math.max(0, v - 12570) * 0.255 / 100) * 100;
  });
};
const p4 = o => {
  const t = "Penrow: a tax savings pot for sole traders", d = "Penrow sets aside a share of each client payment in a savings pot, so the money for your tax return is there in January. Open one in four minutes.";
  return {
    "/": [HTML, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
<meta name="description" content="${d}">
<link rel="canonical" href="${o}/">
${share(o, t, d)}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${ld({ "@context": "https://schema.org", "@type": "FinancialService", name: "Penrow", url: o + "/", image: o + "/og.png", description: d, email: "help@penrow.example", telephone: "+44 1632 960240", address: { "@type": "PostalAddress", streetAddress: "40 Tanner Row", addressLocality: "Leeds", addressCountry: "GB" }, areaServed: "GB" })}
<style>
*{box-sizing:border-box}[hidden]{display:none}*:focus{outline:none}
body{margin:0;font:1.0625rem/1.6 Verdana,Geneva,sans-serif;color:#15233b;background:#fff;overflow-wrap:anywhere}
button,input{font:inherit;color:inherit}a{color:#1a4fa3}
.w{max-width:68rem;margin:0 auto;padding:0 1.25rem}
header .w{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;padding-top:.5rem;padding-bottom:.5rem}
header a,footer a{display:inline-flex;align-items:center;min-width:48px;min-height:48px;text-decoration:none;margin-right:1.4rem}
.logo{font-weight:700;font-size:1.375rem}nav{display:flex;flex-wrap:wrap}
h1{font-size:clamp(2.125rem,5vw,3.5rem);line-height:1.1;margin:0 0 1rem;letter-spacing:-.02em}
h2{font-size:1.875rem;line-height:1.2;margin:0 0 1.25rem}h3{font-size:1.375rem;line-height:1.3;margin:0 0 .4rem}
p{margin:0 0 1rem;max-width:34rem}
.hero{display:grid;gap:2rem;align-items:center;padding-top:1.5rem;padding-bottom:3.5rem}
.hero img{width:100%;height:auto;display:block}
.btn{display:inline-flex;align-items:center;justify-self:start;min-height:52px;padding:.6rem 1.5rem;background:#1a4fa3;color:#fff;border:0;border-radius:8px;font-weight:700;text-decoration:none;cursor:pointer}
section{padding:3.5rem 0}.tint{background:#eaf1fb}
.g{display:grid;gap:2rem}@media(min-width:760px){.hero{grid-template-columns:1fr 1fr}.g{grid-template-columns:repeat(3,1fr)}.fees{grid-template-columns:1fr 1fr}}
.fees p{font-size:10px;line-height:1.5}
form{display:grid;gap:1.1rem;max-width:28rem}label{display:block;font-weight:700;margin-bottom:.3rem}
input{width:100%;min-height:48px;padding:.6rem .8rem;border:1px solid #5c6b85;border-radius:8px;background:#fff}
input[type=range]{padding:0;border:0;max-width:28rem;display:block}
.q{border-bottom:1px solid #b9c5d9;max-width:44rem}.ask{padding:1rem 0;font-weight:700;cursor:pointer}
.notice{background:#ffe9a8;padding:3rem 0 2rem}@media(min-width:760px){.notice{padding:5.5rem 0 4.5rem}}
footer{border-top:1px solid #b9c5d9;padding:2rem 0}
</style>
<script defer src="/app.js"></script>
</head>
<body>
<div id="app"></div>
<noscript>Penrow needs JavaScript. Please turn it on.</noscript>
</body>
</html>`],
    "/app.js": [JS, `(${p4app})();\n`.replace("SECRET_KEY", "sk_" + "live_FAKE0000EXAMPLE0000NOTREAL00")],
    "/split.svg": [SVG, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480"><rect width="640" height="480" rx="24" fill="#eaf1fb"/><rect x="190" y="40" width="260" height="90" rx="14" fill="#15233b"/><path d="M320 130v70M320 200H170v50M320 200h150v50" fill="none" stroke="#5c6b85" stroke-width="6"/><rect x="50" y="250" width="240" height="170" rx="14" fill="#fff" stroke="#5c6b85" stroke-width="3"/><rect x="350" y="250" width="240" height="170" rx="14" fill="#1a4fa3"/><g font-family="Verdana" font-weight="700" text-anchor="middle"><text x="320" y="98" font-size="38" fill="#fff">£1,000</text><text x="170" y="335" font-size="40" fill="#15233b">£750</text><text x="170" y="380" font-size="24" fill="#15233b">To spend</text><text x="470" y="335" font-size="40" fill="#fff">£250</text><text x="470" y="380" font-size="24" fill="#fff">Tax pot</text></g></svg>`],
    "/privacy": [HTML, plain(o, "/privacy", "en", "Privacy notice | Penrow", "What data Penrow collects, why, and how to delete it.", `<h1>Privacy notice</h1><p>Penrow Savings Ltd, 40 Tanner Row, Leeds, is responsible for your data.</p><h2>What we collect</h2><p>Your name and email when you ask to open a pot, and your payments once you connect an account.</p><h2>Why</h2><p>To run your pot and to meet the rules against fraud. We never sell your data.</p><h2>How long</h2><p>Six years after you close your pot. If you never open one, thirty days.</p><h2>Your rights</h2><p>Write to <a href="mailto:help@penrow.example">help@penrow.example</a> to see, correct or delete your data.</p>`, "Back to Penrow")],
    "/terms": [HTML, plain(o, "/terms", "en", "Terms | Penrow", "The rules for using a Penrow tax pot.", "<h1>Terms</h1><p>These terms apply to every tax pot opened by a sole trader in the United Kingdom.</p><h2>Your money</h2><p>The balance always belongs to you. You can withdraw it at any time.</p><h2>Our fee</h2><p>We take £3 a month while your pot has a balance.</p><h2>Ending</h2><p>You can close your pot in the app at any time, and we return everything in it.</p>", "Back to Penrow")],
    "/check-your-email": [HTML, plain(o, "/check-your-email", "en", "Check your email | Penrow", "We have sent you a link to continue.", "<h1>Check your email</h1><p>We have sent you a link to continue on your phone.</p>", "Back to Penrow")],
    "/favicon.svg": [SVG, icon("#1a4fa3", "#ffffff", "P")],
    "/og.png": ["image/png", card("#1a4fa3", "#ffffff", "#ffe9a8", ["PENROW", "TAX POTS"])],
    "/robots.txt": [TXT, robots(o)], "/sitemap.xml": [XML, sitemap(o, ["/", "/privacy", "/terms"])]
  };
};
const k4 = {
  "robots-text": ["problem", "The HTML has only an empty #app and a noscript line; all the text comes from /app.js."],
  "technical-secrets": ["problem", "/app.js contains paymentsSecretKey: \"sk_live_…\", a secret payment key that anyone can read (fake value)."],
  "technical-errors": ["problem", "/app.js looks for #referral-code, which does not exist, and throws a TypeError; the calculator slider that follows stops working."],
  "accessibility-keyboard": ["problem", "The questions (.ask) are div elements that open only with a click, and *:focus{outline:none} hides the focus everywhere."],
  "speed-shifts": ["problem", "The .notice bar is added at the top 2.2 s after loading and pushes the whole page down."],
  "speed-blocking": ["problem", "The “projections” loop in /app.js keeps the browser busy for 1.3 s just after the page appears."],
  "analytics-visits": ["problem", "No analytics of any kind."],
  "conversion-final-cta": ["problem", "The form is in the middle; the page ends with fees, questions and a footer, with no button to open a pot."],
  "mobile-text-size": ["problem", "The explanations of the fees (.fees p) are 10 px."],
  "copy-paragraphs": ["ok", "Paragraphs have one or two sentences."],
  "attention-headline": ["ok", "The h1 is the largest element on the first screen."],
  "attention-cta-visible": ["ok", "“Open a tax pot” is on the first screen at 1440 and 390 px, even after the notice appears."],
  "attention-scanning": ["ok", "Clear headings, short blocks and steps."],
  "design-typefaces": ["ok", "Only Verdana."],
  "design-line-length": ["ok", "Paragraphs are limited to 34rem."],
  "conversion-form": ["ok", "Two fields, name and email, and it says what happens next."],
  "conversion-popups": ["ok", "Nothing covers the content; the notice sits above it."],
  "conversion-anchors": ["ok", "#how, #open, #fees and #faq exist once the page is drawn."],
  "trust-contact": ["ok", "Email, phone and address in the footer."],
  "mobile-viewport": ["ok", "Standard viewport tag."],
  "mobile-overflow": ["ok", "No sideways scroll at 390 or 320 px."],
  "mobile-menu": ["ok", "The four links stay visible and wrap on phones."],
  "mobile-tap-targets": ["ok", "Links, buttons and questions are at least 48 px high."],
  "mobile-keyboard": ["ok", "The email field is type=\"email\" and both have autocomplete."],
  "speed-weight": ["ok", "A few kilobytes in total."],
  "speed-images": ["ok", "One small vector image."],
  "speed-render-blocking": ["ok", "Styles in the HTML and one deferred script."],
  "seo-title": ["ok", "“Penrow: a tax savings pot for sole traders” says what it is and for whom."],
  "seo-description": ["ok", "Specific, with the benefit and an invitation."],
  "seo-indexable": ["ok", "No noindex and robots.txt allows everything."],
  "seo-canonical": ["ok", "The canonical is the page itself."],
  "seo-sitemap": ["ok", "robots.txt names /sitemap.xml, which lists the real pages."],
  "seo-language": ["ok", "lang=\"en\" and the text is English."],
  "robots-structured-data": ["ok", "FinancialService with name, address, phone and email, in the static HTML."],
  "robots-access": ["ok", "robots.txt allows every robot."],
  "robots-sharing": ["ok", "Title, description and a 1200 x 630 PNG that exists."],
  "robots-links": ["ok", "Every link says where it goes."],
  "accessibility-contrast": ["ok", "Dark blue on white, pale blue and pale yellow."],
  "accessibility-names": ["ok", "The slider and both fields have labels."],
  "accessibility-alt-text": ["ok", "The only image has descriptive alt text."],
  "accessibility-motion": ["ok", "There is no animation."],
  "technical-resources": ["ok", "All files load."],
  "technical-links": ["ok", "/privacy and /terms work."],
  "legal-privacy": ["ok", "The form and the footer link to a real notice at /privacy."]
};

/* ---------- 5. checklist without care (es) ---------- */
const screen = (a, b, rows) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" width="800" height="520"><rect width="800" height="520" rx="16" fill="${a}"/><rect x="60" y="50" width="680" height="420" rx="10" fill="#fff"/><rect x="60" y="50" width="680" height="56" rx="10" fill="${b}"/>${Array.from({ length: rows }, (_, i) => `<rect x="100" y="${140 + i * 60}" width="${220 + (i * 67) % 140}" height="20" rx="4" fill="#c4c9d6"/><rect x="${590 - (i * 23) % 50}" y="${140 + i * 60}" width="${100 + (i * 23) % 50}" height="20" rx="4" fill="${b}"/>`).join("")}</svg>`;
const p5 = o => {
  const d = "Klarix hace tus facturas, guarda tus gastos y calcula el IVA de cada trimestre. Pruébalo gratis durante 30 días, sin tarjeta y sin permanencia.";
  const id = `<script defer src="/umami.js" data-website-id="5b1f0c52-7a0e-4a5e-9f0b-2b7d11c0a005"></script>`;
  const card5 = (img, alt, h, p, href) => `<div class="card"><img src="${img}" width="800" height="520" alt="${alt}"><h3>${h}</h3><p class="fijo">${p}</p><a class="mas" href="${href}">Haz clic aquí</a></div>`;
  const sub = (path, h, text) => [HTML, plain(o, path, "es", `${h} | Klarix`, text[0], `<h1>${h}</h1>${text.map(x => `<p>${x}</p>`).join("")}`, "Volver a Klarix")];
  return {
    "/": [HTML, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>Inicio</title>
<meta name="description" content="${d}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${o}/">
${share(o, "Klarix: facturas y gastos para autónomos", d)}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${ld({ "@context": "https://schema.org", "@type": "Event", description: "Descripción", url: o + "/" })}
${id}
<style>
*{box-sizing:border-box}body{margin:0;font:17px/1.55 Arial,Helvetica,sans-serif;color:#20243a;background:#fff;overflow-wrap:anywhere}
button,input{font:inherit;color:inherit}a{color:#4b2fb3}
a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #d1481f;outline-offset:3px}
.w{max-width:1080px;margin:0 auto;padding:0 20px}
header .w{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;padding-top:8px;padding-bottom:8px}
header a,footer a{display:inline-flex;align-items:center;min-width:48px;min-height:48px;text-decoration:none}
.logo{font-weight:700;font-size:22px}nav{display:flex;column-gap:28px}
.hamburguesa{display:none;width:48px;height:48px;border:0;background:none;padding:12px;cursor:pointer}
.hamburguesa svg{display:block}
@media(max-width:760px){nav{display:none}.hamburguesa{display:block}}
h1{font-size:clamp(34px,5vw,54px);line-height:1.1;margin:0 0 16px}h2{font-size:30px;line-height:1.2;margin:0 0 20px}h3{font-size:22px;line-height:1.3;margin:16px 0 6px}
p{margin:0 0 16px;max-width:560px}
.hero{display:grid;gap:32px;align-items:center;padding-top:32px;padding-bottom:56px}
img{display:block;width:100%;height:auto}
.btn{display:inline-flex;align-items:center;min-height:52px;padding:10px 26px;background:#4b2fb3;color:#fff;border:0;border-radius:8px;font-weight:700;text-decoration:none;cursor:pointer}
section{padding:56px 0}.t{background:#f1effb}.g{display:grid;gap:32px}
@media(min-width:760px){.hero{grid-template-columns:1fr 1fr}.g{grid-template-columns:repeat(3,1fr)}}
.fijo{height:108px;overflow:hidden}
.mas{display:inline-flex;align-items:center;min-height:48px}
.precio{font-size:30px;font-weight:700}
form{display:grid;gap:18px;max-width:440px}label{display:block;font-weight:700;margin-bottom:4px}
input{width:100%;min-height:48px;padding:10px 12px;border:1px solid #666c86;border-radius:8px;background:#fff}
footer{background:#20243a;color:#fff;padding:28px 0}footer a{color:#fff;margin-right:28px}
</style>
</head>
<body>
<header><div class="w"><a class="logo" href="/">Klarix</a><button class="hamburguesa" type="button" aria-label="Menú"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M2 5h20M2 12h20M2 19h20" stroke="#20243a" stroke-width="2.5"/></svg></button><nav aria-label="Principal"><a href="#funciones">Funciones</a><a href="#precios">Precios</a><a href="#preguntas">Preguntas</a><a href="#">Contacto</a></nav></div></header>
<main>
<div class="w hero"><div><h1>Tus facturas al día en diez minutos por semana</h1><p>Klarix hace las facturas, guarda los gastos y calcula el IVA por ti.</p><a class="btn" href="#prueba">Probar 30 días gratis</a></div><img src="/pantalla-1.svg" width="800" height="520" alt="imagen1"></div>
<section id="funciones" class="t"><div class="w"><h2>Todo lo que haces cada mes, en un sitio</h2><div class="g">
${card5("/pantalla-2.svg", "imagen2", "Facturas", "Elige un cliente, escribe el importe y envíala por correo. Klarix pone el número y la fecha.", "/facturas")}
${card5("/pantalla-3.svg", "imagen3", "Gastos", "Haz una foto al tique. Leemos el importe y el IVA, y lo guardamos en su mes.", "/gastos")}
${card5("/pantalla-4.svg", "imagen4", "Impuestos", "Cada trimestre tienes el cálculo hecho, listo para copiar en el modelo 303.", "/impuestos")}
</div></div></section>
<section id="pasos"><div class="w"><h2>Cómo se empieza</h2><div class="g">
<div><h3>Crea tu cuenta</h3><p>Solo te pedimos el nombre y el correo.</p></div><div><h3>Sube tus clientes</h3><p>Desde una hoja de cálculo o uno a uno.</p></div><div><h3>Envía una factura</h3><p>La primera suele tardar menos de tres minutos.</p></div></div></div></section>
<section id="precios" class="t"><div class="w"><h2>Un solo precio</h2><p class="precio">9 € al mes</p><p>Incluye facturas sin límite, gastos y cálculo de impuestos. Puedes darte de baja cuando quieras.</p></div></section>
<section id="preguntas"><div class="w"><h2>Preguntas frecuentes</h2>
<h3>¿Tengo que dar la tarjeta para probar?</h3><p>No. Te la pedimos solo si decides quedarte al terminar los 30 días.</p>
<h3>¿Puedo llevarme mis datos?</h3><p>Sí. Descargas todas tus facturas en PDF y tus gastos en una hoja de cálculo.</p>
<h3>¿Sirve para una sociedad limitada?</h3><p>De momento no. Klarix es para autónomos de España.</p></div></section>
<section id="prueba" class="t"><div class="w"><h2>Prueba Klarix gratis</h2><p>Te enviamos un enlace para entrar. No hace falta tarjeta.</p>
<form action="/bienvenida" method="post"><div><label for="nombre">Nombre</label><input id="nombre" name="nombre" type="text" autocomplete="name" required></div><div><label for="correo">Correo electrónico</label><input id="correo" name="correo" type="email" autocomplete="email" required></div><div><button class="btn" type="submit">Probar 30 días gratis</button></div></form></div></section>
</main>
<footer><div class="w"><p>© 2026 Klarix</p><a href="/privacidad">Política de privacidad</a><a href="#">Contacto</a></div></footer>
</body>
</html>`],
    "/privacidad": [HTML, plain(o, "/privacidad", "es", "Política de privacidad | Klarix", "Política de privacidad de Klarix.", "<h1>Política de privacidad</h1>", "Volver a Klarix")],
    "/facturas": sub("/facturas", "Facturas", ["Crea una factura con tus datos y los del cliente en menos de tres minutos.", "Klarix numera cada factura, guarda una copia en PDF y te avisa cuando el cliente la abre."]),
    "/gastos": sub("/gastos", "Gastos", ["Haz una foto al tique y Klarix lee el importe, la fecha y el IVA.", "Puedes corregir cualquier dato antes de guardarlo y ver el total de cada mes."]),
    "/impuestos": sub("/impuestos", "Impuestos", ["Klarix suma el IVA de tus facturas y resta el de tus gastos cada trimestre.", "Recibes el resultado diez días antes de la fecha límite, con las casillas del modelo 303."]),
    "/bienvenida": sub("/bienvenida", "Revisa tu correo", ["Te hemos enviado un enlace para entrar en Klarix."]),
    "/pantalla-1.svg": [SVG, screen("#ddd6f7", "#4b2fb3", 5)], "/pantalla-2.svg": [SVG, screen("#d8e9f7", "#1f6fa8", 4)], "/pantalla-3.svg": [SVG, screen("#f9e3d3", "#c0572a", 5)], "/pantalla-4.svg": [SVG, screen("#dbf0e0", "#2b7d4a", 3)],
    "/favicon.svg": [SVG, icon("#4b2fb3", "#ffffff", "K")],
    "/og.png": ["image/png", card("#4b2fb3", "#ffffff", "#f3c14b", ["KLARIX", "FACTURAS"])],
    "/robots.txt": [TXT, robots(o)], "/sitemap.xml": [XML, sitemap(o, ["/", "/facturas", "/gastos", "/impuestos", "/privacidad"])], ...stats
  };
};
const k5 = {
  "trust-contact": ["problem", "The two “Contacto” links go to \"#\" and there is no email, phone or address anywhere."],
  "mobile-menu": ["problem", "On phones the links are hidden and the .hamburguesa button does nothing when tapped."],
  "seo-title": ["problem", "The title is “Inicio”: it names neither the brand nor the product."],
  "seo-language": ["problem", "The page is in Spanish but declares lang=\"en\"."],
  "robots-structured-data": ["problem", "The JSON-LD is an Event with no name or date and the description “Descripción”, on a page for invoicing software."],
  "robots-links": ["problem", "The three feature cards link with the same text, “Haz clic aquí”."],
  "accessibility-alt-text": ["problem", "The four images have the alt text imagen1, imagen2, imagen3 and imagen4."],
  "accessibility-large-text": ["problem", "The viewport blocks zoom (user-scalable=no) and the card texts (.fijo) have a fixed height with overflow hidden, so enlarged text is cut."],
  "legal-privacy": ["problem", "The form collects name and email, and “Política de privacidad” opens a page with only a heading."],
  "copy-paragraphs": ["ok", "Paragraphs have one or two sentences."],
  "attention-headline": ["ok", "The h1 is the largest element on the first screen."],
  "attention-cta-visible": ["ok", "“Probar 30 días gratis” is on the first screen at 1440 and 390 px."],
  "attention-scanning": ["ok", "Clear headings and short blocks."],
  "design-type-scale": ["ok", "Four sizes: 17, 22, 30 px and the h1."],
  "design-typefaces": ["ok", "Only Arial."],
  "design-line-length": ["ok", "Paragraphs are limited to 560 px."],
  "conversion-final-cta": ["ok", "The page ends with the trial form and its button."],
  "conversion-form": ["ok", "Two fields with labels, and it says what happens next."],
  "conversion-popups": ["ok", "Nothing opens on arrival."],
  "mobile-overflow": ["ok", "No sideways scroll at 390 or 320 px."],
  "mobile-tap-targets": ["ok", "Links and buttons are at least 48 px high."],
  "mobile-text-size": ["ok", "The smallest text is 17 px."],
  "mobile-keyboard": ["ok", "The email field is type=\"email\" and both have autocomplete."],
  "speed-lcp": ["ok", "Light static page."],
  "speed-shifts": ["ok", "Images have width and height."],
  "speed-blocking": ["ok", "Only one tiny script."],
  "speed-weight": ["ok", "A few kilobytes in total."],
  "speed-images": ["ok", "Small vector images."],
  "speed-render-blocking": ["ok", "The styles are in the HTML and the script is deferred."],
  "seo-description": ["ok", "Specific: what it does, the trial and its conditions."],
  "seo-headings": ["ok", "One h1, then h2 and h3 with no skipped level."],
  "seo-indexable": ["ok", "The robots tag says index, follow and robots.txt allows everything."],
  "seo-canonical": ["ok", "The canonical is the page itself."],
  "seo-sitemap": ["ok", "robots.txt names /sitemap.xml, which lists the real pages."],
  "robots-text": ["ok", "All the text is in the HTML."],
  "robots-access": ["ok", "robots.txt allows every robot."],
  "robots-sharing": ["ok", "Useful og:title and og:description and a 1200 x 630 PNG that exists."],
  "accessibility-contrast": ["ok", "Dark blue on white and white on purple."],
  "accessibility-names": ["ok", "Fields have labels and the menu button has aria-label."],
  "accessibility-motion": ["ok", "There is no animation."],
  "technical-resources": ["ok", "All files load."],
  "technical-errors": ["ok", "The console is clean."],
  "technical-secrets": ["ok", "Nothing private in the code."],
  "analytics-visits": ["ok", "/umami.js counts visits."]
};

export default [
  { name: "portfolio-clean", routes: p1, key: k1 },
  { name: "course-signup-es", routes: p2, key: k2 },
  { name: "hotel-photos", routes: p3, key: k3 },
  { name: "tax-pot-js", routes: p4, key: k4 },
  { name: "checklist-careless-es", routes: p5, key: k5 }
];
