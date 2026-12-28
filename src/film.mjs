// Films the hot ideas, so that whoever made them sees them move, and checks what a photo does not show.
// Each piece says which one it is with data-motion="A" on its outer element. If it never stops by itself, its pause button has data-pause.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { openBrowser, wait } from "./browser.mjs"; import { measure } from "./walk.mjs";
export const SCREENS = { computer: { width: 1440, height: 900 }, phone: { width: 390, height: 844, mobile: true } }; const SIZES = [[320, 640], [412, 915], [768, 1024], [1024, 768], [1280, 720]], TIMES = [0, 400, 900, 1600, 2600, 4200], STEPS = [.95, .7, .45, .2, -.05, -.3], tight = s => String(s || "").replace(/\s+/g, "").toLowerCase();

// "computer" and "phone" are the addresses of the page on each screen; "ideas" are [{ id, place }].
export async function film(computer, phone, dir, ideas, { language, button = "", tablet = true, live = false } = {}) {
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); const nav = await openBrowser(), eye = await nav.newTab({ width: 800, height: 600 }), notes = [], sheets = [], say = t => { if (!notes.includes(t)) notes.push(t); };
  try {
    // The computer and the phone at the same time; the pace, at the end and alone, so that nothing else slows it down.
    const paces = [], speeds = []; await Promise.all(Object.entries(SCREENS).map(async ([screen, size]) => { for (const { id, place, tries = [] } of ideas) {
      const at = `[data-motion="${id}"]`, address = screen === "phone" ? phone : computer, name = `${id} on a ${screen}`, open = async more => { const t = await nav.newTab({ ...size, language, ...more }); await t.goTo(address); return t; };
      const t = await open(place === "opening" ? { before: `addEventListener("DOMContentLoaded",()=>setTimeout(()=>{window.__first=(${opening})(${JSON.stringify(tight(button))})},500))` } : {}), here = await t.evaluate(find, at, 0); if (!here) { say(`${name}: nothing visible on the page has data-motion="${id}".`); await t.close(); continue; }
      const errors = t.events.filter(e => e.method === "Runtime.exceptionThrown").map(e => e.params.exceptionDetails.exception?.description?.split("\n")[0] || e.params.exceptionDetails.text); if (errors.length) say(`${name}: the page has an error in its code: ${errors[0].slice(0, 160)}`);
      if (place === "opening") { const lost = await t.evaluate(() => window.__first || []); if (lost.length) say(`${name}: ${lost.join(" and ")} cannot be seen as soon as the page opens. The animation must not make people wait for it.`); }
      // As it arrives: the opening from the moment the page opens; the others, when people reach them.
      const shots = [], shoot = async text => shots.push({ src: `data:image/jpeg;base64,${(await t.screenshot(null, 62)).toString("base64")}`, text });
      if (place === "opening") { await t.cdp("Page.reload"); await wait(350); } else { if (ideas.some(x => x.place === "opening")) await wait(2500); await t.evaluate(y => scrollTo({ top: y, behavior: "instant" }), Math.max(0, here.top - size.height * 1.4)); await wait(250); await t.evaluate(find, at, 1); }
      let clock = Date.now(); for (const ms of TIMES) { await wait(Math.max(0, ms - (Date.now() - clock))); await shoot(`${((Date.now() - clock + (place === "opening" ? 350 : 0)) / 1000).toFixed(1)} s`); }
      // And while people scroll past it.
      // A piece much taller than the screen is followed from beginning to end.
      const tall = here.height > size.height * 1.5; for (const k of tall ? Array.from({ length: 10 }, (_, i) => i / 9) : STEPS) { const y = tall ? here.top - size.height / 2 + here.height * k : here.top + (k > 0 ? 0 : here.height * -k) - size.height * Math.max(k, 0); if (y < 0) continue; await t.evaluate(y => scrollTo({ top: y, behavior: "instant" }), y); await wait(tall ? 500 : 260); await shoot(tall ? `scrolling, ${Math.round(k * 100)}%` : "scrolling"); }
      // What people do with their hand, with a real mouse: nothing of it can be seen in a film that only looks.
      if (tries.length) { await t.evaluate(find, at, 1); await wait(1600); for (const x of tries) { const r = await hand(t, x, at); if (r.error) { say(`${name}: “${r.what}” could not be done: ${r.error}.`); break; } if (r.held) await shoot(`${r.what}, half way`); if (r.drop) await r.drop(); await wait(180); await shoot(`${r.what}, at once`); await wait(800); await shoot(r.what); } const late = t.events.filter(e => e.method === "Runtime.exceptionThrown").slice(errors.length)[0]; if (late) say(`${name}: using it gives an error: ${(late.params.exceptionDetails.exception?.description?.split("\n")[0] || late.params.exceptionDetails.text).slice(0, 160)}`); await wait(700); }
      await t.evaluate(() => document.activeElement?.blur?.()); // the line that blinks in a field is not a movement of the piece
      const file = `${id}-${screen}.jpg`; await sheet(nav, shots, join(dir, file), size.mobile ? 230 : 480); sheets.push(join(dir, file));
      // What never stops needs a way to stop it.
      await t.evaluate(find, at, 1); await wait(5200); const clip = async t => { const r = await t.evaluate(find, at, -1); return r && r.right > r.left && r.bottom > r.top ? (await t.cdp("Page.captureScreenshot", { format: "png", clip: { x: r.left + r.x, y: r.up + r.y, width: r.right - r.left, height: r.bottom - r.top, scale: .5 } })).data : ""; }, moves = async t => { const a = await clip(t); await wait(900); const b = await clip(t); return a !== b && await eye.evaluate(differ, a, b); };
      if (await moves(t)) { const has = await t.evaluate(at => { const b = document.querySelector(`${at} [data-pause],${at}[data-pause]`); if (!b?.checkVisibility()) return false; b.click(); return true; }, at); await wait(500); if (!has) say(`${name}: it keeps moving after five seconds and has no pause button. Make it stop by itself, or add a visible button with data-pause.`); else if (await moves(t)) say(`${name}: it keeps moving after its pause button is pressed.`); }
      await t.close();
      // People who ask for less movement get the finished piece, still and complete.
      await Promise.all([(async () => { const calm = await open({ reduceMotion: true }); await calm.evaluate(find, at, 1); await wait(900); if (await moves(calm)) say(`${name}: it still moves for people who ask for less movement (prefers-reduced-motion).`);
      const less = await calm.evaluate(hidden, at); if (less.length) say(`${name}: with less movement, this cannot be read: “${less[0]}”.`); await calm.close(); })(),
      // Without code, or if it fails, the words are still there.
      (async () => { const bare = await nav.newTab({ ...size, language }); await bare.cdp("Emulation.setScriptExecutionDisabled", { value: true }); await bare.goTo(address); if (await bare.evaluate(at => !!document.querySelector(at), at)) { await bare.evaluate(find, at, 1); await wait(1500); const gone = await bare.evaluate(hidden, at); if (gone.length) say(`${name}: if its code does not run, this cannot be read: “${gone[0]}”.`); } await bare.close(); })()]);
      if (screen === "phone") paces.push(async () => { const slow = await open({ slow: true }); const r = await slow.evaluate(find, at, 1), tall = !!r && r.height > size.height * 1.5; if (tall) await slow.evaluate(y => scrollTo({ top: y, behavior: "instant" }), r.top); await wait(300); const f = await slow.evaluate(pace, tall); speeds.push(`${id} ${f}`); if (f < 30) say(`${name}: it moves at ${f} images per second on a mid-range phone; people notice below 30. Move only transform and opacity, and fewer things at once.`); await slow.close(); });
    } }));
    // Finished and still, on the screens between and around those two: it is where pieces break without anyone noticing.
    const sizes = Object.fromEntries(ideas.map(x => [x.id, []])); await Promise.all(SIZES.filter(([w]) => tablet || w < 700 || w > 1200).map(async ([width, height]) => {
      const mobile = width < 700, t = await nav.newTab({ width, height, mobile, language, reduceMotion: true }); await t.goTo(mobile ? phone : computer);
      for (const { id } of ideas) { const at = `[data-motion="${id}"]`, r = await t.evaluate(find, at, 1); if (!r) continue; await wait(400); const wide = await t.evaluate(sticksOut, at); if (wide) say(`${id} at ${width} px wide: “${wide}” does not fit and is cut at the side.`); const top = r.top - height / 2; for (const k of r.height > height * 1.5 ? [.12, .5, .88] : [null]) { if (k !== null) { await t.evaluate(y => scrollTo({ top: y, behavior: "instant" }), top + r.height * k); await wait(300); } sizes[id].push([width, { src: `data:image/jpeg;base64,${(await t.screenshot(null, 62)).toString("base64")}`, text: `${width} × ${height}${k === null ? "" : `, ${Math.round(k * 100)}%`}` }]); } } await t.close();
    }));
    // And alive, where the whole page is one piece: what is finished without movement is another layout, and says nothing about this one.
    if (live) await Promise.all(SIZES.filter(([w]) => tablet || w < 700 || w > 1200).map(async ([width, height]) => { const mobile = width < 700, t = await nav.newTab({ width, height, mobile, language }); await t.goTo(mobile ? phone : computer); for (const { id } of ideas) { if (!await t.evaluate(find, `[data-motion="${id}"]`, 1)) continue; await wait(2200); const { over } = await t.evaluate(measure, ""); if (over) say(`${id} at ${width} × ${height}, while it is alive: the words “${over[0]}” are on top of “${over[1]}”.`); sizes[id].push([width + .5, { src: `data:image/jpeg;base64,${(await t.screenshot(null, 62)).toString("base64")}`, text: `${width} × ${height}, alive` }]); } await t.close(); }));
    for (const { id } of ideas) if (sizes[id].length) { const file = join(dir, `${id}-sizes.jpg`); await sheet(nav, sizes[id].sort((a, b) => a[0] - b[0]).map(x => x[1]), file, 0); sheets.push(file); }
    for (const f of paces) await f();
    return { notes: notes.sort(), sheets: sheets.sort(), speeds };
  } finally { await nav.close(); }
}
// Turns the wheel of a mouse, as a person would. Code can move a page that people cannot, for example one that a notice left locked.
export async function stuck(pages, { language } = {}) {
  const nav = await openBrowser(); try {
    return (await Promise.all(Object.entries(pages).map(async ([screen, address]) => {
      const t = await nav.newTab({ ...SCREENS[screen], language }); await t.goTo(address); await wait(800); const at = () => t.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight]), [from, rest] = await at(); if (rest < 100) return "";
      for (const [x, y] of [[.5, .5], [.08, .8]]) { for (let i = 0; i < 4; i++) { await t.cdp("Input.dispatchMouseEvent", { type: "mouseWheel", x: SCREENS[screen].width * x, y: SCREENS[screen].height * y, deltaX: 0, deltaY: 200 }); await wait(100); } await wait(400); if (Math.abs((await at())[0] - from) > 20) return ""; }
      return `The page cannot be scrolled with a mouse or a finger on a ${screen}. Look for overflow: hidden or a height on html or body, or for something on top that keeps the wheel.`;
    }))).filter(Boolean);
  } finally { await nav.close(); }
}
// Presses, drags or types where the piece says: { press: css }, { drag: css, to: css } or { type: css, text }. The places are looked for inside the piece first.
export const deed = x => x?.press ? `press ${x.press}` : x?.drag && x.to ? `drag ${x.drag} to ${x.to}` : x?.type ? `type “${x.text ?? ""}”` : "";
export async function hand(t, x, at = "body") {
  const what = deed(x), spot = css => t.evaluate((css, at) => { let e; try { e = [...document.querySelector(at).querySelectorAll(css), ...document.querySelectorAll(css)].find(e => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width); } catch { return { error: `“${css}” is not a valid selector` }; } if (!e) return { error: `there is no visible “${css}”` };
    let r = e.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 20) { e.scrollIntoView({ block: "center", behavior: "instant" }); r = e.getBoundingClientRect(); } const p = [(Math.max(0, r.left) + Math.min(innerWidth, r.right)) / 2, (Math.max(0, r.top) + Math.min(innerHeight, r.bottom)) / 2], over = document.elementFromPoint(...p); return over && (e.contains(over) || over.contains(e) || over.closest("label")?.contains(e)) ? { p } : { error: `something covers “${css}”` }; }, css, at), mouse = (type, [x, y], more = {}) => t.cdp("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, ...more });
  const a = await spot(x.press || x.drag || x.type); if (a.error) return { what, error: a.error }; const early = x.drag && await spot(x.to); await mouse("mouseMoved", a.p, { button: "none", buttons: 0 }); await mouse("mousePressed", a.p); if (!x.drag) { await wait(60); await mouse("mouseReleased", a.p); if (x.type) await t.evaluate(() => document.activeElement?.select?.()), await t.cdp("Input.insertText", { text: String(x.text ?? "") }); return { what }; }
  let b = await spot(x.to); if (b.error && early.p) b = early; if (b.error) { await mouse("mouseReleased", a.p); return { what, error: b.error.startsWith("something covers") ? `${b.error} while it is dragged; let the pointer through` : b.error }; } const go = async (from, to) => { for (let i = 1; i <= 8; i++) { const k = from + (to - from) * i / 8; await mouse("mouseMoved", a.p.map((v, j) => v + (b.p[j] - v) * k)); await wait(30); } }; await go(0, .5); return { what, held: true, drop: async () => { await go(.5, 1); await mouse("mouseReleased", b.p); } };
}
export async function sheet(nav, shots, file, width) {
  const s = await nav.newTab({ width: 1500, height: 900 }), h = await s.evaluate(async (items, width) => {
    document.body.style.cssText = "margin:0;padding:14px;display:flex;flex-wrap:wrap;align-content:flex-start;gap:10px;background:#8b8f97;font:600 14px system-ui;color:#fff;width:1472px";
    for (const { src, text } of items) { const f = document.createElement("figure"), i = new Image(), c = document.createElement("figcaption"); f.style.margin = "0"; i.src = src; i.style.cssText = width ? `display:block;width:${width}px` : "display:block;height:420px"; c.textContent = text; f.append(i, c); document.body.append(f); }
    await Promise.all([...document.images].map(i => i.decode().catch(() => 0))); return document.documentElement.scrollHeight;
  }, shots, width); writeFileSync(file, await s.screenshot({ x: 0, y: 0, width: 1500, height: h, scale: 1 }, 78)); await s.close();
}

