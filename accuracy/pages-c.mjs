import { deflateSync } from "node:zlib";

/* ---------- small helpers: PNG writer, sitemap, self-hosted analytics ---------- */
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = b => {
  let c = 0xffffffff;
  for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "latin1");
  data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};
const cache = new Map();
const png = (name, w, h, paint, level = 9) => {
  if (cache.has(name)) return cache.get(name);
  const raw = Buffer.alloc((w * 3 + 1) * h);
  let i = 0;
  for (let y = 0; y < h; y++) {
    raw[i++] = 0;
    for (let x = 0; x < w; x++) {
      const c = paint(x, y);
      raw[i++] = c[0]; raw[i++] = c[1]; raw[i++] = c[2];
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4);
  head[8] = 8; head[9] = 2;
  const file = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head), chunk("IDAT", deflateSync(raw, { level })), chunk("IEND", Buffer.alloc(0)),
  ]);
  cache.set(name, file);
  return file;
};
const HTML = "text/html; charset=utf-8", CSS = "text/css; charset=utf-8", JS = "text/javascript; charset=utf-8", SVG = "image/svg+xml", PNG = "image/png";
const robotsTxt = o => ["text/plain; charset=utf-8", `User-agent: *\nAllow: /\n\nSitemap: ${o}/sitemap.xml\n`];
const sitemap = (o, paths) => ["application/xml; charset=utf-8", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `  <url><loc>${o}${p}</loc><lastmod>2026-12-14</lastmod></url>`).join("\n")}\n</urlset>\n`];
const umami = [JS, `(function(){var s=document.currentScript;if(!s)return;var d=JSON.stringify({type:"event",payload:{website:s.getAttribute("data-website-id"),url:location.pathname,title:document.title}});try{navigator.sendBeacon("/api/send",d)}catch(e){}})();`];
const sent = ["application/json", `{"ok":true}`];

/* ================= 1. Millrace Repair Fair (English, event, clean) ================= */
const fairHead = (o, path, title, desc) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${o}${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Millrace Repair Fair">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${o}${path}">
<meta property="og:image" content="${o}/share.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A lamp and a toaster on a repair bench">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/fair.css">
<script defer src="/umami.js" data-website-id="0f3c1f9e-7a52-4c0b-9d11-2b8f6a3e5c70"></script>`;

const fairFooter = `<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <p class="brand">Millrace Repair Fair</p>
      <p>Run by the Millrace Tool Library, a registered non-profit since 2014.</p>
    </div>
    <address>
      <p>Old Tram Depot, 18 Millrace Lane, Harrowbeck</p>
      <a href="mailto:hello@millracerepairfair.org">hello@millracerepairfair.org</a>
      <a href="tel:+12075550138">(207) 555-0138</a>
    </address>
    <ul>
      <li><a href="/privacy">Privacy notice</a></li>
      <li><a href="/#stations">What we repair</a></li>
      <li><a href="/#reserve">Reserve a slot</a></li>
    </ul>
  </div>
</footer>`;

const fairSub = (o, path, title, desc, body) => `${fairHead(o, path, title, desc)}
</head>
<body>
<header class="site-header"><div class="wrap bar"><a class="logo" href="/">Millrace Repair Fair</a></div></header>
<main class="wrap plain">${body}<p><a class="button" href="/">Back to the fair</a></p></main>
${fairFooter}
</body>
</html>`;

const fairCss = `:root{--ink:#14181f;--blue:#1c3fa8;--yellow:#ffd23f;--paper:#fff;--mist:#eef2fb;--line:#c5cee4}
*,*::before,*::after{box-sizing:border-box}
html{scroll-padding-top:5rem}
body{margin:0;background:var(--paper);color:var(--ink);font:400 1.125rem/1.55 "Trebuchet MS","Gill Sans",sans-serif}
button,input,select{font:inherit;color:inherit}
h1,h2,h3{font-family:Rockwell,Georgia,serif;line-height:1.12;margin:0 0 1rem;text-wrap:balance;overflow-wrap:anywhere}
h1{font-size:clamp(2.5rem,6vw,4.25rem)}
h2{font-size:clamp(1.75rem,3.4vw,2.5rem)}
h3{font-size:1.375rem}
p{margin:0 0 1rem;max-width:34rem}
a{color:var(--blue)}
:focus-visible{outline:3px solid var(--blue);outline-offset:3px}
.wrap{width:min(70rem,100% - 2.5rem);margin-inline:auto}
.skip{position:absolute;left:1rem;top:-6rem;background:var(--ink);color:#fff;padding:.9rem 1.25rem;z-index:20}
.skip:focus{top:1rem}
.site-header{position:sticky;top:0;background:var(--paper);border-bottom:2px solid var(--ink);z-index:10}
.bar{display:flex;align-items:center;justify-content:space-between;gap:1rem;min-height:4.25rem;flex-wrap:wrap}
.logo{display:inline-flex;align-items:center;min-height:3rem;font-family:Rockwell,Georgia,serif;font-weight:700;color:var(--ink);text-decoration:none}
.menu{list-style:none;display:flex;gap:.5rem;margin:0;padding:0}
.menu a{display:flex;align-items:center;min-height:3rem;padding:0 .85rem;color:var(--ink);text-decoration:none}
.menu a:hover{text-decoration:underline;text-underline-offset:.3em}
.menu-button{display:none;min-height:3rem;padding:0 1.1rem;border:2px solid var(--ink);background:var(--paper);border-radius:.4rem;cursor:pointer}
.button{display:inline-flex;align-items:center;justify-content:center;min-height:3.25rem;padding:.6rem 1.6rem;background:var(--blue);color:#fff;border:0;border-radius:.4rem;font-weight:700;text-decoration:none;cursor:pointer}
.button:hover{background:#142f80}
.hero{background:var(--yellow)}
.hero .wrap{display:grid;grid-template-columns:1.15fr .85fr;gap:3rem;align-items:center;padding-block:3.5rem}
.hero img{display:block;width:100%;height:auto}
.when{display:flex;flex-wrap:wrap;gap:.25rem 2rem;margin:1.75rem 0 0;padding:1rem 0 0;border-top:2px solid var(--ink);list-style:none}
.band{padding-block:4.5rem}
.mist{background:var(--mist)}
.stations{list-style:none;margin:2rem 0 0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);border-top:2px solid var(--ink)}
.stations li{padding:1.5rem 1.5rem 1.5rem 0;border-bottom:1px solid var(--line)}
.stations p{margin:0}
.split{display:grid;grid-template-columns:1fr 1fr;gap:3.5rem;align-items:start}
.split>*{min-width:0}
.steps{margin:0;padding:0;list-style:none;counter-reset:s}
.steps li{counter-increment:s;position:relative;padding:0 0 1.75rem 4rem}
.steps li::before{content:counter(s);position:absolute;left:0;top:0;width:2.75rem;height:2.75rem;display:grid;place-items:center;background:var(--blue);color:#fff;border-radius:50%;font-weight:700}
.steps p{margin:0}
table{width:100%;border-collapse:collapse}
caption{text-align:left;padding-bottom:.75rem}
th,td{text-align:left;padding:.85rem 1rem .85rem 0;border-bottom:1px solid var(--line);vertical-align:top}
.figures{display:grid;grid-template-columns:repeat(3,1fr);gap:2rem;margin:2rem 0 1.5rem}
.figures div{border-left:6px solid var(--yellow);padding-left:1.25rem}
.figures dt{order:2}
.figures dd{margin:0;font:700 clamp(1.75rem,3.4vw,2.5rem)/1.2 Rockwell,Georgia,serif}
.figures div{display:flex;flex-direction:column}
details{border-bottom:1px solid var(--line)}
summary{min-height:3.5rem;padding:.9rem 0;font-weight:700;cursor:pointer}
.reserve{background:var(--blue);color:#fff}
.reserve form{background:#fff;color:var(--ink);padding:2rem;border-radius:.6rem;display:grid;grid-template-columns:minmax(0,1fr);gap:1.1rem}
.reserve label{display:grid;grid-template-columns:minmax(0,1fr);gap:.4rem;font-weight:700}
.reserve input,.reserve select{width:100%;min-height:3.25rem;padding:.6rem .9rem;border:2px solid #5a6478;border-radius:.4rem;background:#fff;font-weight:400}
.reserve form p{margin:0}
.reserve form a:not(.button){display:inline-flex;align-items:center;min-height:3rem}
.reserve :focus-visible{outline-color:var(--ink)}
.reserve>.wrap>div a{color:#fff;display:inline-flex;align-items:center;min-height:3rem}
.site-footer{background:var(--ink);color:#fff;padding-block:3rem}
.site-footer a{color:#fff;overflow-wrap:anywhere;display:inline-flex;align-items:center;min-height:3rem}
.site-footer ul{list-style:none;margin:0;padding:0}
.site-footer address{font-style:normal;display:flex;flex-direction:column;align-items:flex-start}
.footer-grid{display:grid;grid-template-columns:1.3fr 1.2fr .8fr;gap:2.5rem}
.brand{font-weight:700}
.plain{padding-block:4rem;min-height:50vh}
.plain a{display:inline-flex;align-items:center;min-height:3rem}
@media (max-width:52rem){
  .hero .wrap,.split,.footer-grid{grid-template-columns:1fr;gap:2rem}
  .hero .wrap{padding-block:2rem}
  .hero img{max-width:20rem;margin-inline:auto}
  .stations{grid-template-columns:1fr}
  .figures{grid-template-columns:1fr;gap:1.25rem}
  .band{padding-block:3rem}
  .js .menu-button{display:block}
  .js .site-nav{display:none;width:100%;padding-bottom:1rem}
  .js .site-nav.open{display:block}
  .menu{flex-direction:column;gap:0}
}
@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}.button{transition:background-color .15s}}
`;

const fairBench = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 480" width="560" height="480"><rect x="20" y="370" width="520" height="26" fill="#14181f"/><rect x="60" y="396" width="26" height="74" fill="#14181f"/><rect x="474" y="396" width="26" height="74" fill="#14181f"/><rect x="70" y="236" width="220" height="134" rx="26" fill="#1c3fa8"/><rect x="104" y="222" width="152" height="16" fill="#14181f"/><rect x="120" y="180" width="54" height="50" rx="8" fill="#fff"/><rect x="188" y="194" width="54" height="36" rx="8" fill="#fff"/><circle cx="256" cy="320" r="14" fill="#ffd23f"/><rect x="96" y="312" width="118" height="14" rx="7" fill="#fff"/><path d="M370 370h110v-16H370z" fill="#fff"/><path d="M418 354h14V214l-66-70 10-9 70 72v147z" fill="#14181f"/><path d="M330 66l92 42-40 78-104-46z" fill="#fff" stroke="#14181f" stroke-width="8" stroke-linejoin="round"/><circle cx="316" cy="170" r="20" fill="#ffd23f" stroke="#14181f" stroke-width="8"/><path d="M290 372c40-40 90 20 128-18" fill="none" stroke="#14181f" stroke-width="8"/><g transform="translate(300 330) rotate(-24)"><rect width="86" height="14" fill="#fff" stroke="#14181f" stroke-width="5"/><rect x="-56" y="-6" width="58" height="26" rx="10" fill="#14181f"/></g></svg>`;

