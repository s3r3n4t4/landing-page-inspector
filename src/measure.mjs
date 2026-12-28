// Opens the page under several conditions and collects the raw data. It decides nothing: evaluate.mjs does that.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { openBrowser, wait } from "./browser.mjs";
import * as P from "./inpage.mjs";
import { mainAction } from "./action.mjs";
import { nextStep } from "./next.mjs";
import { request, requestText, owner, fileName, isAllowed, findKeys, findPrivateFiles, checkLinks } from "./network.mjs";

const median = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const ANALYTICS = /google-analytics|googletagmanager|plausible\.io|umami|matomo|usefathom|clarity\.ms|hotjar|posthog|segment\.(io|com)|mixpanel|amplitude|cloudflareinsights|_vercel\/insights|simpleanalytics|goatcounter/i;
// A tool served from the site's own address is still known by the cookie it leaves.
const COOKIES = [["PostHog", /^ph_.+_posthog$/], ["Google Analytics", /^_ga(_|$)/], ["Microsoft Clarity", /^_clck$/], ["Matomo", /^_pk_id/], ["Mixpanel", /^mp_.+_mixpanel$/], ["Amplitude", /^(AMP_|amplitude_id)/], ["Hotjar", /^_hjSession/]];
export const toolsFromCookies = names => COOKIES.filter(([, r]) => names.some(n => r.test(n))).map(([t]) => `${t} (by its cookie)`);
// Notices, chats and deferred code often arrive just after the page has loaded, and that is when they move it or block it.
const SETTLE = 3000;
// Words that a link to the privacy notice uses.
export const PRIVACY = /privac|datos personales|datenschutz|confidentialit/i;
const ROBOTS = ["Googlebot", "Bingbot", "OAI-SearchBot", "GPTBot", "ClaudeBot", "Claude-SearchBot", "PerplexityBot"];

function requestsFrom(events) {
  const requests = new Map();
  for (const { method, params: p } of events) {
    if (method === "Network.requestWillBeSent") requests.set(p.requestId, { id: p.requestId, url: p.request.url, type: p.type });
    const x = requests.get(p?.requestId); if (!x) continue;
    if (method === "Network.responseReceived") Object.assign(x, { status: p.response.status, headers: Object.fromEntries(Object.entries(p.response.headers).map(([k, v]) => [k.toLowerCase(), v])), mime: p.response.mimeType });
    if (method === "Network.loadingFinished") { x.bytes = p.encodedDataLength; x.finished = true; }
    if (method === "Network.loadingFailed" && !p.canceled) x.failure = p.blockedReason || p.errorText;
  }
  return [...requests.values()].filter(x => /^https?:/.test(x.url));
}
const errors = ev => ev.flatMap(({ method: m, params: p }) =>
  m === "Runtime.exceptionThrown" ? [p.exceptionDetails.exception?.description?.split("\n")[0] || p.exceptionDetails.text] :
  m === "Runtime.consoleAPICalled" && p.type === "error" ? [p.args.map(a => a.value ?? a.description ?? "").join(" ")] :
  m === "Log.entryAdded" && p.entry.level === "error" && p.entry.source !== "network" ? [p.entry.text] : []).map(t => String(t).slice(0, 200));

async function takeScreenshots(t, dir, name, max, arrival) {
  const { height, H } = await t.evaluate(() => ({ height: document.documentElement.scrollHeight, H: innerHeight })), list = [];
  // Each screenshot starts where the previous one ended, minus what a fixed header covers.
  await t.evaluate(() => scrollTo(0, innerHeight)); await wait(400); const header = await t.evaluate(P.fixedHeader);
  for (let i = 0, y = 0; y < height && i < max; i++, y += H - header) { await t.evaluate(y => scrollTo(0, y), y); await wait(250); const f = `${name}-${String(i + 1).padStart(2, "0")}.jpg`; writeFileSync(join(dir, f), i || !arrival ? await t.screenshot() : arrival); list.push(f); }
  await t.evaluate(() => scrollTo(0, 0)); return list;
}