// Runs inside the page: where the piece is. With go = 1, it takes people to it; with -1, it says which part of it is on the screen.
function find(at, go) {
  const e = [...document.querySelectorAll(at)].find(e => e.getClientRects().length && e.checkVisibility({ visibilityProperty: true })); if (!e) return null; let r = e.getBoundingClientRect(); if (go === 1) { scrollTo({ top: scrollY + r.top - Math.max(0, (innerHeight - r.height) / 2), behavior: "instant" }); r = e.getBoundingClientRect(); }
  return { top: r.top + scrollY, height: r.height, left: Math.max(0, r.left), right: Math.min(innerWidth, r.right), up: Math.max(0, r.top), bottom: Math.min(innerHeight, r.bottom) - Math.max(0, r.top) + Math.max(0, r.top), x: scrollX, y: scrollY };
}
// Runs in a blank page: whether two images differ in something people would see. Glass and shadows change a little by themselves.
async function differ(a, b) {
  if (!a || !b) return a !== b; const read = async src => { const i = new Image(); i.src = "data:image/png;base64," + src; await i.decode(); const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext("2d"); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height); }, [p, q] = await Promise.all([read(a), read(b)]); if (p.width !== q.width || p.height !== q.height) return true;
  let n = 0; for (let i = 0; i < p.data.length; i += 4) if (Math.max(Math.abs(p.data[i] - q.data[i]), Math.abs(p.data[i + 1] - q.data[i + 1]), Math.abs(p.data[i + 2] - q.data[i + 2])) > 20) n++; return n > 12;
}
// Runs inside the page: the first words or button of the piece that the edge of the screen cuts.
function sticksOut(at) {
  const W = document.documentElement.clientWidth; // innerWidth grows on a phone when something does not fit
  for (const e of document.querySelector(at).querySelectorAll("h1,h2,h3,p,a,button,input,label,li")) { const text = (e.textContent || e.value || e.placeholder || "").replace(/\s+/g, " ").trim(), r = e.getBoundingClientRect(); if (!text || !r.width || !r.height || e.closest("[aria-hidden=true]") || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; if (r.right <= 0 || r.left >= W) continue; if (r.right > W + 3 || r.left < -3) { let slides = false; for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) if (/auto|scroll/.test(getComputedStyle(x).overflowX)) slides = true; if (!slides) return text.slice(0, 50); } }
  return "";
}
// Runs inside the page: the words of the piece that nobody can see. What is only for screen readers does not count.
function hidden(at) {
  const out = [], root = document.querySelector(at), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) {
    const text = w.currentNode.data.replace(/\s+/g, " ").trim(), e = w.currentNode.parentElement; if (text.length < 3 || !/\p{L}{2}/u.test(text) || e.closest("script,style,noscript,template,title,desc,[aria-hidden=true],[hidden]")) continue; let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if (s.display === "none" || (r.width <= 2 && r.height <= 2) || /inset\(50%\)|rect\(/.test(s.clipPath + s.clip) || e.closest("details:not([open])")) continue; if (o < .5 || s.visibility === "hidden" || r.width === 0) out.push(text.slice(0, 60));
  } return out;
}
// Runs inside the page, as soon as it opens: the headline and the main button.
function opening(button) {
  const visible = e => { let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; const r = e.getBoundingClientRect(); return o > .85 && r.width > 0 && r.right > 0 && r.left < innerWidth && e.checkVisibility({ visibilityProperty: true }); }, h1 = document.querySelector("h1"), out = []; if (h1 && !visible(h1)) out.push("the headline");
  const b = button && [...document.querySelectorAll("a,button,input[type=submit],[role=button]")].filter(e => (e.textContent || e.value || "").replace(/\s+/g, "").toLowerCase() === button); if (b?.length && !b.some(visible)) out.push("the main button"); return out;
}
// Runs inside the page: how many images per second it draws for two seconds.
function pace(down) { return new Promise(ok => { let n = 0; const from = performance.now(), step = now => { n++; if (down) scrollBy({ top: 10, behavior: "instant" }); if (now - from < 2000) requestAnimationFrame(step); else ok(Math.round(n / ((now - from) / 1000))); }; requestAnimationFrame(step); setTimeout(() => ok(Math.round(n / 2)), 6000); }); }