const fair = {
  name: "millrace-repair-fair",
  routes: o => {
    const title = "Millrace Repair Fair | Free repairs, April 17, 2027";
    const desc = "Bring a broken lamp, coat, bike or radio to the Old Tram Depot in Harrowbeck. Forty volunteers will help you fix it for free on April 17, 2027.";
    return {
      "/": [HTML, `${fairHead(o, "/", title, desc)}
<script>document.documentElement.classList.add("js")</script>
<script defer src="/fair.js"></script>
<script type="application/ld+json">
${JSON.stringify({
  "@context": "https://schema.org", "@type": "Event", name: "Millrace Repair Fair", description: desc, url: `${o}/`, image: `${o}/share.png`,
  startDate: "2027-04-17T10:00:00-04:00", endDate: "2027-04-17T16:00:00-04:00",
  eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  location: { "@type": "Place", name: "Old Tram Depot", address: { "@type": "PostalAddress", streetAddress: "18 Millrace Lane", addressLocality: "Harrowbeck", addressRegion: "ME", addressCountry: "US" } },
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD", availability: "https://schema.org/InStock", url: `${o}/#reserve`, validFrom: "2026-12-01" },
  organizer: { "@type": "Organization", name: "Millrace Tool Library", url: `${o}/`, email: "hello@millracerepairfair.org" },
}, null, 2)}
</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap bar">
    <a class="logo" href="/">Millrace Repair Fair</a>
    <button class="menu-button" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
    <nav class="site-nav" id="site-nav" aria-label="Main">
      <ul class="menu">
        <li><a href="#stations">What we repair</a></li>
        <li><a href="#day">How it works</a></li>
        <li><a href="#timetable">Timetable</a></li>
        <li><a href="#volunteer">Volunteer</a></li>
        <li><a href="#questions">Questions</a></li>
      </ul>
    </nav>
  </div>
</header>
<main id="main" tabindex="-1">
  <section class="hero">
    <div class="wrap">
      <div>
        <h1>Bring it broken. Take it home working.</h1>
        <p>Forty volunteer fixers will help you mend lamps, coats, bikes and radios. Repairs are free, and you learn how it was done.</p>
        <a class="button" href="#reserve">Reserve a repair slot</a>
        <ul class="when">
          <li>Saturday, April 17, 2027</li>
          <li>10 am to 4 pm</li>
          <li>Old Tram Depot, Harrowbeck</li>
        </ul>
      </div>
      <img src="/bench.svg" alt="A blue toaster and a desk lamp on a repair bench, with a screwdriver between them" width="560" height="480">
    </div>
  </section>

  <section class="band" id="stations">
    <div class="wrap">
      <h2>Six repair stations</h2>
      <p>Bring one item you can carry. If we do not have the part, we tell you which one to buy.</p>
      <ul class="stations">
        <li><h3>Small appliances</h3><p>Toasters, kettles, fans and hair dryers.</p></li>
        <li><h3>Clothes and bags</h3><p>Zips, seams, patches and lost buttons.</p></li>
        <li><h3>Bikes</h3><p>Brakes, gears, punctures and loose wheels.</p></li>
        <li><h3>Lamps and radios</h3><p>Plugs, switches, fuses and crackling dials.</p></li>
        <li><h3>Wood and chairs</h3><p>Wobbly legs, split joints and stuck drawers.</p></li>
        <li><h3>Blades and tools</h3><p>Knives, shears and garden tools, sharpened.</p></li>
      </ul>
    </div>
  </section>

  <section class="band mist" id="day">
    <div class="wrap split">
      <div>
        <h2>How your visit works</h2>
        <p>Most repairs take under 40 minutes. There is coffee, a reading corner and a play table while you wait.</p>
      </div>
      <ol class="steps">
        <li><h3>Check in at the door</h3><p>We label your item and point you to the right station.</p></li>
        <li><h3>Sit with a fixer</h3><p>Open it up together and find out what went wrong.</p></li>
        <li><h3>Test it before you leave</h3><p>Everything electrical gets a safety check on the way out.</p></li>
      </ol>
    </div>
  </section>

  <section class="band" id="timetable">
    <div class="wrap split">
      <div>
        <h2>Timetable</h2>
        <p>Stations stay open all day. The short classes are free and need no booking.</p>
      </div>
      <table>
        <caption>Saturday, April 17, 2027</caption>
        <thead><tr><th scope="col">Time</th><th scope="col">What happens</th></tr></thead>
        <tbody>
          <tr><th scope="row">10:00 am</th><td>Doors open and stations start</td></tr>
          <tr><th scope="row">11:30 am</th><td>Class: darn a sock in 20 minutes</td></tr>
          <tr><th scope="row">1:00 pm</th><td>Class: change a bike inner tube</td></tr>
          <tr><th scope="row">2:30 pm</th><td>Class: rewire a plug safely</td></tr>
          <tr><th scope="row">3:30 pm</th><td>Last items accepted</td></tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="band mist">
    <div class="wrap">
      <h2>What we fixed in 2026</h2>
      <dl class="figures">
        <div><dt>items brought in</dt><dd>412</dd></div>
        <div><dt>left working again</dt><dd>297</dd></div>
        <div><dt>volunteer fixers</dt><dd>38</dd></div>
      </dl>
      <p>We counted every check-in card from the fair on April 18, 2026.</p>
    </div>
  </section>

  <section class="band" id="volunteer">
    <div class="wrap split">
      <div>
        <h2>Lend a hand</h2>
        <p>You do not need to be an expert. We also need people at the door, at the coffee table and on the tool desk.</p>
        <p>Shifts last three hours and include lunch.</p>
        <a class="button" href="/volunteer">See volunteer shifts</a>
      </div>
      <div id="questions">
        <h2>Questions people ask</h2>
        <details><summary>Is it really free?</summary><p>Yes. The town arts fund and a local hardware store pay for the hall and basic parts. Donations are welcome.</p></details>
        <details><summary>What if you cannot fix it?</summary><p>You take it home with a note that says what failed and what a replacement part costs.</p></details>
        <details><summary>Can I come without a slot?</summary><p>You can. People with a slot are seen first, so expect to wait.</p></details>
        <details><summary>Is the depot accessible?</summary><p>Yes. The entrance is step-free and there is an accessible toilet by the check-in desk.</p></details>
      </div>
    </div>
  </section>

  <section class="band reserve" id="reserve">
    <div class="wrap split">
      <div>
        <h2>Reserve a repair slot</h2>
        <p>Tell us what is broken and we will email you a time within two days.</p>
        <p>Would you rather talk to someone? Call us on weekdays from 9 am to 5 pm.</p>
        <a href="tel:+12075550138">(207) 555-0138</a>
      </div>
      <form action="/thanks" method="post">
        <label>Your name <input name="name" type="text" autocomplete="name" required></label>
        <label>Email <input name="email" type="email" inputmode="email" autocomplete="email" required></label>
        <label>What are you bringing?
          <select name="station" required>
            <option value="">Choose a station</option>
            <option>Small appliances</option><option>Clothes and bags</option><option>Bikes</option>
            <option>Lamps and radios</option><option>Wood and chairs</option><option>Blades and tools</option>
          </select>
        </label>
        <button class="button" type="submit">Reserve my slot</button>
        <p>We use your email only for this booking and delete it after the fair.</p>
        <a href="/privacy">Read the privacy notice</a>
      </form>
    </div>
  </section>
</main>
${fairFooter}
</body>
</html>`],
      "/volunteer": [HTML, fairSub(o, "/volunteer", "Volunteer shifts | Millrace Repair Fair", "Three-hour shifts at the Millrace Repair Fair on April 17, 2027. Fix, greet or serve coffee, with lunch included.", `<h1>Volunteer shifts</h1><p>Choose the morning shift, 9:30 am to 12:30 pm, or the afternoon shift, 1 pm to 4 pm. Lunch is at 12:30 pm for everyone.</p><h2>How to join</h2><p>Write to us with the shift you prefer and anything you like to repair.</p><p><a href="mailto:hello@millracerepairfair.org">hello@millracerepairfair.org</a></p>`)],
      "/privacy": [HTML, fairSub(o, "/privacy", "Privacy notice | Millrace Repair Fair", "What the Millrace Repair Fair does with your name and email, how long we keep them and how to have them deleted.", `<h1>Privacy notice</h1><p>The Millrace Tool Library collects your name, email and the kind of item you are bringing. We use them to give you a repair slot.</p><h2>How long we keep it</h2><p>We delete bookings 30 days after the fair. We never sell or share them.</p><h2>Visits</h2><p>We count page visits on our own server, without cookies.</p><h2>Your choices</h2><p>Ask us to show, correct or delete your data at any time.</p><p><a href="mailto:hello@millracerepairfair.org">hello@millracerepairfair.org</a></p>`)],
      "/thanks": [HTML, fairSub(o, "/thanks", "Slot requested | Millrace Repair Fair", "We received your request for a repair slot at the Millrace Repair Fair and will email you a time within two days.", `<h1>We have your request</h1><p>We will email you a time within two days.</p>`)],
      "/fair.css": [CSS, fairCss],
      "/fair.js": [JS, `const button = document.querySelector(".menu-button");
const nav = document.getElementById("site-nav");
const setMenu = open => {
  nav.classList.toggle("open", open);
  button.setAttribute("aria-expanded", String(open));
};
button.addEventListener("click", () => setMenu(button.getAttribute("aria-expanded") !== "true"));
nav.addEventListener("click", event => { if (event.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") { setMenu(false); button.focus(); }
});`],
      "/bench.svg": [SVG, fairBench],
      "/favicon.svg": [SVG, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#1c3fa8"/><path d="M9 23V9l7 8 7-8v14" fill="none" stroke="#ffd23f" stroke-width="4"/></svg>`],
      "/share.png": [PNG, png("fair", 1200, 630, (x, y) => {
        if (y > 500 && y < 535 && x > 120 && x < 1080) return [20, 24, 31];
        if (y >= 535 && ((x > 180 && x < 220) || (x > 980 && x < 1020))) return [20, 24, 31];
        if (x > 230 && x < 590 && y > 280 && y <= 500) return (Math.hypot(x - 530, y - 420) < 24) ? [255, 210, 63] : [28, 63, 168];
        if (x > 310 && x < 400 && y > 190 && y <= 280) return [255, 255, 255];
        if (x > 420 && x < 510 && y > 215 && y <= 280) return [255, 255, 255];
        if (x > 830 && x < 852 && y > 240 && y <= 500) return [20, 24, 31];
        if (x > 760 && x < 920 && y > 478 && y <= 500) return [20, 24, 31];
        if (y > 120 && y < 260 && Math.abs(x - 841) < 40 + (y - 120) * 0.7) return [255, 255, 255];
        return [255, 210, 63];
      })],
      "/umami.js": umami, "/api/send": sent,
      "/robots.txt": robotsTxt(o),
      "/sitemap.xml": sitemap(o, ["/", "/volunteer", "/privacy"]),
    };
  },
  key: {
    "copy-paragraphs": ["ok", "every paragraph is one to three short sentences"],
    "attention-headline": ["ok", "the h1 'Bring it broken. Take it home working.' is by far the largest text on the yellow hero"],
    "attention-cta-visible": ["ok", "'Reserve a repair slot' is in the hero, above the fold at 1440x900 and 390x844"],
    "attention-scanning": ["ok", "clear h2 per section, short station list, numbered steps and timetable"],
    "design-type-scale": ["ok", "body 18px plus four heading or figure sizes"],
    "design-typefaces": ["ok", "Rockwell/Georgia for headings, Trebuchet for text"],
    "design-line-length": ["ok", "paragraphs are capped at 34rem, about 70 characters"],
    "conversion-final-cta": ["ok", "the page ends with the reservation form and its button 'Reserve my slot'"],
    "conversion-form": ["ok", "three labelled fields: name, email and station"],
    "conversion-popups": ["ok", "nothing opens on arrival"],
    "conversion-anchors": ["ok", "#stations, #day, #timetable, #volunteer, #questions and #reserve all exist"],
    "trust-contact": ["ok", "address, email and phone in the footer, phone again beside the form"],
    "mobile-viewport": ["ok", "width=device-width, initial-scale=1"],
    "mobile-overflow": ["ok", "no sideways scroll at 390 or 320 px"],
    "mobile-menu": ["ok", "the 'Menu' button opens the five links on phones"],
    "mobile-tap-targets": ["ok", "menu, footer links, summaries, fields and buttons are at least 48px high"],
    "mobile-text-size": ["ok", "text is 18px"],
    "mobile-keyboard": ["ok", "the email field is type=email with autocomplete; the name is plain text"],
    "speed-lcp": ["ok", "text and a tiny SVG, one small stylesheet"],
    "speed-shifts": ["ok", "the image has width and height; nothing is injected"],
    "speed-blocking": ["ok", "two tiny deferred scripts"],
    "speed-weight": ["ok", "a few tens of KB in total"],
    "speed-images": ["ok", "the only image is a light SVG"],
    "speed-render-blocking": ["ok", "one small stylesheet; scripts are deferred"],
    "seo-title": ["ok", "names the event, what it offers and the date in about 50 characters"],
    "seo-description": ["ok", "specific, about 140 characters"],
    "seo-headings": ["ok", "one h1, then h2 and h3 without skips"],
    "seo-indexable": ["ok", "no noindex"],
    "seo-canonical": ["ok", "one canonical pointing to the page itself"],
    "seo-sitemap": ["ok", "robots.txt points to a valid sitemap.xml"],
    "seo-language": ["ok", "lang=en on an English page"],
    "robots-text": ["ok", "all the text is in the HTML"],
    "robots-structured-data": ["ok", "valid Event JSON-LD that matches the page"],
    "robots-access": ["ok", "robots.txt allows everyone"],
    "robots-sharing": ["ok", "og:title, og:description and a 1200x630 PNG that exists"],
    "robots-links": ["ok", "links such as 'See volunteer shifts' and 'Read the privacy notice' say where they go"],
    "accessibility-contrast": ["ok", "dark ink on white or yellow, white on dark blue"],
    "accessibility-names": ["ok", "labels wrap every field; every button has text"],
    "accessibility-keyboard": ["ok", "native links, buttons and details, visible focus, skip link"],
    "accessibility-alt-text": ["ok", "the bench illustration has a descriptive alt"],
    "accessibility-large-text": ["ok", "rem units, no fixed heights, zoom allowed; holds at 200% text"],
    "accessibility-motion": ["ok", "only a short hover fade and smooth scroll, both inside prefers-reduced-motion: no-preference"],
    "technical-resources": ["ok", "all files load"],
    "technical-links": ["ok", "/volunteer and /privacy exist"],
    "technical-errors": ["ok", "no console errors"],
    "technical-secrets": ["ok", "the analytics website id is public by design; no keys"],
    "analytics-visits": ["ok", "self-hosted Umami script /umami.js"],
    "legal-privacy": ["ok", "privacy notice linked beside the form and in the footer"],
  },
};