export async function measure(url, { language = "en-US,en;q=0.9", cta = "", mine = false, runs = 5, dir, log = () => {} }) {
  const screenshots = join(dir, "screenshots"); mkdirSync(screenshots, { recursive: true });
  const nav = await openBrowser(), d = { screenshots: {}, versions: [], unnamed: [], unnamedAt: [] };
  try {
    log(`Speed on a phone with slow 4G (${runs === 1 ? "once" : runs + " times"})`);
    const v = [];
    for (let i = 0; i < runs; i++) { const t = await nav.newTab({ width: 390, height: 844, mobile: true, language, slow: true, before: P.OBSERVE }); await t.goTo(url); await wait(SETTLE); const x = await t.evaluate(P.speed); x.lcpBytes = requestsFrom(t.events).find(q => q.url === x.lcpUrl)?.bytes || 0; v.push(x); await t.close(); }
    // The explanation comes from the same visit as the figure, so that its parts add up.
    const middle = k => [...v].sort((a, b) => a[k] - b[k])[Math.floor(v.length / 2)], l = middle("lcp"), b = middle("blocking"), code = new Map(), from = new Map();
    for (const [u, ms] of b.scripts) { const own = !u || u.split("#")[0] === b.url, name = own ? "code inside the page" : /^https?:/.test(u) ? `${fileName(u)} (${new URL(u).host})` : "code without a file"; code.set(name, (code.get(name) || 0) + ms); if (!own && u) from.set(name, u); }
    d.speed = { lcp: l.lcp, stages: l.stages, lcpBytes: l.lcpBytes, cls: Math.max(...v.map(x => x.cls)), blocking: b.blocking, blockingRuns: v.map(x => Math.round(x.blocking)), scripts: [...code].map(([name, ms]) => ({ name, ms, url: from.get(name) })).sort((x, y) => y.ms - x.ms), lcpUrl: l.lcpUrl, lcpElement: l.lcpUrl ? fileName(l.lcpUrl) : l.lcpElement, renderBlocking: v[0].renderBlocking, runs: v.map(x => Math.round(x.lcp)) };

    d.film = await film().catch(() => []);

    d.firstBytes = []; const answers = [];
    for (let i = 0; i < 3; i++) { const t = await nav.newTab({ width: 1440, height: 900, language }); await t.goTo(url); const [first, answer] = await t.evaluate(() => { const n = performance.getEntriesByType("navigation")[0]; return [n.responseStart - (n.domainLookupEnd - n.domainLookupStart), n.responseStart - n.requestStart]; }); d.firstBytes.push(first); answers.push(answer); d.url = await t.evaluate(() => location.href); await t.close(); }
    d.ttfb = median(d.firstBytes); d.answer = median(answers);

    // From here on time is no longer measured, so the parts run at the same time.
    log("Mobile, desktop, motion, server and where the main button leads");
    await Promise.all([mobile(), menu(), narrow(), desktop(), motion()]);
    d.main = mainAction(d.desktop, d.mobile, cta);
    await Promise.all([server(), sharing(), nextStep(nav, d, { language, dir }).then(x => { d.next = x; }), privacy(), ...d.desktop.hreflang.filter(([l, h]) => l !== "x-default" && new URL(h).host === new URL(d.url).host).slice(0, 6).map(version)]);
    d.versions.sort((a, b) => a.lang.localeCompare(b.lang));
  } finally { await nav.close(); }
  return d;

  // What people see while the page loads: one more visit, so that taking the pictures does not slow down the ones that are timed.
  async function film() {
    const t = await nav.newTab({ width: 390, height: 844, mobile: true, language, slow: true, before: P.OBSERVE }), frames = [];
    t.on(m => { if (m.method !== "Page.screencastFrame") return false; frames.push([m.params.metadata.timestamp * 1000, m.params.data]); t.cdp("Page.screencastFrameAck", { sessionId: m.params.sessionId }).catch(() => {}); return true; });
    await t.cdp("Page.startScreencast", { format: "jpeg", quality: 60, maxWidth: 234, maxHeight: 507 }); await t.goTo(url);
    const [origin, lcp] = await t.evaluate(() => [performance.timeOrigin, window.__lpi.lcp]); await t.cdp("Page.stopScreencast"); await t.close();
    const step = [500, 1000, 2000, 3000, 4000, 5000].find(k => lcp / k <= 5) || 6000, count = Math.min(6, Math.ceil(lcp / step)), folder = join(dir, "film"), list = []; mkdirSync(folder, { recursive: true });
    for (let i = 1; i <= count; i++) { const f = frames.filter(([at]) => at > origin && at <= origin + i * step).at(-1); if (f) writeFileSync(join(folder, `${i}.jpg`), Buffer.from(f[1], "base64")); list.push({ ms: i * step, file: f ? `film/${i}.jpg` : "" }); }
    return list;
  }
  async function mobile() {
    const t = await nav.newTab({ width: 390, height: 844, mobile: true, language }); await t.goTo(url);
    d.covered = await t.evaluate(P.covered); const fills = await t.evaluate(P.firstScreen); d.unnamed.push(...await unnamed(t));
    const arrival = await t.screenshot(), first = await t.evaluate(P.uncover); await t.evaluate(P.scrollThrough); await t.evaluate(P.uncover); d.mobile = await t.evaluate(P.read); d.mobile.fills = fills; await contrastOverImages(t, d.mobile);
    d.screenshots.mobile = await takeScreenshots(t, screenshots, "mobile", 20, first && arrival);
    await t.evaluate(P.cutOff, false); await t.evaluate(() => { document.documentElement.style.fontSize = "200%"; }); await wait(400);
    d.largeText = await t.evaluate(P.read).then(x => ({ overflow: x.overflow, overflowing: x.overflowing, overflowingAt: x.overflowingAt })); d.largeText.cut = await t.evaluate(P.cutOff, true).catch(() => []); await t.close();
  }
  async function contrastOverImages(t, r) {
    await t.evaluate(P.prepareCapture); const empty = await nav.newTab({ width: 400, height: 300, language });
    try {
      for (let i = 0; i < 80; i++) {
        const items = await t.evaluate(P.nextCapture); if (!items) break; if (!items.length) continue;
        const { data } = await t.cdp("Page.captureScreenshot", { format: "png" });
        for (const [k, low, middle] of await empty.evaluate(P.contrastInImage, data, items, r.W)) if (middle >= 1.05) Object.assign(r.texts[k], { contrast: low, overImage: true });
      }
    } catch { /* what is left stays without a measurement, and the result says so */ } finally { await empty.close(); await t.evaluate(P.endCapture); }
  }
  // In its own tab: a menu left open would cover everything else.
  async function menu() {
    const t = await nav.newTab({ width: 390, height: 844, mobile: true, language }); await t.goTo(url); await wait(500); await t.evaluate(P.uncover);
    d.menu = { added: 0, button: false };
    for (const c of await t.evaluate(P.menuCandidates)) {
      d.menu.button = true; const before = new Set(await t.evaluate(P.onScreen));
      for (const type of ["mousePressed", "mouseReleased"]) await t.cdp("Input.dispatchMouseEvent", { type, x: c.x, y: c.y, button: "left", clickCount: 1 });
      await wait(900); d.menu.added = (await t.evaluate(P.onScreen)).filter(x => !before.has(x)).length;
      if (d.menu.added >= 2) { writeFileSync(join(screenshots, "mobile-menu.jpg"), await t.screenshot()); break; }
    }
    await t.close();
  }
  async function unnamed(t) {
    const { nodes } = await t.cdp("Accessibility.getFullAXTree");
    const list = nodes.filter(n => !n.ignored && /^(button|link|textbox|searchbox|combobox|checkbox|radio|switch|slider|spinbutton|listbox)$/.test(n.role?.value) && !n.name?.value?.trim());
    return Promise.all(list.map(async n => { const a = (await t.cdp("DOM.describeNode", { backendNodeId: n.backendDOMNodeId }).catch(() => null))?.node.attributes || [], v = k => { const i = a.indexOf(k); return i % 2 === 0 ? a[i + 1] : ""; }; const c = v("class").split(/\s+/).filter(x => /^[a-z][\w-]*$/i.test(x)).slice(0, 3).map(x => "." + x).join(""), what = { link: "a", button: "button" }[n.role.value] || "input"; d.unnamedAt.push(`\`${v("id") ? "#" + v("id") : what + c}\`${v("href") ? ` → ${v("href").split("?")[0].slice(0, 90)}` : v("name") ? ` (${v("name")})` : ""}`); return ({ link: "link", button: "button", slider: "slider" }[n.role.value] || "field") + (v("href") ? " to " + v("href").split("?")[0].slice(0, 70) : v("type") === "radio" ? " (radio)" : ""); }));
  }
  async function narrow() {
    const t = await nav.newTab({ width: 320, height: 640, mobile: true, language }); await t.goTo(url); await t.evaluate(P.scrollThrough);
    d.narrow = await t.evaluate(P.read).then(x => ({ overflow: x.overflow, overflowing: x.overflowing, overflowingAt: x.overflowingAt })); await t.close();
  }
  async function desktop() {
    const t = await nav.newTab({ width: 1440, height: 900, language }); await t.cdp("Emulation.setFocusEmulationEnabled", { enabled: true }); await t.goTo(url); const fills = await t.evaluate(P.firstScreen), arrival = await t.screenshot(), first = await t.evaluate(P.uncover); await t.evaluate(P.scrollThrough); await t.evaluate(P.uncover);
    d.desktop = await t.evaluate(P.read); d.desktop.fills = fills; d.desktop.stays = await t.evaluate(P.stays); await contrastOverImages(t, d.desktop); d.screenshots.desktop = await takeScreenshots(t, screenshots, "desktop", 15, first && arrival);
    d.unnamed.push(...await unnamed(t));
    await t.evaluate(() => { const s = new CSSStyleSheet(); s.replaceSync("*,*::before,*::after{transition:none!important}"); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s]; });
    // Tab starts at the top of the page, wherever a window that was closed had left it.
    await t.evaluate(() => { const e = document.createElement("i"); e.tabIndex = -1; document.body.prepend(e); e.focus({ preventScroll: true }); e.remove(); });
    d.focus = [];
    for (let i = 0; i < 25; i++) { for (const type of ["rawKeyDown", "keyUp"]) await t.cdp("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }); const f = await t.evaluate(P.focus); if (!f) break; d.focus.push(f); }
    d.focusTaken = first && !d.focus.length; // a notice that was closed from outside may still be holding the keyboard
    await t.evaluate(() => document.activeElement?.blur()); // otherwise the focus outline shows in the next screenshots
    // Opens collapsed parts so hidden images load. It only presses buttons that declare they open something.
    d.opened = await t.evaluate(async () => { let n = 0; document.querySelectorAll("details:not([open])").forEach(x => { x.open = true; n++; }); for (const b of [...document.querySelectorAll("main button[aria-expanded=false],section button[aria-expanded=false]")].slice(0, 40)) { b.click(); n++; await new Promise(r => setTimeout(r, 60)); } document.querySelectorAll("img").forEach(i => { i.loading = "eager"; }); return n; });
    await wait(400); await t.evaluate(P.scrollThrough);
    // What was collapsed often holds the proof, so it is captured too.
    if (d.opened && await t.evaluate(() => document.documentElement.scrollHeight) > d.desktop.height + 200) d.screenshots.open = await takeScreenshots(t, screenshots, "open", 20);
    d.images = await t.evaluate(() => [...document.images].filter(i => i.getAttribute("src")).map(i => { const r = i.getBoundingClientRect(); return { src: i.currentSrc || i.src, broken: i.complete && i.naturalWidth === 0, h: Math.round(r.height), natural: i.naturalWidth, w: Math.round(getComputedStyle(i).objectFit === "cover" && i.naturalHeight ? Math.max(r.width, r.height * i.naturalWidth / i.naturalHeight) : r.width), zoomable: !!i.closest("button,[role=button]") || /zoom-in/.test(getComputedStyle(i).cursor) }; }));
    const requests = requestsFrom(t.events); d.errors = [...new Set(errors(t.events))];
    // Only what people notice: no analytics calls, which often fail without affecting anyone.
    const failed = requests.filter(x => (x.status >= 400 || x.failure) && /^(Stylesheet|Script|Font|Media|Document)$/.test(x.type)).map(x => ({ u: new URL(x.url), reason: x.status >= 400 ? x.status : x.failure })), site = owner(new URL(d.desktop.url).hostname);
    const describe = x => `${x.u.host}${x.u.pathname.slice(0, 90)} (${x.reason})`; d.failed = failed.filter(x => owner(x.u.hostname) === site).map(describe); d.thirdParty = failed.filter(x => owner(x.u.hostname) !== site).map(describe);
    const heaviest = requests.reduce((a, b) => (b.bytes || 0) > (a.bytes || 0) ? b : a); d.heaviest = { name: heaviest.type === "Document" && heaviest.url.split("#")[0] === d.desktop.url.split("#")[0] ? "the page itself" : fileName(heaviest.url).replace(/^an image from/, heaviest.type === "Image" ? "an image from" : "a file from"), bytes: heaviest.bytes || 0 };
    d.weight = requests.reduce((s, x) => s + (x.bytes || 0), 0); d.requestCount = requests.length;
    d.bytesByFile = Object.fromEntries(requests.map(x => [x.url, x.bytes || 0]));
    d.analytics = [...new Set(requests.filter(x => ANALYTICS.test(x.url)).map(x => new URL(x.url).hostname))];
    d.insecure = requests.filter(x => x.url.startsWith("http:")).map(x => x.url);
    const origin = new URL(d.desktop.url).origin; d.url = d.desktop.url; // after redirects
    d.images = d.images.filter(i => /^data:/.test(i.src) || owner(new URL(i.src, d.desktop.url).hostname) === site || (i.w > 3 && i.h > 3)); // without advertising pixels
    d.staticFiles = requests.filter(x => owner(new URL(x.url).hostname) === site && /^(Image|Font|Script|Stylesheet)$/.test(x.type) && x.status === 200).map(x => ({ url: x.url, cache: x.headers["cache-control"] || "" }));
    const doc = requests.findLast(x => x.type === "Document" && x.url.split("#")[0] === d.url.split("#")[0]) || requests.find(x => x.type === "Document");
    d.headers = doc.headers; d.html = (await t.cdp("Network.getResponseBody", { requestId: doc.id })).body;
    d.keys = [];
    for (const x of requests.filter(x => x.finished && /^(Document|Script|XHR|Fetch)$/.test(x.type) && (x.bytes || 0) < 5e6)) { const b = await t.cdp("Network.getResponseBody", { requestId: x.id }).catch(() => null); if (b && !b.base64Encoded) d.keys.push(...findKeys(b.body, new URL(x.url).pathname)); }
    d.cookies = (await t.cdp("Network.getCookies")).cookies.map(c => c.name); if (!d.analytics.length) d.analytics = toolsFromCookies(d.cookies); await t.close();
  }
  async function motion() {
    const t = await nav.newTab({ width: 1440, height: 900, language, reduceMotion: true }); await t.goTo(url); await wait(1200);
    const look = async ms => { await wait(ms); return t.screenshot(null, 60); }; let a = await look(0), b = await look(1200), changes = !a.equals(b);
    // A slow page may still be painting in the first one: it only counts if something moves later too.
    if (changes) { a = b; b = await look(1200); changes = !a.equals(b) || !b.equals(await look(3000)); }
    d.motion = { changes, animations: await t.evaluate(P.animations) }; await t.close();
  }
  async function server() {
    const u = new URL(d.url), origin = u.origin; d.local = /^(localhost|127\.|\[::1\])|\.(localhost|test)$/.test(u.hostname);
    const [rob, links, privateFiles, http] = await Promise.all([requestText(origin + "/robots.txt"), checkLinks(d.desktop.links), mine ? findPrivateFiles(origin) : null, d.local ? null : request("http://" + u.host + u.pathname, { language })]);
    d.robots = rob.status === 200 && !/html/.test(rob.type) ? rob.body : null; d.robotsSilent = !rob.status; d.links = links; d.privateFiles = privateFiles;
    if (http) { http.release(); d.httpRedirects = http.url.startsWith("https:"); }
    d.access = ROBOTS.map(r => [r, isAllowed(d.robots || "", r, u.pathname)]);
    const sitemap = d.robots?.match(/^\s*sitemap:\s*(\S+)/im)?.[1]; d.sitemapAnnounced = !!sitemap;
    const m = await requestText(sitemap || origin + "/sitemap.xml"); d.sitemapSilent = !m.status; d.sitemap = m.status === 200 && /<(urlset|sitemapindex)/.test(m.body);
  }
  // A link to a notice is not a notice: it is opened to see whether it says something.
  async function privacy() {
    const [href] = d.desktop.links.find(([u, t]) => PRIVACY.test(t + " " + u) && /^https?:/.test(u)) || [], own = d.url.split("#")[0]; if (!href || href.split("#")[0] === own) return;
    const t = await nav.newTab({ width: 1440, height: 900, language });
    try {
      await t.goTo(href); await wait(500); const answer = t.events.findLast(e => e.method === "Network.responseReceived" && e.params.type === "Document")?.params.response;
      d.privacy = { address: href.split(/[?#]/)[0], status: answer?.status || 0, html: /html/.test(answer?.mimeType || ""), words: await t.evaluate(() => { const c = (document.querySelector("main,article") || document.body).cloneNode(true); c.querySelectorAll("script,style,noscript,template,nav,header,footer").forEach(n => n.remove()); return (c.textContent.match(/[\p{L}\p{N}]+/gu) || []).length; }) };
    } catch { /* it stays unknown */ } finally { await t.close(); }
  }
  async function sharing() {
    const og = d.desktop.meta["og:image"]; const t = await nav.newTab({ width: 800, height: 600, language });
    d.rawText = await t.evaluate(h => { const x = new DOMParser().parseFromString(h, "text/html"); x.querySelectorAll("script,style,noscript,template,svg").forEach(n => n.remove()); const w = x.createTreeWalker(x.body, NodeFilter.SHOW_TEXT); let s = ""; while (w.nextNode()) s += w.currentNode.data + " "; return s; }, d.html);
    d.og = og ? await t.evaluate(s => new Promise(r => { const i = new Image(); i.onload = () => r({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => r(null); i.src = s; setTimeout(() => r(null), 15000); }), new URL(og, d.url).href) : null;
    await t.close();
  }
  async function version([lang, href]) {
    const t = await nav.newTab({ width: 1440, height: 900, language: lang });
    try { await t.goTo(href); const x = await t.evaluate(P.read); d.versions.push({ lang, href, arrives: x.url, language: x.language, linksBack: x.hreflang.some(([, h]) => h === d.desktop.canonical[0] || h === d.url), text: x.fullText }); } catch (e) { d.versions.push({ lang, href, error: e.message }); }
    await t.close();
  }
}