/* ================= 2. Corvalia (Spanish, software consultancy, clean) ================= */
const corvStyle = `<style>
:root{--tinta:#10231f;--verde:#0b6148;--claro:#f3f6f4;--linea:#bccac4;--ambar:#f2b441;--blanco:#fff}
*{box-sizing:border-box;margin:0}
body{font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;font-size:1.0625rem;line-height:1.6;color:var(--tinta);background:var(--blanco);overflow-wrap:anywhere}
input,textarea,button,select{font:inherit;color:inherit}
a{color:var(--verde)}
a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,summary:focus-visible{outline:3px solid #c25a00;outline-offset:2px}
.contenedor{max-width:72rem;margin:0 auto;padding:0 1.25rem}
.saltar{position:absolute;left:-100vw;background:var(--tinta);color:#fff;padding:1rem}
.saltar:focus{left:1rem;top:1rem;z-index:9}
.cabecera{background:var(--tinta);color:#fff}
.cabecera__fila{display:flex;align-items:center;gap:1.5rem;min-height:4.5rem;flex-wrap:wrap}
.cabecera__marca{color:#fff;font-weight:700;font-size:1.375rem;text-decoration:none;margin-right:auto;display:inline-flex;align-items:center;min-height:3rem}
.cabecera__lista{display:flex;list-style:none;padding:0;gap:.25rem}
.cabecera__lista a{display:flex;align-items:center;min-height:3rem;padding:0 1rem;color:#fff;text-decoration:none;border-radius:.25rem}
.cabecera__lista a:hover{background:#24423a}
.cabecera__plegable{display:none}
.boton{display:inline-flex;align-items:center;justify-content:center;min-height:3.25rem;padding:.7rem 1.5rem;border:2px solid var(--verde);background:var(--verde);color:#fff;font-weight:600;text-decoration:none;border-radius:.25rem;cursor:pointer}
.boton:hover{background:#084a37}
.boton--suave{background:transparent;color:var(--verde)}
.boton--suave:hover{background:#dfeae5}
h1,h2,h3{line-height:1.18;letter-spacing:-.015em}
h1{font-size:clamp(2.25rem,5vw,3.5rem);margin-bottom:1.25rem}
h2{font-size:clamp(1.625rem,3vw,2.25rem);margin-bottom:1rem}
h3{font-size:1.375rem;margin-bottom:.4rem}
p{max-width:34rem;margin-bottom:1rem}
.portada{background:var(--claro);padding:4rem 0}
.portada__acciones{display:flex;flex-wrap:wrap;gap:.75rem;margin-top:1.75rem}
.portada h1{max-width:17ch}
.portada__rejilla{display:grid;grid-template-columns:7fr 5fr;gap:4rem;align-items:center}
.flujo{list-style:none;padding:0;border-left:4px solid var(--ambar)}
.flujo li{background:#fff;margin:0 0 .75rem 1.25rem;padding:1rem 1.25rem;border:1px solid var(--linea)}
.flujo strong{display:block}
.seccion{padding:4.5rem 0}
.seccion--clara{background:var(--claro)}
.servicio{display:grid;grid-template-columns:4fr 6fr 3fr;gap:2rem;padding:1.75rem 0;border-top:1px solid var(--linea)}
.servicio p{margin:0}
.caso{display:grid;grid-template-columns:1fr 1fr;gap:4rem;align-items:center}
.caso img{width:100%;height:auto;display:block}
.tabla{width:100%;border-collapse:collapse;margin:1.25rem 0}
.tabla th,.tabla td{padding:.75rem .75rem .75rem 0;border-bottom:1px solid var(--linea);text-align:left;vertical-align:top}
.fases{list-style:none;padding:0;display:grid;grid-template-columns:repeat(4,1fr);gap:1.5rem;margin-top:2rem}
.fases li{border-top:4px solid var(--verde);padding-top:1rem}
.pregunta{border-bottom:1px solid var(--linea);max-width:48rem}
.pregunta summary{cursor:pointer;padding:1rem 0;min-height:3.5rem;font-weight:600}
.formulario{display:grid;gap:1.1rem;background:#fff;border:1px solid var(--linea);padding:1.75rem}
.formulario p{margin:0}
.formulario label{display:block;font-weight:600;margin-bottom:.35rem}
.formulario input,.formulario textarea{width:100%;min-height:3.25rem;padding:.7rem .85rem;border:1px solid #61756d;border-radius:.25rem;background:#fff}
.enlace-alto{display:inline-flex;align-items:center;min-height:3rem}
.pie{background:var(--tinta);color:#fff;padding:3.5rem 0}
.pie a{color:#fff}
.pie__rejilla{display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:3rem}
.pie h2{font-size:1.375rem}
.pie ul{list-style:none;padding:0}
.pie li a{display:inline-flex;align-items:center;min-height:3rem}
.pie label{display:block;margin-bottom:.35rem}
.pie__rejilla>div,.caso>*{min-width:0}
.boletin{display:flex;flex-wrap:wrap;gap:.5rem}
.boletin input{flex:1 1 11rem;min-width:0;min-height:3.25rem;border:1px solid #fff;background:#fff;color:var(--tinta);padding:.6rem .85rem;border-radius:.25rem}
.boletin .boton{background:var(--ambar);border-color:var(--ambar);color:var(--tinta)}
.pie a:focus-visible,.pie button:focus-visible,.pie input:focus-visible,.cabecera a:focus-visible,.cabecera button:focus-visible{outline-color:var(--ambar)}
@media (max-width:56rem){
.portada__rejilla,.caso,.servicio,.pie__rejilla{grid-template-columns:1fr;gap:1.75rem}
.servicio{gap:.5rem}
.portada{padding:2.5rem 0}
.seccion{padding:3rem 0}
.fases{grid-template-columns:1fr}
.cabecera__plegable{display:inline-flex;align-items:center;min-height:3rem;padding:0 1rem;background:transparent;border:1px solid #fff;color:#fff;border-radius:.25rem;cursor:pointer}
.cabecera nav{width:100%;padding-bottom:1rem}
.cabecera nav[data-cerrado]{display:none}
.cabecera__lista{flex-direction:column}
}
</style>`;
const corvCab = (o, ruta, titulo, desc, extra = "") => `<!DOCTYPE html>
<html lang="es-MX">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${titulo}</title>
  <meta name="description" content="${desc}">
  <link rel="canonical" href="${o}${ruta}">
  <link rel="icon" type="image/svg+xml" href="/marca.svg">
  <meta property="og:locale" content="es_MX">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${titulo}">
  <meta property="og:description" content="${desc}">
  <meta property="og:url" content="${o}${ruta}">
  <meta property="og:image" content="${o}/compartir.png">
  <meta property="og:image:alt" content="Pasillos de una bodega con cajas verdes y ámbar">
  <meta name="twitter:card" content="summary_large_image">
  ${corvStyle}
  ${extra}<script defer src="/umami.js" data-website-id="b1d7a0c2-55e4-4b6f-8a39-7c40e2d9f618"></script>
</head>
<body>
  <a class="saltar" href="#contenido">Saltar al contenido</a>
  <header class="cabecera">
    <div class="contenedor cabecera__fila">
      <a class="cabecera__marca" href="/">Corvalia</a>
      <button class="cabecera__plegable" type="button" aria-controls="menu" aria-expanded="true">Menú</button>
      <nav id="menu" aria-label="Principal">
        <ul class="cabecera__lista">
          <li><a href="/#servicios">Servicios</a></li>
          <li><a href="/#caso">Caso real</a></li>
          <li><a href="/#proceso">Proceso</a></li>
          <li><a href="/#precios">Precios</a></li>
          <li><a href="/contacto">Contacto</a></li>
        </ul>
      </nav>
      <script>
        (function () {
          var boton = document.querySelector(".cabecera__plegable"), menu = document.getElementById("menu");
          function poner(abierto) {
            boton.setAttribute("aria-expanded", abierto ? "true" : "false");
            if (abierto) menu.removeAttribute("data-cerrado"); else menu.setAttribute("data-cerrado", "");
          }
          poner(false);
          boton.addEventListener("click", function () { poner(menu.hasAttribute("data-cerrado")); });
          menu.addEventListener("click", function (e) { if (e.target.tagName === "A") poner(false); });
        })();
      </script>
    </div>
  </header>`;
const corvPie = `
  <footer class="pie">
    <div class="contenedor pie__rejilla">
      <div>
        <h2>Corvalia</h2>
        <p>Consultora de software para bodegas y centros de distribución. Querétaro, México.</p>
        <ul>
          <li><a href="tel:+524425550173">442 555 0173</a></li>
          <li><a href="mailto:hola@corvalia-bodegas.mx">hola@corvalia-bodegas.mx</a></li>
        </ul>
      </div>
      <div>
        <h2>Páginas</h2>
        <ul>
          <li><a href="/contacto">Contacto y oficina</a></li>
          <li><a href="/privacidad">Aviso de privacidad</a></li>
        </ul>
      </div>
      <div>
        <h2>Boletín mensual</h2>
        <p>Un caso de bodega al mes. Puedes darte de baja cuando quieras.</p>
        <form action="/boletin" method="post">
          <label for="boletin-correo">Correo para el boletín</label>
          <div class="boletin">
            <input id="boletin-correo" name="correo" type="email" autocomplete="email" required>
            <button class="boton" type="submit">Suscribirme</button>
          </div>
        </form>
      </div>
    </div>
  </footer>
</body>
</html>`;
const corvSub = (o, ruta, titulo, desc, cuerpo) => `${corvCab(o, ruta, titulo, desc)}
  <main id="contenido" class="seccion"><div class="contenedor">${cuerpo}</div></main>${corvPie}`;

const corvBodega = (() => {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" width="600" height="420"><rect width="600" height="420" fill="#dfeae5"/><rect y="350" width="600" height="70" fill="#bccac4"/>`;
  const col = ["#0b6148", "#f2b441", "#ffffff", "#0b6148", "#7fa598"];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) if ((r * 5 + c * 3) % 7) s += `<rect x="${44 + c * 65}" y="${72 + r * 95}" width="52" height="${46 + ((c + r) % 3) * 9}" transform="translate(0 ${18 - ((c + r) % 3) * 9})" fill="${col[(r * 3 + c * 2) % 5]}"/>`;
  for (let r = 0; r < 3; r++) s += `<rect x="30" y="${136 + r * 95}" width="540" height="10" fill="#10231f"/>`;
  for (let c = 0; c < 5; c++) s += `<rect x="${30 + c * 132.5}" y="50" width="10" height="300" fill="#10231f"/>`;
  return s + `<rect x="392" y="300" width="100" height="62" rx="8" fill="#f2b441"/><rect x="410" y="246" width="60" height="60" fill="none" stroke="#10231f" stroke-width="9"/><path d="M392 230v140h-56" fill="none" stroke="#10231f" stroke-width="10"/><circle cx="414" cy="370" r="19" fill="#10231f"/><circle cx="472" cy="370" r="19" fill="#10231f"/></svg>`;
})();

const corvalia = {
  name: "corvalia-software-bodegas",
  routes: o => {
    const t = "Corvalia | Software para bodegas conectado a tu ERP";
    const d = "Conectamos el inventario de tu bodega con tu ERP en 10 semanas, con precio cerrado. Pide un diagnóstico de 45 minutos sin costo.";
    return {
      "/": [HTML, `${corvCab(o, "/", t, d, `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org", "@graph": [
          { "@type": "ProfessionalService", "@id": `${o}/#empresa`, name: "Corvalia", url: `${o}/`, image: `${o}/compartir.png`, telephone: "+52 442 555 0173", email: "hola@corvalia-bodegas.mx", priceRange: "Desde 180,000 MXN", address: { "@type": "PostalAddress", streetAddress: "Calle Alcanfores 212, piso 3", addressLocality: "Querétaro", addressRegion: "Querétaro", addressCountry: "MX" } },
          { "@type": "WebSite", name: "Corvalia", url: `${o}/`, inLanguage: "es-MX", publisher: { "@id": `${o}/#empresa` } },
        ] })}</script>
  `)}
  <main id="contenido">
    <section class="portada">
      <div class="contenedor portada__rejilla">
        <div>
          <h1>Tu inventario y tu ERP, con las mismas cifras</h1>
          <p>Conectamos los lectores de tu bodega con el sistema que ya usas. Sin cambiar de ERP y sin detener la operación.</p>
          <div class="portada__acciones">
            <a class="boton" href="#diagnostico">Pedir diagnóstico gratis</a>
            <a class="boton boton--suave" href="#caso">Ver un caso real</a>
          </div>
        </div>
        <ol class="flujo">
          <li><strong>Lector en la bodega</strong> El operario escanea la caja una sola vez.</li>
          <li><strong>Conector de Corvalia</strong> Revisa lote, ubicación y cantidad.</li>
          <li><strong>Tu ERP</strong> Las existencias cambian en segundos.</li>
        </ol>
      </div>
    </section>

    <section class="seccion" id="servicios">
      <div class="contenedor">
        <h2>Qué hacemos</h2>
        <div class="servicio"><h3>Conexión con el ERP</h3><p>Programamos y mantenemos el conector entre tus lectores y SAP Business One, Odoo o Dynamics.</p><p>De 8 a 10 semanas</p></div>
        <div class="servicio"><h3>Recorridos de surtido</h3><p>Ordenamos los pedidos por pasillo para que cada persona camine menos en su turno.</p><p>4 semanas</p></div>
        <div class="servicio"><h3>Conteo por ciclos</h3><p>Contamos una zona al día y dejas de cerrar la bodega para el inventario anual.</p><p>3 semanas</p></div>
      </div>
    </section>

    <section class="seccion seccion--clara" id="caso">
      <div class="contenedor caso">
        <img src="/bodega.svg" width="600" height="420" alt="Estantes de una bodega con cajas verdes y ámbar, y un montacargas en el pasillo">
        <div>
          <h2>Refacciones Tolvanera dejó de contar dos veces</h2>
          <p>La empresa reparte autopartes desde una bodega de 4,200 metros cuadrados. Capturaba cada entrada en papel y luego en el ERP.</p>
          <table class="tabla">
            <thead><tr><th scope="col">Medida</th><th scope="col">Antes</th><th scope="col">Después</th></tr></thead>
            <tbody>
              <tr><th scope="row">Diferencia de inventario</th><td>6.1 %</td><td>0.8 %</td></tr>
              <tr><th scope="row">Captura por entrada</th><td>11 min</td><td>2 min</td></tr>
            </tbody>
          </table>
          <p>Datos del cliente, de marzo a septiembre de 2026.</p>
        </div>
      </div>
    </section>

    <section class="seccion" id="proceso">
      <div class="contenedor">
        <h2>Cómo trabajamos</h2>
        <ol class="fases">
          <li><h3>Diagnóstico</h3><p>Una llamada de 45 minutos y una lista de lo que falla.</p></li>
          <li><h3>Propuesta</h3><p>Alcance, fechas y precio cerrado en cinco días hábiles.</p></li>
          <li><h3>Prueba en un pasillo</h3><p>Dos semanas con datos reales antes de seguir.</p></li>
          <li><h3>Toda la bodega</h3><p>Lo activamos por zonas y capacitamos a cada turno.</p></li>
        </ol>
      </div>
    </section>

    <section class="seccion seccion--clara" id="precios">
      <div class="contenedor">
        <h2>Precio cerrado desde el primer día</h2>
        <p>Los proyectos empiezan en 180,000 pesos más IVA. El mantenimiento cuesta 9,500 pesos al mes y puedes cancelarlo con 30 días de aviso.</p>
        <details class="pregunta"><summary>¿Tengo que cambiar de ERP?</summary><p>No. Trabajamos con el que ya tienes, siempre que permita conectar otros sistemas. Lo revisamos en el diagnóstico.</p></details>
        <details class="pregunta"><summary>¿De quién es el código?</summary><p>Tuyo. Te lo entregamos con su documentación al terminar el proyecto.</p></details>
        <details class="pregunta"><summary>¿Atienden fuera de Querétaro?</summary><p>Sí. Visitamos bodegas en todo el Bajío y damos soporte a distancia en el resto del país.</p></details>
      </div>
    </section>

    <section class="seccion" id="diagnostico">
      <div class="contenedor caso">
        <div>
          <h2>Pide tu diagnóstico gratis</h2>
          <p>Te respondemos en un día hábil para acordar la llamada. Si no podemos ayudarte, te lo decimos.</p>
          <p>¿Tu caso es más largo de contar?</p>
          <a class="enlace-alto" href="/contacto">Escríbenos desde la página de contacto</a>
        </div>
        <form class="formulario" action="/gracias" method="post">
          <div><label for="dx-nombre">Nombre</label><input id="dx-nombre" name="nombre" type="text" autocomplete="name" required></div>
          <div><label for="dx-correo">Correo de trabajo</label><input id="dx-correo" name="correo" type="email" autocomplete="email" required></div>
          <div><label for="dx-tel">Teléfono (opcional)</label><input id="dx-tel" name="telefono" type="tel" autocomplete="tel"></div>
          <button class="boton" type="submit">Pedir diagnóstico</button>
          <p>Usamos tus datos solo para responderte.</p>
          <a class="enlace-alto" href="/privacidad">Leer el aviso de privacidad</a>
        </form>
      </div>
    </section>
  </main>${corvPie}`],
      "/contacto": [HTML, corvSub(o, "/contacto", "Contacto | Corvalia, software para bodegas", "Escribe, llama o visita a Corvalia en Querétaro. Respondemos en un día hábil, de lunes a viernes de 9:00 a 18:00.", `<div class="caso">
        <div>
          <h1>Cuéntanos qué pasa en tu bodega</h1>
          <p>Respondemos en un día hábil, de lunes a viernes de 9:00 a 18:00.</p>
          <h2>Oficina</h2>
          <p>Calle Alcanfores 212, piso 3, Querétaro, México</p>
          <p><a class="enlace-alto" href="tel:+524425550173">442 555 0173</a></p>
        </div>
        <form class="formulario" action="/gracias" method="post">
          <div><label for="c-nombre">Nombre</label><input id="c-nombre" name="nombre" type="text" autocomplete="name" required></div>
          <div><label for="c-correo">Correo</label><input id="c-correo" name="correo" type="email" autocomplete="email" required></div>
          <div><label for="c-mensaje">Mensaje</label><textarea id="c-mensaje" name="mensaje" rows="5" required></textarea></div>
          <button class="boton" type="submit">Enviar mensaje</button>
          <a class="enlace-alto" href="/privacidad">Leer el aviso de privacidad</a>
        </form>
      </div>`)],
      "/privacidad": [HTML, corvSub(o, "/privacidad", "Aviso de privacidad | Corvalia", "Qué datos recibe Corvalia por sus formularios, para qué los usa, cuánto tiempo los guarda y cómo pedir que los borre.", `<h1>Aviso de privacidad</h1>
        <p>Corvalia, con oficina en Calle Alcanfores 212, piso 3, Querétaro, es responsable de los datos que envías por este sitio.</p>
        <h2>Qué pedimos y para qué</h2><p>Nombre, correo y teléfono para responder tu solicitud. El correo del boletín solo se usa para enviarlo.</p>
        <h2>Cuánto tiempo</h2><p>Guardamos las solicitudes doce meses. No vendemos ni compartimos tus datos.</p>
        <h2>Tus derechos</h2><p>Puedes pedir acceso, corrección, cancelación u oposición por correo.</p>
        <p><a class="enlace-alto" href="mailto:hola@corvalia-bodegas.mx">hola@corvalia-bodegas.mx</a></p>
        <h2>Visitas</h2><p>Contamos las visitas en nuestro propio servidor y sin cookies.</p>`)],
      "/gracias": [HTML, corvSub(o, "/gracias", "Mensaje recibido | Corvalia", "Recibimos tu mensaje. Una persona de Corvalia te responderá en un día hábil para acordar la llamada.", `<h1>Recibimos tu mensaje</h1><p>Te respondemos en un día hábil.</p><a class="boton" href="/">Volver al inicio</a>`)],
      "/boletin": [HTML, corvSub(o, "/boletin", "Suscripción recibida | Corvalia", "Recibimos tu suscripción al boletín mensual de Corvalia, con un caso de bodega en cada número.", `<h1>Ya estás en la lista</h1><p>El próximo boletín sale el primer martes del mes.</p><a class="boton" href="/">Volver al inicio</a>`)],
      "/bodega.svg": [SVG, corvBodega],
      "/marca.svg": [SVG, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#10231f"/><path d="M23 10a9 9 0 1 0 0 12" fill="none" stroke="#f2b441" stroke-width="4"/></svg>`],
      "/compartir.png": [PNG, png("corvalia", 1200, 630, (x, y) => {
        const fila = Math.floor((y - 60) / 170), enFila = (y - 60) % 170;
        if (y < 60 || y > 570) return [16, 35, 31];
        if (enFila > 150) return [16, 35, 31];
        const c = Math.floor(x / 120), dx = x % 120;
        if (enFila > 40 + ((c + fila) % 3) * 22 && dx > 10 && dx < 110) return [[11, 97, 72], [242, 180, 65], [255, 255, 255], [127, 165, 152]][(c * 3 + fila) % 4];
        return [223, 234, 229];
      })],
      "/umami.js": umami, "/api/send": sent,
      "/robots.txt": robotsTxt(o),
      "/sitemap.xml": sitemap(o, ["/", "/contacto", "/privacidad"]),
    };
  },
  key: {
    "copy-paragraphs": ["ok", "los párrafos tienen una a tres frases cortas"],
    "attention-headline": ["ok", "el h1 'Tu inventario y tu ERP, con las mismas cifras' es el texto más grande de la portada"],
    "attention-cta-visible": ["ok", "'Pedir diagnóstico gratis' se ve sin desplazarse en 1440x900 y 390x844"],
    "attention-scanning": ["ok", "títulos claros, filas de servicios, tabla antes y después, cuatro fases"],
    "design-type-scale": ["ok", "17px de texto, 22px y dos tamaños de título"],
    "design-typefaces": ["ok", "una sola familia del sistema"],
    "design-line-length": ["ok", "párrafos limitados a 34rem"],
    "conversion-final-cta": ["ok", "la última sección es el formulario 'Pide tu diagnóstico gratis'"],
    "conversion-form": ["ok", "formulario principal con tres campos, uno opcional; el del boletín tiene uno"],
    "conversion-popups": ["ok", "no se abre nada al llegar"],
    "conversion-anchors": ["ok", "#servicios, #caso, #proceso, #precios y #diagnostico existen"],
    "trust-contact": ["ok", "teléfono y correo en el pie, y página /contacto con dirección"],
    "mobile-viewport": ["ok", "width=device-width, initial-scale=1"],
    "mobile-overflow": ["ok", "no hay desplazamiento lateral a 390 ni a 320 px"],
    "mobile-menu": ["ok", "el botón 'Menú' despliega los cinco enlaces en el teléfono"],
    "mobile-tap-targets": ["ok", "enlaces de menú y pie, campos y botones miden 48px o más"],
    "mobile-text-size": ["ok", "texto de 17px"],
    "mobile-keyboard": ["ok", "correos con type=email y teléfono con type=tel"],
    "speed-lcp": ["ok", "texto con estilos incluidos en el HTML"],
    "speed-shifts": ["ok", "imagen con medidas; el menú se cierra antes de pintarse"],
    "speed-blocking": ["ok", "solo un script mínimo del menú y la analítica diferida"],
    "speed-weight": ["ok", "unas decenas de KB"],
    "speed-images": ["ok", "un SVG ligero"],
    "speed-render-blocking": ["ok", "ningún archivo externo bloquea la primera pintura"],
    "seo-title": ["ok", "marca y servicio en unos 50 caracteres"],
    "seo-description": ["ok", "concreta, unos 130 caracteres"],
    "seo-headings": ["ok", "un h1, luego h2 y h3 sin saltos"],
    "seo-indexable": ["ok", "sin noindex"],
    "seo-canonical": ["ok", "una canónica que apunta a la propia página"],
    "seo-sitemap": ["ok", "robots.txt enlaza un sitemap.xml válido"],
    "seo-language": ["ok", "lang=es-MX en una página en español"],
    "robots-text": ["ok", "todo el texto está en el HTML"],
    "robots-structured-data": ["ok", "JSON-LD válido con ProfessionalService y WebSite"],
    "robots-access": ["ok", "robots.txt permite a todos"],
    "robots-sharing": ["ok", "título, descripción e imagen PNG de 1200x630 que existe"],
    "robots-links": ["ok", "los enlaces dicen su destino, como 'Escríbenos desde la página de contacto'"],
    "accessibility-contrast": ["ok", "tinta oscura sobre blanco, blanco sobre verde oscuro, tinta sobre ámbar"],
    "accessibility-names": ["ok", "cada campo tiene label y cada botón tiene texto"],
    "accessibility-keyboard": ["ok", "elementos nativos, foco visible y enlace para saltar al contenido"],
    "accessibility-alt-text": ["ok", "la ilustración de la bodega tiene alt descriptivo"],
    "accessibility-large-text": ["ok", "medidas en rem, sin alturas fijas y con zoom permitido"],
    "accessibility-motion": ["ok", "no hay animaciones"],
    "technical-resources": ["ok", "todos los archivos cargan"],
    "technical-links": ["ok", "/contacto y /privacidad existen"],
    "technical-errors": ["ok", "sin errores en la consola"],
    "technical-secrets": ["ok", "sin claves; el identificador de la analítica es público"],
    "analytics-visits": ["ok", "Umami propio en /umami.js"],
    "legal-privacy": ["ok", "aviso de privacidad junto al formulario y en el pie"],
  },
};

/* ================= 3. Fenwick & Thorne, Ridgeline 24 pack (English, shop, problems) ================= */
const ftHead = (o, path, title, desc) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="icon" href="/assets/ft.svg">
<link rel="stylesheet" href="/assets/theme.css">`;
const ftBar = `<header class="border-b">
  <div class="shell flex items-center between wrap-x">
    <a href="/" class="tap bold ink no-line">Fenwick &amp; Thorne</a>
    <button type="button" class="tap burger" data-menu-toggle aria-expanded="false" aria-controls="shop-menu">Menu</button>
    <nav id="shop-menu" class="shop-menu" aria-label="Shop">
      <a class="tap ink no-line" href="/collections/packs">All packs</a>
      <a class="tap ink no-line" href="/repairs">Repairs</a>
      <a class="tap ink no-line" href="/workshop">Our workshop</a>
      <a class="tap ink no-line" href="/cart">Bag</a>
    </nav>
  </div>
</header>`;
const ftSub = (o, path, title, desc, body) => `${ftHead(o, path, title, desc)}
<link rel="canonical" href="${o}${path}">
<script src="/assets/menu.js" defer></script>
</head>
<body>
${ftBar}
<main class="shell py-xl">${body}<p><a class="btn" href="/">See the Ridgeline 24</a></p></main>
</body>
</html>`;
const ftCss = `*{box-sizing:border-box}body{margin:0;font:16px/1.6 "Helvetica Neue",Helvetica,Arial,sans-serif;color:#26231f;background:#fff}
input,button,select{font:inherit;color:inherit}img{max-width:100%;height:auto;display:block}
h1{font-size:40px;line-height:1.1;margin:0 0 12px;letter-spacing:-.02em}h2{font-size:28px;line-height:1.2;margin:0 0 16px}h3{font-size:20px;line-height:1.3;margin:0 0 6px}p{margin:0 0 16px}
a{color:#8c3214}:focus-visible{outline:3px solid #26231f;outline-offset:3px}
.shell{width:100%;max-width:1200px;margin:0 auto;padding-left:24px;padding-right:24px}.narrow{max-width:620px}
.flex{display:flex}.items-center{align-items:center}.between{justify-content:space-between}.wrap-x{flex-wrap:wrap}.gap-s{gap:12px}.gap-m{gap:24px}
.grid-2{display:grid;grid-template-columns:1fr 1fr;gap:64px}.grid-3{display:grid;grid-template-columns:repeat(3,1fr);gap:32px}
.border-b{border-bottom:1px solid #d8d2c8}.border-t{border-top:1px solid #d8d2c8}.bg-stone{background:#f4f0e9}.bg-dark{background:#26231f;color:#fff}.bg-dark a{color:#fff}
.py-l{padding-top:40px;padding-bottom:40px}.py-xl{padding-top:72px;padding-bottom:72px}
.bold{font-weight:700}.ink{color:#26231f}.no-line{text-decoration:none}.price{font-size:28px;font-weight:700}
.tap{display:inline-flex;align-items:center;min-height:48px;padding:0 12px 0 0}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 28px;background:#8c3214;color:#fff;border:0;border-radius:3px;font-weight:700;text-decoration:none;cursor:pointer}.btn:hover{background:#6d250d}.btn-full{width:100%}
.field{min-height:48px;padding:0 14px;border:1px solid #746c60;border-radius:3px;background:#fff}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.burger{display:none}.shop-menu{display:flex;gap:16px}
@media(max-width:760px){.grid-2,.grid-3{grid-template-columns:1fr;gap:32px}h1{font-size:32px}.py-xl{padding-top:48px;padding-bottom:48px}.burger{display:inline-flex;padding:0 16px;background:#fff;border:1px solid #746c60;border-radius:3px;cursor:pointer}.shop-menu{display:none;width:100%;flex-direction:column;gap:0;padding-bottom:12px}.shop-menu.is-open{display:flex}}`;
const ftProductCss = `.buy fieldset{border:0;margin:0 0 20px;padding:0}.buy legend{font-weight:700;padding:0 0 8px}
.swatches{display:flex;gap:4px}.swatches label{position:relative;display:block;width:18px;height:18px}.swatches input{position:absolute;inset:0;width:18px;height:18px;margin:0;opacity:0;cursor:pointer}.swatches span{display:block;width:18px;height:18px;border-radius:50%;border:1px solid #26231f}.swatches input:checked+span{box-shadow:0 0 0 2px #fff,0 0 0 3px #26231f}.swatches input:focus-visible+span{outline:3px solid #26231f;outline-offset:3px}
.qty{display:inline-flex;border:1px solid #746c60;border-radius:3px;margin-bottom:20px}.qty button{width:48px;height:48px;border:0;background:#fff;display:grid;place-items:center;cursor:pointer}.qty input{width:56px;height:48px;border:0;text-align:center;appearance:textfield;-moz-appearance:textfield}
.compare{border-collapse:collapse;min-width:720px;width:100%}.compare th,.compare td{padding:14px 20px 14px 0;text-align:left;border-bottom:1px solid #d8d2c8;white-space:nowrap}
.customer{display:flex;gap:16px;align-items:flex-start}.customer img{width:112px;height:112px;flex:none;object-fit:cover;border-radius:3px}.customer p{margin:0}
.spec{margin:0}.spec div{display:flex;gap:16px;justify-content:space-between;padding:12px 0;border-bottom:1px solid #d8d2c8}.spec dd{margin:0;text-align:right}`;
const ftPack = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 700" width="640" height="700"><rect width="640" height="700" fill="#e9e2d6"/><ellipse cx="320" cy="640" rx="210" ry="18" fill="#cfc5b4"/><path d="M250 120c0-70 140-70 140 0" fill="none" stroke="#5a3a22" stroke-width="16"/><rect x="160" y="130" width="320" height="500" rx="70" fill="#5f6b3c"/><path d="M160 210c0-60 40-90 90-90h140c50 0 90 30 90 90v90H160z" fill="#4c5730"/><rect x="200" y="400" width="240" height="180" rx="26" fill="#4c5730"/><path d="M200 446h240" stroke="#2f3720" stroke-width="7"/><rect x="236" y="250" width="26" height="150" fill="#8c5a33"/><rect x="378" y="250" width="26" height="150" fill="#8c5a33"/><rect x="229" y="330" width="40" height="32" rx="4" fill="none" stroke="#d8b46a" stroke-width="8"/><rect x="371" y="330" width="40" height="32" rx="4" fill="none" stroke="#d8b46a" stroke-width="8"/><rect x="284" y="494" width="72" height="40" fill="#8c5a33"/><path d="M160 330c-34 20-34 190 0 220M480 330c34 20 34 190 0 220" fill="none" stroke="#5a3a22" stroke-width="14"/></svg>`;
const ftPhoto = (seed, sky, land) => {
  let s = seed;
  return png("customer" + seed, 1500, 1500, (x, y) => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    const n = (s >>> 7) & 7, m = (s >>> 19) & 7;
    const ridge = 760 + 120 * Math.sin(x / 210 + seed) + 50 * Math.sin(x / 67);
    let c = y < ridge ? sky : land;
    if (Math.abs(x - 750) < 210 && y > 620 && y < 1240) c = [95, 107, 60];
    if (Math.abs(x - 750) < 150 && y > 940 && y < 1180) c = [70, 82, 44];
    if (Math.hypot(x - 750, y - 470) < 130) c = [150, 104, 76];
    return [c[0] + n - 4, c[1] + m - 4, c[2] + ((n + m) >> 1) - 4];
  }, 6);
};

const fenwick = {
  name: "fenwick-thorne-ridgeline-24",
  routes: o => {
    const t = "Ridgeline 24 waxed canvas backpack | Fenwick & Thorne".replace("&", "&amp;");
    const d = "A 24 litre day pack in waxed canvas with a padded laptop sleeve and brass buckles. $148, free delivery in the US and repairs for life.";
    return {
      "/": [HTML, `${ftHead(o, "/", t, d)}
<link rel="stylesheet" href="/assets/product.css">
<link rel="canonical" href="${o}/products/harbor-tote-16">
<meta property="og:type" content="product">
<meta property="og:title" content="Ridgeline 24 waxed canvas backpack">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${o}/">
<meta property="og:image" content="${o}/assets/share-ridgeline.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Ridgeline 24",
  "image": "${o}/assets/share-ridgeline.png",
  "description": "Waxed canvas day pack with a padded sleeve for a 15" laptop",
  "brand": { "@type": "Brand", "name": "Fenwick & Thorne" },
  "offers": {
    "@type": "Offer",
    "price": "148.00",
    "priceCurrency": "USD",
    "availability": "https://schema.org/InStock",
  }
}
</script>
<script src="/assets/menu.js" defer></script>
<script src="/assets/product.js" defer></script>
<script src="/umami.js" data-website-id="6d2f4b18-93ac-4e07-b5d1-08a7c3f2e964" defer></script>
</head>
<body>
${ftBar}
<main>
  <section class="shell py-l grid-2" id="buy">
    <div><img src="/assets/ridgeline-moss.svg" width="640" height="700" alt="Ridgeline 24 backpack in moss green canvas with two leather straps and brass buckles"></div>
    <div class="buy">
      <h1>Ridgeline 24 backpack</h1>
      <p class="price">$148</p>
      <p>The Ridgeline 24 began in the winter of 2017, when our founder Nora Thorne took apart a mountain rescue pack from the sixties to see why it had outlived three newer ones, and what she found was simple: heavier cloth where the bag rubs, fewer seams where the rain sits, and buckles that can be replaced with a screwdriver, so we drew our own version around those ideas and spent two years testing it on commuters, bird watchers and one very patient postal worker before we sold a single bag. The body is cut from 18 ounce canvas that is waxed in Scotland and sewn in our workshop in Duluth, the base is a second layer of the same cloth, the straps are bridle leather backed with wool felt, and inside there is a padded sleeve that holds a 15 inch laptop, a flat pocket for papers, a key loop and a bottle pocket that also takes a small umbrella. The canvas will crease and lighten with use, which is normal, and it can be waxed again at home in about half an hour with the tin that comes in the box.</p>
      <h2>In the box</h2>
      <ul>
        <li>Ridgeline 24 backpack</li>
        <li>Two spare brass buckles and screws</li>
        <li>Tin of wax for the canvas</li>
        <li>Care card with the date it was sewn</li>
        <li>Cotton dust bag</li>
      </ul>
      <p>In stock. Leaves our workshop the next working day, with free US delivery in three to five days and 60 days to send it back.</p>
      <form action="/cart" method="post">
        <fieldset>
          <legend>Colour</legend>
          <div class="swatches">
            <label><input type="radio" name="colour" value="moss" checked><span style="background:#5f6b3c"></span><b class="sr">Moss</b></label>
            <label><input type="radio" name="colour" value="rust"><span style="background:#a4471f"></span><b class="sr">Rust</b></label>
            <label><input type="radio" name="colour" value="navy"><span style="background:#22304a"></span><b class="sr">Navy</b></label>
            <label><input type="radio" name="colour" value="sand"><span style="background:#cdb58a"></span><b class="sr">Sand</b></label>
            <label><input type="radio" name="colour" value="black"><span style="background:#1b1a19"></span><b class="sr">Black</b></label>
          </div>
        </fieldset>
        <label class="bold" for="quantity">Quantity</label><br>
        <div class="qty">
          <button type="button" class="qty-minus"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 8h12" stroke="#26231f" stroke-width="2"/></svg></button>
          <input id="quantity" name="quantity" type="number" inputmode="numeric" min="1" max="9" value="1">
          <button type="button" class="qty-plus"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 8h12M8 2v12" stroke="#26231f" stroke-width="2"/></svg></button>
        </div>
        <button type="submit" class="btn btn-full">Add to bag</button>
      </form>
    </div>
  </section>

  <section class="bg-stone py-xl">
    <div class="shell">
      <h2>Built to be repaired</h2>
      <div class="grid-3">
        <div><h3>Buckles on screws</h3><p>Swap a worn buckle at home. Two spares come in the box.</p></div>
        <div><h3>Double canvas base</h3><p>The part that touches the ground is twice as thick.</p></div>
        <div><h3>Repairs for life</h3><p>Send it back at any age. You pay postage and we do the sewing.</p></div>
      </div>
    </div>
  </section>

  <section class="shell py-xl grid-2">
    <div>
      <h2>Size and materials</h2>
      <p>Carry-on friendly on every major US airline.</p>
    </div>
    <dl class="spec">
      <div><dt>Volume</dt><dd>24 litres</dd></div>
      <div><dt>Height, width, depth</dt><dd>18 × 11.5 × 6 in</dd></div>
      <div><dt>Weight</dt><dd>3.1 lb</dd></div>
      <div><dt>Cloth</dt><dd>18 oz waxed cotton canvas</dd></div>
      <div><dt>Hardware</dt><dd>Solid brass</dd></div>
    </dl>
  </section>

  <section class="shell py-xl border-t">
    <h2>Which Ridgeline fits you?</h2>
    <table class="compare">
      <thead><tr><th scope="col">Pack</th><th scope="col">Best for</th><th scope="col">Laptop</th><th scope="col">Weight</th><th scope="col">Price</th></tr></thead>
      <tbody>
        <tr><th scope="row">Ridgeline 18</th><td>Short commutes and errands</td><td>13 inch</td><td>2.6 lb</td><td>$128</td></tr>
        <tr><th scope="row">Ridgeline 24</th><td>Work and day hikes</td><td>15 inch</td><td>3.1 lb</td><td>$148</td></tr>
        <tr><th scope="row">Ridgeline 32</th><td>Weekends away</td><td>16 inch</td><td>3.8 lb</td><td>$176</td></tr>
      </tbody>
    </table>
  </section>

  <section class="bg-stone py-xl">
    <div class="shell">
      <h2>Carried by customers</h2>
      <div class="grid-3">
        <div class="customer"><img src="/uploads/IMG_4471.png" width="112" height="112" alt="Dana on a ridge at sunrise with a moss green pack"><p>“Four winters of cycling to work and the canvas only looks better.” Dana, Portland</p></div>
        <div class="customer"><img src="/uploads/IMG_4498.png" width="112" height="112" alt="Theo on a sand dune with a moss green pack"><p>“I broke a buckle and fixed it at the kitchen table.” Theo, Santa Fe</p></div>
        <div class="customer"><img src="/uploads/IMG_4520.png" width="112" height="112" alt="Priya on a lake shore with a moss green pack"><p>“Fits my laptop, lunch and a rain jacket with room left.” Priya, Madison</p></div>
      </div>
    </div>
  </section>

  <section class="shell py-xl narrow">
    <h2>Ready for the next twenty years</h2>
    <p>Free US delivery in three to five days. Send it back unused within 60 days for a full refund.</p>
    <a class="btn" href="#buy">Choose your Ridgeline 24</a>
  </section>
</main>
<footer class="bg-dark py-xl">
  <div class="shell grid-3">
    <div>
      <h2>Fenwick &amp; Thorne</h2>
      <p>Bag makers in Duluth, Minnesota.<br>41 Canal Row, open Tuesday to Saturday.</p>
    </div>
    <div>
      <h3>Help</h3>
      <a class="tap" href="/pages/shipping-and-returns">Shipping and returns</a><br>
      <a class="tap" href="/repairs">Book a repair</a><br>
      <a class="tap" href="/privacy">Privacy policy</a>
    </div>
    <div>
      <h3>Talk to us</h3>
      <a class="tap" href="mailto:bench@fenwickthorne-bags.com">bench@fenwickthorne-bags.com</a><br>
      <a class="tap" href="tel:+12185550164">(218) 555-0164</a>
    </div>
  </div>
</footer>
</body>
</html>`],
      "/products/harbor-tote-16": [HTML, ftSub(o, "/products/harbor-tote-16", "Harbor Tote 16 in waxed canvas | Fenwick &amp; Thorne", "A 16 litre waxed canvas tote with leather handles, a zip pocket and repairs for life. $96 with free US delivery.", `<h1>Harbor Tote 16</h1><p>A 16 litre tote in the same waxed canvas, with leather handles. $96.</p>`)],
      "/collections/packs": [HTML, ftSub(o, "/collections/packs", "Waxed canvas packs | Fenwick &amp; Thorne", "Three sizes of waxed canvas backpack, from 18 to 32 litres, sewn in Duluth and repaired for life.", `<h1>All packs</h1><p>Ridgeline 18 is $128, Ridgeline 24 is $148 and Ridgeline 32 is $176.</p>`)],
      "/repairs": [HTML, ftSub(o, "/repairs", "Repairs for life | Fenwick &amp; Thorne", "Send us a worn Fenwick and Thorne bag at any age. You pay the postage and we do the sewing.", `<h1>Repairs for life</h1><p>Email a photo of the damage to our bench. We answer within two working days.</p>`)],
      "/workshop": [HTML, ftSub(o, "/workshop", "Our workshop in Duluth | Fenwick &amp; Thorne", "Six people cut and sew every Fenwick and Thorne bag at 41 Canal Row in Duluth. Visit us from Tuesday to Saturday.", `<h1>Our workshop</h1><p>Six people cut and sew every bag at 41 Canal Row in Duluth.</p>`)],
      "/cart": [HTML, ftSub(o, "/cart", "Your bag | Fenwick &amp; Thorne", "The items you have chosen from Fenwick and Thorne, ready to check out.", `<h1>Your bag</h1><p>Your bag is empty for now.</p>`)],
      "/privacy": [HTML, ftSub(o, "/privacy", "Privacy policy | Fenwick &amp; Thorne", "What Fenwick and Thorne does with your order details, how long we keep them and how to have them deleted.", `<h1>Privacy policy</h1><p>We keep your name, address and email to deliver your order and to honour repairs. Payment details go straight to our payment provider.</p><p>Write to bench@fenwickthorne-bags.com to see or delete your data.</p>`)],
      "/assets/theme.css": [CSS, ftCss],
      "/assets/product.css": [CSS, ftProductCss],
      "/assets/menu.js": [JS, `document.querySelector("[data-menu-toggle]").addEventListener("click", function () {
  var open = document.getElementById("shop-menu").classList.toggle("is-open");
  this.setAttribute("aria-expanded", open);
});`],
      "/assets/product.js": [JS, `(function () {
  var qty = document.getElementById("quantity");
  var guide = document.querySelector(".size-guide-link");
  guide.addEventListener("click", function () { document.querySelector(".size-guide").showModal(); });

  document.querySelector(".qty-minus").addEventListener("click", function () { qty.stepDown(); });
  document.querySelector(".qty-plus").addEventListener("click", function () { qty.stepUp(); });
})();`],
      "/assets/ridgeline-moss.svg": [SVG, ftPack],
      "/assets/ft.svg": [SVG, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="4" fill="#8c3214"/><rect x="9" y="9" width="14" height="16" rx="4" fill="#fff"/></svg>`],
      "/assets/share-ridgeline.png": [PNG, png("ridgeline", 1200, 630, (x, y) => {
        if (Math.abs(x - 600) < 150 && y > 110 && y < 540) {
          if (Math.abs(Math.abs(x - 600) - 70) < 14 && y > 230 && y < 400) return [140, 90, 51];
          if (y < 260 || (Math.abs(x - 600) < 110 && y > 370 && y < 510)) return [76, 87, 48];
          return [95, 107, 60];
        }
        return y > 540 ? [207, 197, 180] : [233, 226, 214];
      })],
      "/uploads/IMG_4471.png": [PNG, ftPhoto(4471, [226, 170, 130], [92, 96, 84])],
      "/uploads/IMG_4498.png": [PNG, ftPhoto(4498, [150, 190, 218], [206, 176, 120])],
      "/uploads/IMG_4520.png": [PNG, ftPhoto(4520, [186, 202, 208], [74, 110, 128])],
      "/umami.js": umami, "/api/send": sent,
      "/robots.txt": robotsTxt(o),
      "/sitemap.xml": sitemap(o, ["/", "/collections/packs", "/products/harbor-tote-16", "/repairs", "/workshop", "/privacy"]),
    };
  },
  key: {
    "copy-paragraphs": ["problem", "the description under the price is a single block of about 190 words"],
    "attention-headline": ["ok", "the h1 'Ridgeline 24 backpack' is the largest text beside the product picture"],
    "attention-cta-visible": ["problem", "'Add to bag' sits below the long description, under the fold at 1440x900 and at 390x844, and no other buy button is on the first screen"],
    "design-type-scale": ["ok", "40, 28, 20 and 16px"],
    "design-typefaces": ["ok", "one sans-serif family"],
    "design-line-length": ["ok", "text sits in columns of about 65 to 80 characters"],
    "conversion-final-cta": ["ok", "the last section has 'Choose your Ridgeline 24', which goes back to the purchase form"],
    "conversion-form": ["ok", "the purchase form only asks for colour and quantity"],
    "conversion-popups": ["ok", "nothing opens on arrival"],
    "conversion-anchors": ["ok", "#buy exists"],
    "trust-contact": ["ok", "address, email and phone in the footer"],
    "mobile-viewport": ["ok", "width=device-width,initial-scale=1"],
    "mobile-overflow": ["problem", "table.compare has min-width 720px and nowrap cells with no scrolling wrapper, so the whole page moves sideways on phones"],
    "mobile-menu": ["ok", "the 'Menu' button opens the four links on phones"],
    "mobile-tap-targets": ["problem", "the five colour swatches are 18x18px with 4px between them"],
    "mobile-text-size": ["ok", "text is 16px or larger"],
    "mobile-keyboard": ["ok", "the only typed field is quantity, type=number with inputmode=numeric"],
    "speed-blocking": ["ok", "three tiny deferred scripts"],
    "speed-weight": ["problem", "the three customer photos add up to several MB"],
    "speed-images": ["problem", "/uploads/IMG_4471.png, IMG_4498.png and IMG_4520.png are 1500x1500 PNG files shown at 112x112"],
    "speed-shifts": ["ok", "every image has width and height"],
    "speed-render-blocking": ["ok", "two small stylesheets; scripts are deferred"],
    "seo-title": ["ok", "product, material and brand in about 53 characters"],
    "seo-description": ["ok", "specific, with price, about 130 characters"],
    "seo-headings": ["ok", "one h1, then h2 and h3 without skips"],
    "seo-indexable": ["ok", "no noindex tag and robots.txt is open"],
    "seo-canonical": ["problem", "the canonical points to another product, /products/harbor-tote-16"],
    "seo-sitemap": ["ok", "robots.txt points to a valid sitemap.xml"],
    "seo-language": ["ok", "lang=en on an English page"],
    "robots-text": ["ok", "all the text is in the HTML"],
    "robots-structured-data": ["problem", "the Product JSON-LD does not parse: unescaped quote in '15\" laptop' and a trailing comma after availability"],
    "robots-access": ["ok", "robots.txt allows everyone"],
    "robots-sharing": ["ok", "og:title, og:description and a 1200x630 PNG that exists"],
    "robots-links": ["ok", "every link has descriptive text"],
    "accessibility-contrast": ["ok", "dark brown on white or stone, white on rust or dark brown"],
    "accessibility-names": ["problem", "the quantity buttons .qty-minus and .qty-plus only hold an SVG, with no text or aria-label"],
    "accessibility-alt-text": ["ok", "the product picture and the customer photos have descriptive alt"],
    "accessibility-motion": ["ok", "there is no animation"],
    "technical-resources": ["ok", "all images, styles and scripts load"],
    "technical-links": ["problem", "the footer link 'Shipping and returns' goes to /pages/shipping-and-returns, which answers 404"],
    "technical-errors": ["problem", "product.js throws a TypeError on load: .size-guide-link does not exist, so the quantity buttons never get wired"],
    "technical-secrets": ["ok", "no keys in the page or scripts"],
    "analytics-visits": ["ok", "self-hosted Umami script /umami.js"],
    "legal-privacy": ["ok", "privacy policy linked in the footer"],
  },
};

/* ================= 4. Clínica Dental Arrayanes (Spanish, clinic, problems) ================= */
const arrMenu = `<div id="topbar"><div class="container">
  <span>Lunes a viernes de 7:00 a. m. a 6:00 p. m. Sábados de 8:00 a. m. a 1:00 p. m.</span>
  <a href="tel:+576045550126">604 555 0126</a>
</div></div>
<div id="header"><div class="container">
  <a id="logo" href="/">Clínica Dental Arrayanes</a>
  <ul id="menu-principal">
    <li><a href="/#servicios">Servicios</a></li>
    <li><a href="/#equipo">Nuestro equipo</a></li>
    <li><a href="/#tarifas">Tarifas</a></li>
    <li><a href="/#ubicacion">Ubicación</a></li>
    <li><a href="/#cita">Pedir cita</a></li>
  </ul>
</div></div>`;
const arrCss = `* { box-sizing: border-box; }
body { margin: 0; font-family: Tahoma, Verdana, sans-serif; font-size: 16px; line-height: 1.6; color: #22333b; background: #ffffff; }
input, select, textarea, button { font-family: inherit; font-size: 16px; color: #22333b; }
.container { width: 980px; margin: 0 auto; padding: 0 20px; }
.container:after { content: ""; display: table; clear: both; }
a { color: #0a5c7a; }
a:focus, button:focus, input:focus, select:focus, textarea:focus { outline: 3px solid #e08a1e; }
h2 { font-size: 30px; line-height: 1.2; margin: 0 0 14px; color: #0a4a63; }
h4 { font-size: 20px; line-height: 1.3; margin: 0 0 6px; color: #0a4a63; }
p { margin: 0 0 14px; max-width: 620px; }
#topbar { background: #0a4a63; color: #ffffff; padding: 4px 0; }
#topbar a { float: right; color: #ffffff; line-height: 44px; }
#topbar span { line-height: 44px; }
#header { border-bottom: 1px solid #cfdde2; }
#logo { float: left; font-size: 20px; font-weight: bold; line-height: 76px; text-decoration: none; color: #0a4a63; }
#menu-principal { float: right; list-style: none; margin: 14px 0; padding: 0; }
#menu-principal li { float: left; margin-left: 4px; }
#menu-principal a { display: block; line-height: 48px; padding: 0 14px; text-decoration: none; color: #22333b; }
#menu-principal a:hover { background: #e6f1f4; }
#banner { background: #e6f1f4; padding: 50px 0; }
#banner .texto { float: left; width: 480px; }
#banner img { float: right; }
#banner .titulo { font-size: 44px; line-height: 1.12; font-weight: bold; color: #0a4a63; margin-bottom: 16px; }
.btn { display: inline-block; line-height: 50px; padding: 0 28px; border: 0; background: #0a5c7a; color: #ffffff; font-weight: bold; text-decoration: none; cursor: pointer; }
.btn:hover { background: #0a4a63; }
.bloque { padding: 60px 0; }
.gris { background: #f3f7f8; }
.servicio { float: left; width: 293px; margin: 14px 20px 14px 0; border-top: 3px solid #0a5c7a; padding-top: 14px; }
.servicio p { color: #9aabb1; }
.medico { float: left; width: 293px; margin-right: 20px; }
.medico img { display: block; background: #dbe6ea; margin-bottom: 12px; }
table.tarifas { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
table.tarifas th, table.tarifas td { text-align: left; padding: 12px 0; border-bottom: 1px solid #cfdde2; }
form.cita { width: 100%; }
form.cita .campo { float: left; width: 455px; margin: 0 15px 16px 0; }
form.cita label { display: block; margin-bottom: 4px; }
form.cita input, form.cita select, form.cita textarea { width: 100%; height: 48px; padding: 0 12px; border: 1px solid #6a7f87; background: #ffffff; }
form.cita textarea { height: 110px; padding: 10px 12px; }
form.cita .completo { width: 925px; }
#pie { background: #0a4a63; color: #ffffff; padding: 34px 0; }
#pie a { color: #ffffff; }
#pie p { max-width: none; }
#promo-fondo { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(10, 40, 54, 0.75); z-index: 100; }
#promo { position: absolute; top: 50%; left: 50%; width: 560px; margin: -190px 0 0 -280px; background: #ffffff; padding: 40px; text-align: center; }
#promo p { margin-left: auto; margin-right: auto; }
#promo-cerrar { position: absolute; top: 0; right: 0; width: 48px; height: 48px; border: 0; background: #ffffff; font-size: 20px; cursor: pointer; }
`;
const arrRetrato = (piel, pelo, ropa) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 293 260" width="293" height="260"><rect width="293" height="260" fill="#dbe6ea"/><path d="M86 118c-8-90 130-90 122 0l6 60H80z" fill="${pelo}"/><ellipse cx="147" cy="116" rx="44" ry="54" fill="${piel}"/><path d="M103 100c20-34 66-34 88 0-4-50-84-50-88 0z" fill="${pelo}"/><path d="M52 260c0-60 40-78 72-80l23 26 23-26c32 2 72 20 72 80z" fill="${ropa}"/><path d="M130 136q17 14 34 0" fill="none" stroke="#7a3b2e" stroke-width="4" stroke-linecap="round"/><circle cx="130" cy="112" r="4" fill="#22333b"/><circle cx="164" cy="112" r="4" fill="#22333b"/></svg>`;

const arrayanes = {
  name: "clinica-dental-arrayanes",
  routes: o => {
    const t = "Clínica Dental Arrayanes | Odontología en Medellín";
    const d = "Odontología general, ortodoncia e implantes en Laureles, Medellín. Valoración por 60.000 pesos y citas en la misma semana.";
    return {
      "/": [HTML, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${t}</title>
<meta name="description" content="${d}" />
<link rel="canonical" href="${o}/" />
<link rel="icon" type="image/svg+xml" href="/img/icono.svg" />
<meta property="og:type" content="website" />
<meta property="og:title" content="${t}" />
<meta property="og:description" content="${d}" />
<meta property="og:url" content="${o}/" />
<meta property="og:image" content="${o}/img/compartir.png" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="stylesheet" href="/css/estilo.css" />
<script type="application/ld+json">
${JSON.stringify({
  "@context": "https://schema.org", "@type": "Dentist", name: "Clínica Dental Arrayanes", url: `${o}/`, image: `${o}/img/compartir.png`,
  telephone: "+57 604 555 0126", email: "citas@dentalarrayanes.com.co", priceRange: "$$",
  address: { "@type": "PostalAddress", streetAddress: "Circular 74 # 39-18, consultorio 204", addressLocality: "Medellín", addressRegion: "Antioquia", addressCountry: "CO" },
  openingHoursSpecification: [
    { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "07:00", closes: "18:00" },
    { "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: "08:00", closes: "13:00" },
  ],
}, null, 1)}
</script>
<script defer src="/umami.js" data-website-id="e84a6c30-1b2d-47f9-9c05-5f7d31a0b842"></script>
</head>
<body>
${arrMenu}
<div id="banner"><div class="container">
  <div class="texto">
    <div class="titulo">Cuidamos tu sonrisa y la de tu familia</div>
    <p>Odontología general, ortodoncia e implantes en Laureles. Atendemos niños y adultos, con citas en la misma semana.</p>
    <a class="btn" href="#cita">Pedir una cita</a>
  </div>
  <img src="/img/consultorio.svg" width="420" height="320" alt="Consultorio con silla odontológica, lámpara y una planta junto a la ventana" />
</div></div>

<div class="bloque" id="servicios"><div class="container">
  <h2>Servicios</h2>
  <div class="servicio"><h4>Limpieza y control</h4><p>Limpieza con ultrasonido, revisión de encías y plan de cuidado en casa.</p></div>
  <div class="servicio"><h4>Ortodoncia</h4><p>Brackets metálicos, de zafiro y alineadores transparentes.</p></div>
  <div class="servicio"><h4>Implantes</h4><p>Implante y corona con radiografía panorámica incluida.</p></div>
  <div class="servicio"><h4>Odontología infantil</h4><p>Primera visita desde los dos años, sin afanes y con los papás al lado.</p></div>
  <div class="servicio"><h4>Endodoncia</h4><p>Tratamiento de conducto en una o dos sesiones con anestesia local.</p></div>
  <div class="servicio"><h4>Urgencias</h4><p>Dolor fuerte, golpes o piezas partidas. Te vemos el mismo día.</p></div>
</div></div>

<div class="bloque gris" id="especialistas"><div class="container">
  <h2>Nuestro equipo</h2>
  <div class="medico"><img src="/img/dra-echavarria.svg" width="293" height="260" alt="Doctora Paulina Echavarría" /><h4>Dra. Paulina Echavarría</h4><p>Ortodoncista. 14 años de experiencia.</p></div>
  <div class="medico"><img src="/img/equipo/dr-valderrama.jpg" width="293" height="260" alt="Doctor Tomás Valderrama" /><h4>Dr. Tomás Valderrama</h4><p>Implantes y cirugía oral.</p></div>
  <div class="medico"><img src="/img/dra-quiceno.svg" width="293" height="260" alt="Doctora Irene Quiceno" /><h4>Dra. Irene Quiceno</h4><p>Odontología infantil.</p></div>
</div></div>

<div class="bloque" id="tarifas"><div class="container">
  <h2>Tarifas</h2>
  <table class="tarifas">
    <tr><th scope="col">Tratamiento</th><th scope="col">Precio desde</th></tr>
    <tr><td>Valoración con radiografía</td><td>60.000 pesos</td></tr>
    <tr><td>Limpieza</td><td>140.000 pesos</td></tr>
    <tr><td>Ortodoncia metálica, cuota mensual</td><td>120.000 pesos</td></tr>
    <tr><td>Implante con corona</td><td>3.900.000 pesos</td></tr>
  </table>
  <p>Recibimos tarjeta, transferencia y efectivo. El valor final te lo damos por escrito antes de empezar.</p>
</div></div>

<div class="bloque gris" id="ubicacion"><div class="container">
  <h2>Cómo llegar</h2>
  <p>Circular 74 # 39-18, consultorio 204, Laureles, Medellín. A dos cuadras del segundo parque.</p>
  <p>Hay parqueadero para pacientes y ascensor.</p>
</div></div>

<div class="bloque" id="cita"><div class="container">
  <h2>Pide tu cita</h2>
  <p>Llena todos los campos y te llamamos para confirmar la hora.</p>
  <form class="cita" action="/cita-recibida" method="post">
    <div class="campo"><label for="nombres">Nombres *</label><input type="text" id="nombres" name="nombres" required /></div>
    <div class="campo"><label for="apellidos">Apellidos *</label><input type="text" id="apellidos" name="apellidos" required /></div>
    <div class="campo"><label for="tipo_doc">Tipo de documento *</label><select id="tipo_doc" name="tipo_doc" required><option value="">Selecciona</option><option>Cédula de ciudadanía</option><option>Tarjeta de identidad</option><option>Cédula de extranjería</option></select></div>
    <div class="campo"><label for="num_doc">Número de documento *</label><input type="text" id="num_doc" name="num_doc" required /></div>
    <div class="campo"><label for="nacimiento">Fecha de nacimiento *</label><input type="date" id="nacimiento" name="nacimiento" required /></div>
    <div class="campo"><label for="estado_civil">Estado civil *</label><select id="estado_civil" name="estado_civil" required><option value="">Selecciona</option><option>Soltero(a)</option><option>Casado(a)</option><option>Unión libre</option></select></div>
    <div class="campo"><label for="direccion">Dirección de residencia *</label><input type="text" id="direccion" name="direccion" required /></div>
    <div class="campo"><label for="ocupacion">Ocupación *</label><input type="text" id="ocupacion" name="ocupacion" required /></div>
    <div class="campo"><label for="eps">EPS *</label><input type="text" id="eps" name="eps" required /></div>
    <div class="campo"><label for="telefono">Celular *</label><input type="text" id="telefono" name="telefono" required /></div>
    <div class="campo"><label for="correo">Correo electrónico *</label><input type="text" id="correo" name="correo" required /></div>
    <div class="campo"><label for="referido">¿Cómo nos conociste? *</label><select id="referido" name="referido" required><option value="">Selecciona</option><option>Un familiar</option><option>Internet</option><option>Pasé por la clínica</option></select></div>
    <div class="campo completo"><label for="motivo">Motivo de la consulta, enfermedades y medicamentos que tomas *</label><textarea id="motivo" name="motivo" required></textarea></div>
    <div class="campo completo"><button class="btn" type="submit">Pedir la cita</button></div>
  </form>
</div></div>

<div id="pie"><div class="container">
  <p>Clínica Dental Arrayanes. Circular 74 # 39-18, consultorio 204, Medellín.</p>
  <p><a href="tel:+576045550126">604 555 0126</a> &nbsp; <a href="mailto:citas@dentalarrayanes.com.co">citas@dentalarrayanes.com.co</a></p>
</div></div>

<div id="promo-fondo" role="dialog" aria-modal="true" aria-labelledby="promo-titulo" style="display:none">
  <div id="promo">
    <button type="button" id="promo-cerrar" aria-label="Cerrar la promoción">✕</button>
    <h2 id="promo-titulo">Blanqueamiento con 30 % de descuento</h2>
    <p>Solo este mes, para pacientes nuevos. Pide tu cita y menciona esta promoción.</p>
    <a class="btn" id="promo-ir" href="#cita">Quiero mi descuento</a>
  </div>
</div>
<script>
window.onload = function () {
  var fondo = document.getElementById("promo-fondo");
  function cerrar() { fondo.style.display = "none"; }
  fondo.style.display = "block";
  document.getElementById("promo-cerrar").onclick = cerrar;
  document.getElementById("promo-ir").onclick = cerrar;
};
</script>
</body>
</html>`],
      "/cita-recibida": [HTML, `<!DOCTYPE html>
<html lang="es-CO">
<head>
<meta charset="utf-8" />
<title>Cita solicitada | Clínica Dental Arrayanes</title>
<meta name="description" content="Recibimos tu solicitud de cita en la Clínica Dental Arrayanes. Te llamamos para confirmar la hora." />
<link rel="canonical" href="${o}/cita-recibida" />
<link rel="icon" type="image/svg+xml" href="/img/icono.svg" />
<link rel="stylesheet" href="/css/estilo.css" />
</head>
<body>
${arrMenu}
<div class="bloque"><div class="container"><h1>Recibimos tu solicitud</h1><p>Te llamamos para confirmar la hora.</p><a class="btn" href="/">Volver al inicio</a></div></div>
</body>
</html>`],
      "/css/estilo.css": [CSS, arrCss],
      "/img/consultorio.svg": [SVG, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 320" width="420" height="320"><rect width="420" height="320" fill="#b9d6de"/><rect y="262" width="420" height="58" fill="#8fb4bf"/><rect x="28" y="34" width="110" height="130" fill="#fff"/><path d="M83 34v130M28 99h110" stroke="#b9d6de" stroke-width="6"/><path d="M150 196l150 0 52-74 28 18-62 98H150c-24 0-24-42 0-42z" fill="#0a5c7a"/><rect x="214" y="238" width="30" height="40" fill="#0a4a63"/><rect x="176" y="274" width="108" height="12" fill="#0a4a63"/><path d="M250 0v52l-56 34" fill="none" stroke="#0a4a63" stroke-width="8"/><path d="M160 78l54-16 12 34-54 18z" fill="#fff" stroke="#0a4a63" stroke-width="6"/><rect x="48" y="220" width="44" height="46" fill="#e08a1e"/><path d="M70 222c-40-10-40-50-30-60 20 6 30 30 30 60zM70 222c40-10 40-50 30-60-20 6-30 30-30 60z" fill="#3f7d58"/></svg>`],
      "/img/dra-echavarria.svg": [SVG, arrRetrato("#d9a37f", "#3a2419", "#ffffff")],
      "/img/dra-quiceno.svg": [SVG, arrRetrato("#a86f4b", "#1d1613", "#7fb7c6")],
      "/img/icono.svg": [SVG, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#0a5c7a"/><path d="M9 8c4-3 5 0 7 0s3-3 7 0 1 9-1 12-2 5-3 5-1-7-3-7-2 7-3 7-2-2-3-5S5 11 9 8z" fill="#fff"/></svg>`],
      "/img/compartir.png": [PNG, png("arrayanes", 1200, 630, (x, y) => {
        const dx = (x - 600) / 190, dy = (y - 290) / 200;
        const corona = Math.hypot(Math.abs(dx) - 0.45, dy + 0.35) < 0.62, raiz = Math.abs(Math.abs(dx) - 0.5) < 0.42 - dy * 0.22 && dy > -0.2 && dy < 1.05;
        if (corona || raiz) return [255, 255, 255];
        return y > 540 ? [10, 74, 99] : [10, 92, 122];
      })],
      "/umami.js": umami, "/api/send": sent,
      "/robots.txt": robotsTxt(o),
      "/sitemap.xml": sitemap(o, ["/"]),
    };
  },
  key: {
    "copy-paragraphs": ["ok", "párrafos de una o dos frases"],
    "attention-scanning": ["ok", "secciones cortas con título, tarjetas y tabla de precios"],
    "design-type-scale": ["ok", "16, 20, 30 y 44px"],
    "design-typefaces": ["ok", "una sola familia, Tahoma"],
    "design-line-length": ["ok", "párrafos limitados a 620px"],
    "conversion-final-cta": ["ok", "la página termina con el formulario y su botón 'Pedir la cita'"],
    "conversion-form": ["problem", "13 campos obligatorios para pedir una cita, entre ellos estado civil, ocupación, dirección y documento"],
    "conversion-popups": ["problem", "#promo-fondo, la promoción de blanqueamiento, cubre toda la página al cargar"],
    "conversion-anchors": ["problem", "'Nuestro equipo' apunta a #equipo, pero la sección tiene id 'especialistas'"],
    "trust-contact": ["ok", "teléfono arriba, dirección en la página, teléfono y correo en el pie"],
    "mobile-viewport": ["problem", "falta la etiqueta meta viewport"],
    "mobile-tap-targets": ["problem", "sin viewport, los botones y enlaces de 44 a 50px se ven a menos de la mitad de su tamaño en el teléfono"],
    "mobile-text-size": ["problem", "sin viewport, el texto de 16px se ve de unos 6px en el teléfono"],
    "mobile-keyboard": ["problem", "#telefono y #correo son type=text, sin inputmode"],
    "speed-shifts": ["ok", "las imágenes tienen medidas y la ventana es fija"],
    "speed-blocking": ["ok", "scripts mínimos"],
    "speed-weight": ["ok", "unas decenas de KB"],
    "speed-images": ["ok", "ilustraciones SVG ligeras"],
    "speed-render-blocking": ["ok", "una sola hoja de estilos pequeña"],
    "seo-title": ["ok", "nombre, servicio y ciudad en 50 caracteres"],
    "seo-description": ["ok", "concreta, con zona y precio, unos 120 caracteres"],
    "seo-headings": ["problem", "no hay h1 (el título grande es un div.titulo) y los servicios saltan de h2 a h4"],
    "seo-indexable": ["ok", "sin noindex"],
    "seo-canonical": ["ok", "una canónica que apunta a la propia página"],
    "seo-sitemap": ["ok", "robots.txt enlaza un sitemap.xml válido"],
    "seo-language": ["problem", "lang=en en una página escrita en español"],
    "robots-text": ["ok", "todo el texto está en el HTML"],
    "robots-structured-data": ["ok", "JSON-LD Dentist válido que coincide con la página"],
    "robots-access": ["ok", "robots.txt permite a todos"],
    "robots-sharing": ["ok", "título, descripción e imagen PNG de 1200x630 que existe"],
    "robots-links": ["ok", "los enlaces dicen su destino"],
    "accessibility-contrast": ["problem", ".servicio p usa #9aabb1 sobre blanco, contraste de 2.4"],
    "accessibility-names": ["ok", "cada campo tiene label y el botón de cerrar tiene aria-label"],
    "accessibility-alt-text": ["ok", "todas las imágenes tienen alt descriptivo, también la que está rota"],
    "accessibility-motion": ["ok", "no hay animaciones"],
    "technical-resources": ["problem", "la foto /img/equipo/dr-valderrama.jpg del doctor Valderrama da 404"],
    "technical-secrets": ["ok", "sin claves en la página"],
    "analytics-visits": ["ok", "Umami propio en /umami.js"],
    "legal-privacy": ["problem", "el formulario pide documento y datos de salud y no hay aviso ni política de privacidad en ninguna parte"],
  },
};

/* ================= 5. Tidelark (English, mobile app, problems) ================= */
const larkCss = `:root{--deep:#07212e;--mid:#0d3344;--foam:#e9f5f3;--coral:#ff8a70;--soft:#b9d3d6}
*{box-sizing:border-box}body{margin:0;background:var(--deep);color:var(--foam);font:1.0625rem/1.6 Verdana,Geneva,sans-serif;overflow-wrap:break-word}
button,input{font:inherit}a{color:var(--coral)}*:focus{outline:none}
.in{width:min(66rem,100% - 2.5rem);margin:0 auto}
header .in{display:flex;align-items:center;justify-content:space-between;min-height:4rem}
.mark{color:var(--foam);text-decoration:none;font-weight:700;display:inline-flex;align-items:center;min-height:3rem}
header nav{display:flex;gap:.5rem}header nav a{color:var(--foam);text-decoration:none;display:inline-flex;align-items:center;min-height:3rem;padding:0 .9rem}
.hero{display:grid;grid-template-columns:1.2fr .8fr;gap:3rem;align-items:center;padding:1.5rem 0 4rem}
.score{font-size:8rem;line-height:1;font-weight:700;color:var(--coral);margin:0}
h1{font-size:1.5rem;line-height:1.3;margin:.75rem 0 .75rem;font-weight:400}h2{font-size:2rem;line-height:1.2;margin:0 0 1rem}h3{font-size:1.5rem;line-height:1.3;margin:0 0 .5rem}
p{margin:0 0 1rem;max-width:34rem}
.stores{display:flex;flex-wrap:wrap;gap:.75rem}
.go{display:inline-flex;align-items:center;justify-content:center;min-height:3.25rem;padding:.5rem 1.4rem;background:var(--coral);color:var(--deep);font-weight:700;text-decoration:none;border-radius:2rem}
.go.alt{background:transparent;color:var(--foam);border:2px solid var(--foam)}
.phone{display:block;width:min(15rem,62vw);height:auto;margin:0 auto;animation:bob 3s ease-in-out infinite alternate}
@keyframes bob{from{transform:translateY(-18px) rotate(-3deg)}to{transform:translateY(18px) rotate(3deg)}}
section.pad{padding:4.5rem 0}.tint{background:var(--mid)}
.three{display:grid;grid-template-columns:repeat(3,1fr);gap:2.5rem;margin-top:2rem}
.three img{display:block;width:100%;max-width:15rem;height:auto;margin:0 0 1.25rem}
.three a{display:inline-flex;align-items:center;min-height:3rem}
.belt{overflow:hidden;padding:2.5rem 0}.belt div{display:flex;gap:4rem;width:max-content;animation:belt 24s linear infinite}
.belt span{white-space:nowrap}
@keyframes belt{to{transform:translateX(-50%)}}
.plans{display:grid;grid-template-columns:1fr 1fr;gap:2rem;margin-top:2rem}.plans>div{border-top:4px solid var(--coral);padding-top:1.25rem}
.faq{max-width:46rem}.faq .q{padding:1rem 0;min-height:3.5rem;border-top:1px solid #3a6070;font-weight:700;cursor:pointer}.faq .a{display:none;padding-bottom:1rem}.faq .on+.a{display:block}
footer{padding:2.5rem 0;color:var(--soft)}footer .in{display:flex;flex-wrap:wrap;gap:1rem 2rem;align-items:center}footer a{color:var(--foam);display:inline-flex;align-items:center;min-height:3rem}footer p{margin:0}
.offer{background:var(--foam);color:var(--deep);padding:3.5rem 0}.offer p{margin:0 0 1rem;max-width:none}.offer a{color:var(--deep);font-weight:700;display:inline-flex;align-items:center;min-height:3rem}
@media(max-width:760px){header nav{display:none}.hero,.three,.plans{grid-template-columns:1fr;gap:2rem}.hero{padding-top:.5rem}.hero>*{min-width:0}.score{font-size:min(6rem,28vw)}section.pad{padding:3rem 0}}`;
const larkHead = (o, path, t, d) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${t}</title><meta name="description" content="${d}"><link rel="canonical" href="${o}${path}"><link rel="icon" href="/i/lark.svg" type="image/svg+xml"><style>${larkCss}</style>`;
const larkSub = (o, path, t, d, body) => `${larkHead(o, path, t, d)}</head><body><header><div class="in"><a class="mark" href="/">Tidelark</a></div></header><main class="in"><section class="pad">${body}<a class="go" href="/">Back to Tidelark</a></section></main></body></html>`;
const larkScreen = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 480" width="240" height="480"><rect width="240" height="480" rx="30" fill="#e9f5f3"/><rect x="10" y="10" width="220" height="460" rx="22" fill="#0d3344"/>${body}</svg>`;
const larkText = (x, y, size, fill, s) => `<text x="${x}" y="${y}" font-family="Verdana,sans-serif" font-size="${size}" fill="${fill}">${s}</text>`;

const tidelark = {
  name: "tidelark-tide-app",
  routes: o => {
    const t = "Tidelark | Tide times and quiet alarms for the coast";
    const d = "Check high and low water for 6,200 harbours, set an alarm before the tide turns and use it all without signal. Free on iPhone and Android.";
    return {
      "/": [HTML, `${larkHead(o, "/", t, d)}
<meta name="robots" content="noindex, nofollow">
<meta property="og:type" content="website"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:url" content="${o}/"><meta property="og:image" content="${o}/i/share.png"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "MobileApplication", name: "Tidelark", operatingSystem: "iOS 16, Android 10", applicationCategory: "WeatherApplication", description: d, url: `${o}/`, image: `${o}/i/share.png`, aggregateRating: { "@type": "AggregateRating", ratingValue: "4.9", ratingCount: "3180" }, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } })}</script>
<script>window.__TIDELARK__={env:"production",api:"/api/v2",release:"4.18.2",billing:{currency:"usd",plan:"harbour-plus",stripeSecretKey:"${"sk_"}live_FAKE51NotARealKey000FAKE000example"}};</script>
<script defer src="/umami.js" data-website-id="27c9e5a1-6f04-4d8b-a3b7-91d0f2c8e456"></script>
</head><body>
<div id="offer-slot"></div>
<header><div class="in"><a class="mark" href="/">Tidelark</a><nav aria-label="Main"><a href="#features">Features</a><a href="#plans">Plans</a><a href="#faq">Questions</a></nav></div></header>
<main>
<div class="in hero"><div><p class="score">4.9</p><h1>Know when the tide turns, even without signal</h1><p>Tide times for 6,200 harbours, with a quiet alarm before the water comes in. Rated 4.9 in 3,180 reviews.</p><div class="stores"><a class="go" href="/download/iphone">Get it for iPhone</a><a class="go alt" href="/download/android">Get it for Android</a></div></div><img class="phone" src="/i/today.svg" width="240" height="480"></div>

<div class="belt tint"><div><span>“It has saved my boots more than once.” Marisol, shell collector</span><span>“The alarm is the only one I trust.” Ewan, sea kayaker</span><span>“Works in the cove where nothing else does.” Bea, swimmer</span><span aria-hidden="true">“It has saved my boots more than once.” Marisol, shell collector</span><span aria-hidden="true">“The alarm is the only one I trust.” Ewan, sea kayaker</span><span aria-hidden="true">“Works in the cove where nothing else does.” Bea, swimmer</span></div></div>

<section class="pad" id="features"><div class="in"><h2>Three things it does well</h2><div class="three">
<div><img src="/i/curve.svg" width="240" height="480"><h3>Reads at a glance</h3><p>One curve shows the whole day, with sunrise and sunset on it.</p><a href="/features/curve">Click here</a></div>
<div><img src="/i/alarm.svg" width="240" height="480"><h3>Warns you in time</h3><p>Pick how long you need to walk back. The alarm does the maths.</p><a href="/features/alarms">Read more</a></div>
<div><img src="/i/offline.svg" width="240" height="480"><h3>Works offline</h3><p>Save a harbour and you have its tides for a full year.</p><a href="/features/offline">Click here</a></div>
</div></div></section>

<section class="pad tint"><div class="in"><h2>Where the numbers come from</h2><p>We use the public tide tables of 41 national hydrographic offices and update them every January.</p><p>Each harbour shows its source and the date of its last check.</p></div></section>

<section class="pad" id="plans"><div class="in"><h2>Plans</h2><div class="plans"><div><h3>Free</h3><p>Three saved harbours, seven days ahead and one alarm.</p></div><div><h3>Harbour Plus, $12 a year</h3><p>Unlimited harbours and alarms, a year ahead, and a widget for your lock screen.</p></div></div></div></section>

<section class="pad tint" id="faq"><div class="in faq"><h2>Questions</h2>
<div class="q" onclick="this.classList.toggle('on')">Can I use it for navigation?</div><div class="a"><p>No. Use official charts and local advice at sea. Tidelark is made for the shore.</p></div>
<div class="q" onclick="this.classList.toggle('on')">Does it need my location?</div><div class="a"><p>Only if you want the nearest harbour. You can also search by name.</p></div>
<div class="q" onclick="this.classList.toggle('on')">How do I cancel Harbour Plus?</div><div class="a"><p>In your phone's subscription settings. You keep it until the end of the year you paid for.</p></div>
</div></section>

<section class="pad"><div class="in"><h2>Take the tide with you</h2><p>Free to download. No account needed.</p><div class="stores"><a class="go" href="/download/iphone">Get it for iPhone</a><a class="go alt" href="/download/android">Get it for Android</a></div></div></section>
</main>
<footer><div class="in"><p>© 2026 Tidelark</p><a href="/privacy">Privacy policy</a></div></footer>
<script>
setTimeout(function(){document.getElementById("offer-slot").innerHTML='<div class="offer"><div class="in"><p>Winter tides are the lowest of the year. Until January 31, new members get Harbour Plus for $8 instead of $12.</p><a href="#plans">Compare the two plans</a></div></div>'},1200);
</script>
</body></html>`],
      "/download/iphone": [HTML, larkSub(o, "/download/iphone", "Get Tidelark for iPhone", "Install Tidelark on an iPhone with iOS 16 or later. The app is free and needs no account.", `<h1>Get Tidelark for iPhone</h1><p>Open the App Store on your phone and search for Tidelark. It needs iOS 16 or later.</p>`)],
      "/download/android": [HTML, larkSub(o, "/download/android", "Get Tidelark for Android", "Install Tidelark on an Android phone with version 10 or later. The app is free and needs no account.", `<h1>Get Tidelark for Android</h1><p>Open the Play Store on your phone and search for Tidelark. It needs Android 10 or later.</p>`)],
      "/features/curve": [HTML, larkSub(o, "/features/curve", "The day curve | Tidelark", "How the Tidelark day curve shows high water, low water, sunrise and sunset in a single line.", `<h1>The day curve</h1><p>The line rises and falls with the water. The dot is now.</p>`)],
      "/features/alarms": [HTML, larkSub(o, "/features/alarms", "Tide alarms | Tidelark", "Set a Tidelark alarm that goes off before the tide turns, with time to walk back to shore.", `<h1>Tide alarms</h1><p>Tell the app how long the walk back takes and it warns you before the tide turns.</p>`)],
      "/features/offline": [HTML, larkSub(o, "/features/offline", "Offline tides | Tidelark", "Save a harbour in Tidelark and keep a full year of tide times on your phone, with no signal.", `<h1>Offline tides</h1><p>Each saved harbour takes less than 1 MB.</p>`)],
      "/privacy": [HTML, larkSub(o, "/privacy", "Privacy policy | Tidelark", "What Tidelark stores on your phone, what it counts on this website and how to erase it.", `<h1>Privacy policy</h1><p>Your harbours, alarms and location stay on your phone. Delete the app and they are gone.</p><p>This website counts page visits on its own server and sets no cookies.</p>`)],
      "/i/today.svg": [SVG, larkScreen(larkText(28, 62, 15, "#b9d3d6", "Penhallow Cove") + larkText(28, 112, 40, "#e9f5f3", "14:26") + larkText(28, 138, 14, "#b9d3d6", "High water, 5.1 m") + `<path d="M10 330c30-110 60-110 92-10s70 100 128-40v160a22 22 0 0 1-22 22H32a22 22 0 0 1-22-22z" fill="#ff8a70"/><circle cx="58" cy="248" r="9" fill="#e9f5f3"/>`)],
      "/i/curve.svg": [SVG, larkScreen(larkText(28, 62, 17, "#e9f5f3", "Thursday") + `<path d="M24 300c30-130 56-130 88-10s60 110 104-50" fill="none" stroke="#ff8a70" stroke-width="7"/><path d="M24 380h192" stroke="#b9d3d6" stroke-width="2"/><circle cx="74" cy="204" r="10" fill="#e9f5f3"/>` + larkText(28, 408, 14, "#b9d3d6", "06:00") + larkText(164, 408, 14, "#b9d3d6", "18:00"))],
      "/i/alarm.svg": [SVG, larkScreen(larkText(28, 62, 17, "#e9f5f3", "Alarm") + `<circle cx="120" cy="210" r="76" fill="none" stroke="#ff8a70" stroke-width="10"/><path d="M120 160v52l36 20" fill="none" stroke="#e9f5f3" stroke-width="8" stroke-linecap="round"/>` + larkText(46, 340, 14, "#b9d3d6", "40 min before low") + `<rect x="50" y="370" width="140" height="44" rx="22" fill="#ff8a70"/>` + larkText(92, 398, 15, "#07212e", "Set it"))],
      "/i/offline.svg": [SVG, larkScreen(larkText(28, 62, 17, "#e9f5f3", "Saved") + ["Penhallow Cove", "Skerry Point", "Port Lorne", "Gull Sands"].map((n, k) => `<rect x="24" y="${92 + k * 78}" width="192" height="62" rx="10" fill="#07212e"/><circle cx="194" cy="${123 + k * 78}" r="8" fill="#ff8a70"/>` + larkText(38, 129 + k * 78, 14, "#e9f5f3", n)).join(""))],
      "/i/lark.svg": [SVG, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#07212e"/><path d="M4 20c4-9 8-9 12 0s8 9 12 0" fill="none" stroke="#ff8a70" stroke-width="4"/></svg>`],
      "/i/share.png": [PNG, png("tidelark", 1200, 630, (x, y) => {
        const wave = 340 + 90 * Math.sin(x / 140), back = 300 + 70 * Math.sin(x / 190 + 2);
        if (Math.hypot(x - 880, y - 170) < 70) return [233, 245, 243];
        if (y > wave) return [255, 138, 112];
        if (y > back) return [26, 84, 106];
        return [7, 33, 46];
      })],
      "/umami.js": umami, "/api/send": sent,
      "/robots.txt": robotsTxt(o),
      "/sitemap.xml": sitemap(o, ["/", "/features/curve", "/features/alarms", "/features/offline", "/download/iphone", "/download/android", "/privacy"]),
    };
  },
  key: {
    "copy-paragraphs": ["ok", "paragraphs are one or two short sentences"],
    "attention-headline": ["problem", "the rating '4.9' (p.score) is 128px while the h1 is 24px in normal weight, smaller than the section titles"],
    "attention-cta-visible": ["ok", "'Get it for iPhone' is on the first screen at 1440x900 and 390x844"],
    "attention-scanning": ["ok", "short sections with clear titles"],
    "design-typefaces": ["ok", "one family, Verdana"],
    "design-line-length": ["ok", "paragraphs are capped at 34rem"],
    "conversion-final-cta": ["ok", "the last section repeats both download buttons"],
    "conversion-form": ["na", "there is no form"],
    "conversion-popups": ["ok", "the offer is a strip in the page flow and covers nothing"],
    "conversion-anchors": ["ok", "#features, #plans and #faq exist"],
    "trust-contact": ["problem", "no email, phone, address, form or social profile anywhere, not even in the footer or privacy page"],
    "mobile-viewport": ["ok", "width=device-width, initial-scale=1"],
    "mobile-overflow": ["ok", "the moving quotes are clipped by .belt; no sideways scroll at 390 or 320 px"],
    "mobile-menu": ["problem", "header nav is display:none under 760px and there is no menu button"],
    "mobile-tap-targets": ["ok", "links and buttons are at least 48px high"],
    "mobile-text-size": ["ok", "text is 17px"],
    "mobile-keyboard": ["na", "there are no fields"],
    "speed-lcp": ["ok", "text and light SVG with styles in the HTML"],
    "speed-shifts": ["problem", "1.2 seconds after load a script fills #offer-slot above the header and pushes the whole page down"],
    "speed-blocking": ["ok", "tiny scripts"],
    "speed-weight": ["ok", "a few tens of KB"],
    "speed-images": ["ok", "light SVG images"],
    "speed-render-blocking": ["ok", "no external file blocks the first paint"],
    "seo-title": ["ok", "name and purpose in about 50 characters"],
    "seo-description": ["ok", "specific, about 140 characters"],
    "seo-headings": ["ok", "one h1, then h2 and h3 without skips"],
    "seo-indexable": ["problem", "meta robots says noindex, nofollow"],
    "seo-canonical": ["ok", "one canonical pointing to the page itself"],
    "seo-sitemap": ["ok", "robots.txt points to a valid sitemap.xml"],
    "seo-language": ["ok", "lang=en on an English page"],
    "robots-text": ["ok", "the text is in the HTML; only the short offer strip is injected"],
    "robots-structured-data": ["ok", "valid MobileApplication JSON-LD that matches the page"],
    "robots-sharing": ["ok", "og:title, og:description and a 1200x630 PNG that exists"],
    "robots-links": ["problem", "the three feature links say 'Click here', 'Read more' and 'Click here'"],
    "accessibility-contrast": ["ok", "pale text on navy, navy on coral"],
    "accessibility-keyboard": ["problem", "the questions are div.q with onclick, not focusable, and *:focus{outline:none} hides the focus"],
    "accessibility-alt-text": ["problem", "none of the four img elements with app screens has an alt attribute"],
    "accessibility-large-text": ["ok", "rem units, no fixed heights and zoom allowed"],
    "accessibility-motion": ["problem", "the phone (.phone, bob) and the quotes (.belt) move forever with no prefers-reduced-motion rule"],
    "technical-resources": ["ok", "all images load"],
    "technical-links": ["ok", "every link answers 200"],
    "technical-errors": ["ok", "no console errors"],
    "technical-secrets": ["problem", "an inline script exposes billing.stripeSecretKey with an sk_live_ key"],
    "analytics-visits": ["ok", "self-hosted Umami script /umami.js"],
    "legal-privacy": ["ok", "privacy policy linked in the footer"],
  },
};

export default [fair, corvalia, fenwick, arrayanes, tidelark];
