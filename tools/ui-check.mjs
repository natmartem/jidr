// Jidr · interface scan in a real browser, at phone width. Run: node tools/ui-check.mjs   (also runs on GitHub for every push)
// SPDX-License-Identifier: AGPL-3.0-or-later
// It opens every tab (the Listen menu in both styles and its player, with the sleep timer run to its end), every step page, every Practice drill (before and after an answer), the step quizzes and every wiki page,
// for a new learner and for one with 14 steps done, in Russian and in English + Russian, at 360 and 390 px, and looks for:
//   tap      a visible button or link that is covered by something else, so a tap lands elsewhere (the 3.13.0 bug)
//   clip     a button cut off by its box or by the screen edge (the hidden vowel-marks "Off" option)
//   squeeze  a short label wrapped one word per line (the reading list in 3.12.3)
//   overflow the page scrolls sideways
//   text     "undefined", "NaN" or "[object" on screen
//   twice    the same section heading twice on one wiki page
//   lessonlink  a wiki card that links to a lesson (cards never link down to lessons)
//   plain    a tally, an intro line or a drill button on a main screen or lesson, or a reading in the wiki (3.53)
//   log      a card with a level but no drill log, or a log that doesn't end at the level shown (3.60)
//   slow     wiki cards that each make the sentences again (3.64)
//   error    a script error or a failed console call
// and, as notes only: small     a button smaller than 24 px on its short side.
// Exit code 1 if any problem (not counting notes) is found. Same problem on many pages is reported once, with a count and an example.
// Needs Chrome (CHROME=/path, default /usr/bin/google-chrome) and puppeteer-core (npm i --no-save puppeteer-core).
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const { default: puppeteer } = await import(process.env.PUPPETEER_PATH || "puppeteer-core");
const QUICK = process.argv.includes("--quick");   // one width, one language, a sample of wiki pages

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png",
  ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".txt": "text/plain" };
const server = http.createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([/\\])+/, "");
  if (p.includes("..")) { res.writeHead(403); return res.end(); }
  try { const body = await readFile(join(ROOT, p || "index.html")); res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}/index.html`;

const browser = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", headless: true,
  args: ["--no-sandbox", "--disable-gpu", "--font-render-hinting=none"] });

/* ---------- the checks, run inside the page ---------- */
const SCAN = () => {
  const out = [];
  const sheet = document.querySelector("#sheet .sheet");
  const root = sheet || document;
  const desc = el => {
    if (!el || el === document.body) return "page background";
    const t = (el.innerText || el.value || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 24);
    const c = typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
    const d = Object.keys(el.dataset || {}).slice(0, 1).map(k => `[data-${k}]`).join("");
    return `${el.tagName.toLowerCase()}${c}${d}${t ? ` “${t}”` : ""}`;
  };
  const sig = el => {   // what kind of element, without its text, so the same bug on many pages groups together
    const c = typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
    const d = Object.keys(el.dataset || {}).slice(0, 1).map(k => `[data-${k}]`).join("");
    const p = el.parentElement, pc = p && typeof p.className === "string" && p.className.trim() ? "." + p.className.trim().split(/\s+/)[0] : "";
    return `${p ? p.tagName.toLowerCase() + pc + " > " : ""}${el.tagName.toLowerCase()}${c}${d}`;
  };
  const shown = el => el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true }) : el.offsetParent !== null;
  const W = innerWidth, H = innerHeight;
  const sel = "button, a[href], summary, select, textarea, input:not([type=hidden]):not([hidden]), label.btn";
  const els = [...root.querySelectorAll(sel)].filter(e => shown(e) && !(e.tagName === "INPUT" && e.type === "file"));
  if (!sheet) document.querySelectorAll("#tabs button").forEach(b => els.includes(b) || els.push(b));
  for (const el of els) {
    let r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    /* clip: cut off by an ancestor that hides overflow, or by the screen edge; a strip meant to scroll sideways is fine */
    let clip = null, scroller = false;
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (/(auto|scroll)/.test(s.overflowX)) { scroller = true; break; }
      if (!clip && (/(hidden|clip)/.test(s.overflowX) || /(hidden|clip)/.test(s.overflow))) {
        const ar = a.getBoundingClientRect();
        if (r.right > ar.right + 1 || r.left < ar.left - 1) clip = desc(a);
      }
    }
    if (scroller) clip = null; else if (!clip && (r.right > W + 1 || r.left < -1)) clip = "screen edge";
    if (clip) out.push({ k: "clip", sig: sig(el), ex: `${desc(el)} cut off by ${clip}` });
    /* tap: bring it into view, then ask what is on top at its centre */
    el.scrollIntoView({ block: "center", inline: "nearest" });
    r = el.getBoundingClientRect();
    const x = Math.min(Math.max(r.left + r.width / 2, 1), W - 1), y = Math.min(Math.max(r.top + r.height / 2, 1), H - 1);
    const hit = document.elementFromPoint(x, y);
    const ok = hit && (hit === el || el.contains(hit) || (el.tagName === "LABEL" && el.control && el.control === hit) ||
      (hit.closest && hit.closest("label") === el));
    if (!ok) out.push({ k: "tap", sig: sig(el) + "  ←  " + (hit ? sig(hit) : "nothing"), ex: `${desc(el)} is under ${desc(hit)}` });
    /* small: notes only (a ::after hit area can't be measured here) */
    if (Math.min(r.width, r.height) < 24 && !el.closest(".kb")) out.push({ k: "small", sig: sig(el), ex: `${desc(el)} ${Math.round(r.width)}×${Math.round(r.height)}` });
  }
  /* squeeze: one run of text of 2+ words laid out one word per line in a narrow box (a label stacked on purpose,
     like an Arabic word over its meaning, is separate runs and doesn't count) */
  const scope = sheet || document.querySelector("#view") || document.body;
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.nodeValue.trim(); if (t.length < 4 || t.length > 60) continue;
    const words = t.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length; if (words < 2) continue;
    const el = n.parentElement; if (!el || !shown(el) || seen.has(el)) continue;
    if (el.closest('[aria-hidden="true"]')) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const rects = [...range.getClientRects()].filter(q => q.width > 0); if (!rects.length) continue;
    const tops = new Set(rects.map(q => Math.round(q.top / 4)));
    const box = el.getBoundingClientRect();
    if (tops.size >= words && box.width < 140 && (words >= 3 || box.width < 60)) { seen.add(el); out.push({ k: "squeeze", sig: sig(el), ex: `“${t.replace(/\s+/g, " ")}” in ${Math.round(box.width)} px, ${tops.size} lines` }); }
  }
  if (document.documentElement.scrollWidth > W + 1) out.push({ k: "overflow", sig: "page", ex: `page is ${document.documentElement.scrollWidth} px wide` });
  const txt = (sheet || document.body).innerText;
  const m = txt.match(/.{0,30}(\bundefined\b|\bNaN\b|\[object [A-Z]\w+\]).{0,30}/);
  if (m) out.push({ k: "text", sig: m[1], ex: m[0].replace(/\s+/g, " ") });
  /* 3.41.0: one heading per kind of section: the same section twice on one page (two "Did you know") is said twice */
  { const hs = [...(sheet || document).querySelectorAll("h3.wkh")].map(h => (h.firstChild ? h.innerText.split("·")[0] : "").replace(/\s+/g, " ").trim()).filter(Boolean), dup = hs.find((h, i) => hs.indexOf(h) !== i);
    if (dup) out.push({ k: "twice", sig: dup, ex: `the section “${dup}” appears twice` }); }
  /* 3.42: a wiki card never links down to a lesson (lessons link up to their card) */
  { const wp = (sheet || document).querySelector(".wkpage"), ls = wp ? [...wp.querySelectorAll('[data-wk^="S:"],[data-wk^="Th:"]')] : [];
    if (ls.length) out.push({ k: "lessonlink", sig: ls[0].dataset.wk, ex: `a card links to the lesson ${ls[0].dataset.wk}` }); }
  /* 3.53: main screens and lessons carry no tallies and no intro lines; readings live on the path, never in the wiki */
  { const plain = (sig, ex) => out.push({ k: "plain", sig, ex }), v = document.querySelector("#view"), tab = !sheet && !Q && !UI.listen ? S.tab : "";
    if (storageOK && document.querySelector("#stats").innerText.trim()) plain("text in the header", document.querySelector("#stats").innerText);
    const heads = [...(sheet || v).querySelectorAll("h2, h3, summary, .kind")].find(h => !h.closest(".fb-list") && /·\s*\d+\s*$|\d+\s*\/\s*\d+/.test(h.innerText));
    if (heads && !Q) plain("a count in a heading", heads.innerText);
    if ((sheet || v).querySelector('[data-wk^="Rd:"], .wkpage [data-opentext], .wkidx [data-opentext]')) plain("a reading in the wiki", tab);
    if (tab === "home" && v.querySelector(".ha small, .ha .ar + *")) plain("text around a Home card's name", v.querySelector(".ha").innerText);
    if ((tab === "home" || tab === "roots" || tab === "path" && !UI.step) && v.querySelector(".lead, .bar")) plain("an intro line or bar on a main screen", tab);
    if (tab === "roots" && v.querySelector("[data-focus], [data-drill]")) plain("a drill button on the wiki's front page", tab);
    if (tab === "path" && !UI.step) { const miss = TEXTS.filter(t => !v.querySelector(`[data-opentext="${t.id}"]`)); if (miss.length) plain("a reading missing from the path", miss.map(t => t.id).join(" ")); } }
  /* 3.56: colours, marks and buttons explain themselves: no line on a card or lesson says what they are */
  { const box = sheet ? sheet.querySelector(".wkpage") || sheet : UI.step && !Q ? document.querySelector("#view") : null;
    const bad = box && [...box.querySelectorAll(".lead, .bl")].find(e => e.querySelector("span.rt:not(.ar), span.vwk, span.pm:not(.ar)") && /amber|teal|pink|янтарн|бирюзов|розов/i.test(e.textContent)
      || /\(amber\)|янтарн|бирюзов|▶ to hear|tap (any word|a letter|to hear)|нажмите(, чтобы послушать| на (слово|букву))/i.test(e.textContent));
    if (bad) out.push({ k: "plain", sig: "a line explains colours or buttons", ex: bad.textContent.replace(/\s+/g, " ").slice(0, 80) }); }
  /* 3.55: a lesson's row never links back to that lesson's own shape */
  { const st = !sheet && UI.step && STEPS.find(s => s.id === UI.step);
    if (st && st.pat && document.querySelector(`#view .wr [data-pat="${st.pat}"]`)) out.push({ k: "plain", sig: "a row links back to its lesson's shape", ex: st.id }); }
  /* 3.55: Arabic in small print or inside a sentence is big enough to read its vowel marks */
  { const t = [...(sheet || document).querySelectorAll("small .ar, small .ai, p bdi.ar")].find(e => shown(e) && /[\u0621-\u064A]/.test(e.textContent) && parseFloat(getComputedStyle(e).fontSize) < 17);
    if (t) out.push({ k: "tinyar", sig: sig(t), ex: `“${t.textContent.slice(0, 20)}” at ${getComputedStyle(t).fontSize}` }); }
  if (sheet) sheet.scrollTop = 0; else scrollTo(0, 0);
  return out;
};

/* 3.50 levels: a wiki card shows levels as dots and words (five levels), never the old four with bars and percentages, and a group
   card shows its level where a single word, phrase or letter shows its ways and no drill button. Run inside the page, given the card's key. */
const LEVEL_CHECK = key0 => {
  const key = wkNorm(key0), out = [], wp = document.querySelector(".wkpage"); if (!wp) return out;
  const OLD = /\b(Developing|Known|Solid)\b|Развивается|Знаю|Прочно/;
  const lvEls = [...wp.querySelectorAll(".tbox, .fxr, .trow small, .tb-top, .lv5w, .famh")];
  for (const e of lvEls) {
    const t = (e.innerText || "").replace(/\s+/g, " ");
    if (OLD.test(t)) out.push({ k: "levels", sig: "old level words", ex: `${key}: “${t.slice(0, 60)}”` });
    if (/%/.test(t)) out.push({ k: "levels", sig: "percent in a level line", ex: `${key}: “${t.slice(0, 60)}”` });
    /* 3.50.1 (her call): rows and cards show the level, not counts of what was met or learnt */
    if (/\d+ (of|из) \d+|\d+\/\d+ (lessons|уроков)|\d+ (met|learned)|встречено \d+/.test(t)) out.push({ k: "levels", sig: "a count beside a level", ex: `${key}: “${t.slice(0, 60)}”` });
    if (/held back|held well|lowest way/i.test(t)) out.push({ k: "levels", sig: "held-back line", ex: `${key}: “${t.slice(0, 60)}”` });
  }
  if (wp.querySelector(".tbar, .tways, .lvp")) out.push({ k: "levels", sig: "bar or old level pill", ex: key });
  if (/^(W|P|L):/.test(key) && wp.querySelector("[data-focus]")) out.push({ k: "levels", sig: "drill button on a single card", ex: key });
  const group = /^(Tp|Tc|Pt):/.test(key) || /^G:[a-z]/.test(key) || (/^R:[^:]+$/.test(key));
  const hasLevelHead = [...wp.querySelectorAll("h3.wkh")].some(h => /^(Level|Уровень)/.test(h.innerText.trim()));
  if ((group || (/^Pr:/.test(key) && hasLevelHead)) && !wp.querySelector(".tbox .lv5w")) out.push({ k: "levels", sig: "group card without a level", ex: key });
  /* 3.58: a card that only gathers other cards (Alphabet, Roots and patterns) has no level of its own */
  if (META_CARDS.has(key) && (hasLevelHead || wp.querySelector(".lv5w"))) out.push({ k: "levels", sig: "a level on a card that only gathers others", ex: key });
  /* 3.58: on a topic card words and phrases are two tables, never one */
  if (key.startsWith("Tc:")) { const tb = [...wp.querySelectorAll("table.ht")]; /* a word's Standard twin may be a phrase: only a row with no word in it is a phrase row */
    if (tb.length && tb[0].querySelector('[data-wk^="W:"]') && [...tb[0].querySelectorAll("tr")].some(r => r.querySelector('[data-wk^="P:"]') && !r.querySelector('[data-wk^="W:"]'))) out.push({ k: "plain", sig: "words and phrases in one table", ex: key }); }
  if (/^(W|P|L):/.test(key) && wp.querySelector(".tbox")) out.push({ k: "levels", sig: "overall level box on a single card", ex: key });
  return out;
};

/* ---------- walking the app ---------- */
const found = new Map(); let screens = 0;
const add = (where, list) => {
  screens++;
  for (const f of list) {
    const key = f.k + " · " + f.sig;
    if (!found.has(key)) found.set(key, { k: f.k, sig: f.sig, n: 0, ex: f.ex, where });
    found.get(key).n++;
  }
};
const scan = async (page, where) => { await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r()))); add(where, await page.evaluate(SCAN)); };

async function session(width, lang, stepsDone) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const label = `${width}px ${lang} ${stepsDone ? stepsDone + " steps" : "new learner"}`;
  page.on("pageerror", e => add(label, [{ k: "error", sig: String(e.message).slice(0, 80), ex: String(e.message).slice(0, 160) }]));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) add(label, [{ k: "error", sig: m.text().slice(0, 80), ex: m.text().slice(0, 160) }]); });
  await page.goto(BASE, { waitUntil: "load" });
  await page.evaluate((lang, n) => {
    const ids = STEPS.slice(0, n).map(s => s.id);
    localStorage.setItem("jidr-state", JSON.stringify({ ver: 2, done: ids, lang, auto: false, lastBackup: Date.now() }));
  }, lang, stepsDone);
  await page.reload({ waitUntil: "load" });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  const go = js => page.evaluate(js);
  /* 3.50: with lessons done, mark their items met and give some of them answers, so the level lines of the cards have something to read */
  if (stepsDone) await go(`(()=>{S.srs=S.srs||{};let i=0;STEPS.slice(0,${stepsDone}).forEach(st=>[...st.letters,...st.W,...st.P].forEach(it=>{S.srs[it.key]={n:1,w:0};
    if(i++%2===0){for(let k=0;k<4;k++)clRec(it,waysOf(it)[0],k!==2);}}));render()})()`);
  for (const tab of ["home", "path", "roots", "manage"]) {
    await go(`(()=>{if(sheetOpen)closeSheet();Q=null;go(${JSON.stringify(tab)})})()`);
    await scan(page, `${label} · tab ${tab}`);
  }
  /* the done-steps fold and other folds, opened */
  await go(`(()=>{go("path");document.querySelectorAll("#view details").forEach(d=>d.open=true)})()`);
  await scan(page, `${label} · path, folds open`);
  await go(`(()=>{go("roots");document.querySelectorAll("#view details").forEach(d=>d.open=true)})()`);
  await scan(page, `${label} · wiki, folds open`);
  for (const st of ["easy", "repeat"]) {
    await go(`(()=>{go("home");S.au=Object.assign({},S.au||{},{style:${JSON.stringify(st)}});openListen("menu")})()`);
    await scan(page, `${label} · listen menu, ${st}`);
  }
  /* the player, with beeps for recordings and only a few items, so a run is short */
  if (stepsDone) {
    const r = await go(`(async()=>{
      const wait=async(f,ms)=>{const t=Date.now();while(!f()&&Date.now()-t<ms)await new Promise(r=>setTimeout(r,50));return f()};
      const x=new Float32Array(SR*.4);for(let i=0;i<x.length;i++)x[i]=.3*Math.sin(i/9);
      const u=new Uint8Array(await wavBlob([x],x.length).arrayBuffer());let b="";u.forEach(c=>b+=String.fromCharCode(c));const d=btoa(b),bad=[];
      window.__had=Object.keys(AUD);STEPS.slice(0,14).forEach(st=>[...st.letters,...st.W,...st.P].forEach(it=>{if(!AUD[it.key])AUD[it.key]=[{m:"audio/wav",d,src:"local",sp:1}]}));
      /* 3.60.1: with the screen locked page timers sleep, so a damaged or silent recording, or an English clip that can't be fetched, must not end a block */
      {const mute=new Uint8Array(await wavBlob([new Float32Array(SR*.4)],SR*.4).arrayBuffer());let m="";mute.forEach(c=>m+=String.fromCharCode(c));
       S.au={style:"easy"};apStart(sessMix());apPause();const ks=[...new Set(AP.steps.filter(s=>s.t==="say"&&!s.tr).map(s=>s.k))],K=[ks[2],ks[4]],keep=K.map(k=>AUD[k]);
       AUD[K[0]]=[{m:"audio/wav",d:btoa("not a sound"),sp:1}];AUD[K[1]]=[{m:"audio/wav",d:btoa(m),sp:1}];
       const f=window.fetch,en=AP.steps.filter(s=>s.tr).map(s=>s.k.slice(2));en.forEach(h=>delete ENC[h]);window.fetch=()=>Promise.reject(new Error("offline"));const cm=caches.match;caches.match=async()=>undefined;
       const b=await bakeFrom(0,AP.tok);window.fetch=f;caches.match=cm;
       if(!b||!b.url||(b.end<AP.steps.length&&b.offs[b.offs.length-1].t1<200))bad.push("a clip that can't play ends the sound block");
       else if(b.offs.some(o=>K.includes(AP.steps[o.j].k)||AP.steps[o.j].tr))bad.push("a clip that can't play is in the block");
       const n=AP.steps.findIndex(s=>s.tr),b2=await bakeFrom(0,AP.tok);if(n>=0&&!b2.offs.some(o=>AP.steps[o.j].tr))bad.push("the English does not come back with the connection");
       K.forEach((k,i)=>AUD[k]=keep[i]);apStop()}
      const before=JSON.stringify(S);S.au={style:"repeat"};
      openListen("menu");apStart(sessMix());openListen("play");
      if(!await wait(()=>AP.mode==="blk"&&AP.on,15000))return ["the player did not start"];
      /* 3.61.1: a phone freezes a silent page in the background. Something must sound at every hand-over, and the second block must outlast every timer */
      {const nb=AP.next&&await AP.next.p;if(!nb||AP.blk.len+nb.len<60*60)bad.push("a hand-over between blocks comes before the longest timer ends");
       let mute=0,n=0;const f=()=>{n++;if(akeep.paused)mute++};aplayer.addEventListener("ended",f);const b0=AP.blk;aplayer.currentTime=b0.len-.4;
       if(!await wait(()=>AP.blk&&AP.blk!==b0&&AP.on&&aplayer.currentTime>.3,15000))bad.push("the next block does not follow");
       aplayer.removeEventListener("ended",f);if(mute||!n)bad.push("nothing sounds between two blocks");if(AP.next)bad.push("the block after an hour is made too early")}
      /* 3.65.1: what plays under everything must not be silence for the phone (Chromium: under -72 dB) and must not be heard: measured as the ear hears it (A-weighting), one second, 1 Hz steps */
      {const k=new Int16Array((await (await fetch(akeep.src)).arrayBuffer()).slice(44)),N=SR;let all=0,ear=0;
       for(let i=0;i<k.length;i++)all+=(k[i]/32768)**2;all=10*Math.log10(all/k.length);
       for(let f=1;f<N/2;f++){const c=2*Math.cos(2*Math.PI*f/N);let a=0,b=0;for(let i=0;i<N;i++){const t=k[i]/32768+c*a-b;b=a;a=t}
         const q=f*f,w=12194**2*q*q/((q+20.6**2)*Math.sqrt((q+107.7**2)*(q+737.9**2))*(q+12194**2))*1.2589;ear+=2*(a*a+b*b-c*a*b)/N/N*w*w}
       ear=10*Math.log10(ear);
       if(all<-65)bad.push("the sound under Listen is silence for the phone: "+all.toFixed(0)+" dB");
       if(ear>-90)bad.push("the sound under Listen can be heard: "+ear.toFixed(0)+" dB")}
      const n0=AP.steps.length;if(n0-AP.i<400)bad.push("a run does not go on by itself");
      document.querySelector('[data-ap="sleep:30"]').click();
      if(!(AP.at&&Math.abs(sleepLeft()-18e5)<2000))bad.push("the timer did not start");
      apPause();const l=sleepLeft();await new Promise(r=>setTimeout(r,300));if(AP.at||Math.abs(sleepLeft()-l)>5)bad.push("the timer runs while paused");
      apResume();await wait(()=>AP.on&&AP.at,3000);AP.at=Date.now()+1500;const it=AP.steps[AP.i].item;
      if(!await wait(()=>!AP.on,25000))bad.push("the timer did not stop it");
      if(!aplayer.paused||!akeep.paused)bad.push("still sounding after the timer");
      if(AP.sleep||aplayer.volume!==1)bad.push("the timer or the volume was not reset");
      if(AP.i&&AP.steps[AP.i].item===AP.steps[AP.i-1].item)bad.push("stopped inside an item");
      const at=AP.i;apResume();if(!await wait(()=>AP.on&&AP.mode==="blk",8000)||AP.i<at)bad.push("play does not go on from where it stopped");
      const A=JSON.parse(before),B=JSON.parse(JSON.stringify(S));delete A.au;delete B.au;delete A.tab;delete B.tab;if(JSON.stringify(A)!==JSON.stringify(B))bad.push("Listen changed the saved progress");
      apAct("sleep:45");return bad})()`);
    if (r.length) add(`${label} · listen player`, r.map(ex => ({ k: "error", sig: "sleep timer: " + ex, ex })));
    await scan(page, `${label} · listen player, sleep timer on`);
    await go(`(()=>{apStop();Object.keys(AUD).forEach(k=>{if(!__had.includes(k))delete AUD[k]})})()`);
  }
  await go(`(()=>{UI.listen=null;go("home")})()`);
  await go(`(()=>{go("manage");document.querySelectorAll("#view details").forEach(d=>d.open=true)})()`);
  await scan(page, `${label} · more, folds open`);
  /* step pages */
  const steps = await go(`STEPS.map(s=>s.id)`);
  for (const id of (QUICK ? steps.filter((_, i) => i % 6 === 0) : steps)) {
    await go(`(()=>{Q=null;S.tab="path";UI.step=${JSON.stringify(id)};render()})()`);
    await scan(page, `${label} · step ${id}`);
  }
  /* drills: question, then the same question answered */
  const drills = await go(`Object.keys(DRILLS).filter(k=>DRILLS[k].ok())`);
  for (const id of drills) {
    for (let rep = 0; rep < (QUICK ? 1 : 3); rep++) {
      const okStart = await go(`(()=>{try{if(sheetOpen)closeSheet();Q=null;const qs=DRILLS[${JSON.stringify(id)}].build();if(!qs||!qs.length)return false;startQuiz(qs,{drill:${JSON.stringify(id)}});Q.i=Math.min(${rep}*3,Q.qs.length-1);render();return true}catch(e){return String(e)}})()`);
      if (okStart !== true) { if (okStart) add(`${label} · drill ${id}`, [{ k: "error", sig: `drill ${id} failed to start`, ex: okStart }]); continue; }
      await scan(page, `${label} · drill ${id}, question`);
      await go(`(()=>{const o=document.querySelector("[data-opt]");if(o){o.click();return}const t=[...document.querySelectorAll("[data-tile]")];if(t.length){t.forEach(b=>b.click());const c=document.querySelector("[data-check]");if(c&&!c.disabled)c.click();return}if(document.querySelector("[data-tcheck]")){typedSet("ب");typeCheck();return}const l=document.querySelector("[data-ml]");if(l){Q.mmiss=new Set();answerMatch()}})()`);
      await scan(page, `${label} · drill ${id}, answered`);
    }
  }
  /* end of a drill */
  await go(`(()=>{if(Q){Q.i=Q.qs.length;render()}})()`);
  await scan(page, `${label} · end of a drill`);
  await go(`(()=>{Q=null;render()})()`);
  /* wiki pages */
  const keys = await go(`(()=>{
    const k=["I","F","A","Rt:all"];
    (C.wiki2&&C.wiki2.topics||[]).forEach(t=>k.push("Tc:"+t[0]));(C.wiki2&&C.wiki2.princ||[]).forEach(p=>k.push("Pr:"+p[0]));
    Object.keys(ITEMS).forEach(x=>{if(/^(W|P|T|L):/.test(x))k.push(x)});
    Object.keys(ROOTM).filter(r=>WORDS.some(w=>w.root===r)).forEach(r=>k.push("R:"+r));
    Object.keys(C.pats).forEach(p=>k.push("Pt:"+p));
    Object.keys(C.forms||{}).forEach(r=>{k.push("R:"+r+":f2")});
    WG().forEach(g=>k.push("G:"+g.id));FAM.forEach(f=>k.push("H:"+f.id));STEPS.filter(s=>famOfStep(s)==="vocab").forEach(s=>k.push("Th:"+s.id));
    Object.keys(GLOSSM).forEach(g=>k.push("t:"+GLOSSM[g].ar));
    PHRASES.slice(0,40).forEach(p=>p.parts.forEach(a=>k.push("t:"+a)));
    LET.forEach(l=>k.push("t:"+l.c));
    return [...new Set(k)];
  })()`);
  const pick = QUICK ? keys.filter((_, i) => i % 9 === 0) : keys;
  for (const key of pick) {
    await go(`(()=>{WK=[];wikiOpen(${JSON.stringify(key)})})()`);
    await scan(page, `${label} · wiki ${key}`);
    add(`${label} · wiki ${key}`, await page.evaluate(LEVEL_CHECK, key));
    /* 3.60: the drill log, opened with its folds */
    if (/^(Tc|Pr|Pt|R|L):/.test(key) && await go(`(()=>{const d=document.querySelector("#sheet .dlog");if(!d)return false;logFill(d);d.open=true;d.querySelectorAll("details").forEach(x=>x.open=true);return true})()`))
      await scan(page, `${label} · wiki ${key}, drill log`);
    /* 3.56: lesson phrases are listed on topic cards only */
    if (await page.evaluate(k => !wkNorm(k).startsWith("Tc:") && [...document.querySelectorAll("#sheet .wkpage h3.wkh")].some(h => /^(Phrases|Фразы)/.test(h.innerText.trim())), key))
      add(`${label} · wiki ${key}`, [{ k: "plain", sig: "a phrase list on a card that is not a topic", ex: key }]);
  }
  /* a wiki page opened over a running drill, as from quiz feedback */
  if (drills.length) {
    await go(`(()=>{if(sheetOpen)closeSheet();startQuiz(DRILLS[${JSON.stringify(drills[0])}].build(),{drill:${JSON.stringify(drills[0])}});render();WK=[];wikiOpen(WORDS[3].key)})()`);
    await scan(page, `${label} · wiki over a drill`);
  }
  await page.close();
}

/* 3.55: with everything recorded (the files are fake), one item never gets two speaker buttons; and every Arabic word in the
   course's prose opens a card */
async function recorded() {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { delete Object.getPrototypeOf(navigator).serviceWorker; });
  await page.setViewport({ width: 390, height: 800 });
  await page.goto(BASE, { waitUntil: "load" });
  const bad = await page.evaluate(() => {
    const out = [];
    S.done = STEPS.map(s => s.id);
    [...Object.keys(ITEMS), ...TEXTS.flatMap(t => t.items.map(i => i.key))].forEach(k => { AUD[k] = [{ m: "audio/wav", d: "AAAA", src: "local", sp: 1 }]; });
    const same = b => sayNorm((b.dataset.play || b.dataset.sayt || "").replace(/^[LWPTX]:/, ""));
    const scan = where => { const root = document.querySelector("#sheet .sheet") || document.querySelector("#view");
      if (root.querySelector(".spk + .spk")) out.push({ k: "voices", sig: "two speaker buttons side by side", ex: where });
      root.querySelectorAll("[data-sayt]").forEach(b => { if ([...b.parentElement.querySelectorAll("[data-play]")].some(p => same(p) === same(b))) out.push({ k: "voices", sig: "a second speaker for one item", ex: `${where}: ${same(b)}` }); }); };
    for (const s of STEPS) { openStep(s.id); scan("lesson " + s.id); }
    for (const t of TEXTS) { openText(t.id); scan("reading " + t.id); closeSheet(); }
    const cards = [...Object.keys(ITEMS).filter(k => /^[WP]:/.test(k)), ...Object.keys(ROOTM).map(r => "R:" + r), ...C.wiki2.princ.map(t => "Pr:" + t[0])];
    /* 3.64: the cards share one set of made sentences; making it anew for each card took half a second a card */
    wkPage(cards[0]); const shared = WKS;
    for (const k of cards) { WK = []; wikiOpen(k); scan("card " + k); closeSheet(); }
    if (!shared || WKS !== shared) out.push({ k: "slow", sig: "cards make the sentences again instead of sharing them", ex: "wkSpecs" });
    const words = t => String(t || "").split(/[^\u0621-\u0652\u0670]+/).filter(m => m && !/ـ/.test(m) && [...skel(m)].length > 1 && !isPatTok(m));
    const prose = [...FACTS.flatMap(f => [f.en, f.ru]), ...Object.values(FORMS()).flatMap(F => F.n || [])];
    /* not words: a memory phrase, the article, a piece of a root, a shape */
    const SKIP = new Set(["خُصَّ", "ضَغطٍ", "قِظ", "ال"]);
    for (const t of new Set(prose.flatMap(words))) {
      const card = !wkPage("t:" + t).includes("isn't in Jidr");
      if (!card && !SKIP.has(t)) out.push({ k: "deadend", sig: "a word in a fact or root note has no card", ex: t });
      if (card !== wkKnows(t)) out.push({ k: "deadend", sig: "wkKnows disagrees with wkPage", ex: t });
    }
    return out;
  });
  add("everything recorded", bad);
  await page.close();
}
await recorded();

/* 3.57, everything learnt: what is typed can be read in the light and the dark; no two buttons in one row lead to the same card;
   a pattern card always has a drill, and it asks her own words too */
async function learnt(scheme) {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { delete Object.getPrototypeOf(navigator).serviceWorker; });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: scheme }]);
  await page.setViewport({ width: 390, height: 800 });
  await page.goto(BASE, { waitUntil: "load" });
  const bad = await page.evaluate(scheme => {
    const out = [];
    S.done = STEPS.map(s => s.id); S.srs = S.srs || {};
    STEPS.forEach(st => [...st.letters, ...st.W, ...st.P].forEach(it => { S.srs[it.key] = { n: 1, w: 0 }; }));
    const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(x => { const v = x / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
    startQuiz([gM_type(PHRASES.find(p => ansOf(p)) || WORDS.find(w => ansOf(w)), true)].filter(Boolean), { drill: "review" });
    const i = document.querySelector("#l1in");
    if (!i) out.push({ k: "contrast", sig: "no typing box to check", ex: scheme });
    else { const s = getComputedStyle(i), a = lum(s.color), b = lum(s.backgroundColor), r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      if (r < 4.5) out.push({ k: "contrast", sig: "typed letters hard to read", ex: `${scheme}: ${r.toFixed(1)}:1` }); }
    Q = null; render();
    const twins = (box, where) => { const seen = new Map();
      box.querySelectorAll("[data-wk],[data-rootsheet],[data-pat]").forEach(b => { const k = wkNorm(b.dataset.wk || (b.dataset.rootsheet ? "R:" + b.dataset.rootsheet : "Pt:" + b.dataset.pat));
        if (seen.has(k)) out.push({ k: "twolinks", sig: "two buttons to one card", ex: `${where}: ${k}` }); seen.set(k, 1); }); };
    const d = document.createElement("div");
    [...WORDS, ...PHRASES].forEach(it => { d.innerHTML = rpLinks(it); twins(d, "feedback " + it.key); });
    const cards = [...WG().map(g => "G:" + g.id), ...Object.keys(ROOTM).map(r => "R:" + r), ...Object.keys(C.pats).map(p => "Pt:" + p)];
    for (const k of cards) { d.innerHTML = wkPage(k) || ""; d.querySelectorAll(".wkchips").forEach(row => twins(row, "card " + k)); }
    for (const c of Object.keys(C.pats)) { const mine = patWords(c).filter(w => learned(w) && !earOnly(w)); if (mine.length < 2) continue;
      const q = buildPatDrill([c]);
      if (q.length < 3 || !q.some(x => x.item && mine.includes(x.item))) out.push({ k: "drills", sig: "a pattern with learnt words has no drill of them", ex: `${c}: ${q.length} questions` }); }
    return out;
  }, scheme);
  add(`everything learnt, ${scheme}`, bad);
  await page.close();
}
await learnt("light"); await learnt("dark");

/* 3.60 the drill log: after a long run of answers, every card that shows a level has a log, and the log ends at the level the card shows */
async function logged() {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { delete Object.getPrototypeOf(navigator).serviceWorker; });
  await page.goto(BASE, { waitUntil: "load" });
  const bad = await page.evaluate(() => {
    const out = [], say = (sig, ex) => out.push({ k: "log", sig, ex }); S.auto = false;
    STEPS.slice(0, 30).forEach(st => markDone(st));
    for (let s = 0; s < 12; s++) { S.sn++; startQuiz(buildReview(), { drill: "review" });
      for (const q of Q.qs.slice()) { Q.i = Q.qs.indexOf(q); Q.answered = false; if (q.kind === "match") q.items.forEach(w => { grade(w.key, true); clRec(w, "m", true); }); else answer(Math.random() < .85); } }
    Q = null; const last = {}, prev = {};
    S.lg.forEach(([k, r, , , b, a]) => { if (Array.isArray(k)) return; const id = k + "|" + r;
      if (r !== "u" && id in last && last[id] !== b) say("an answer starts from another level than the one before it ended at", id); last[id] = a; });
    Object.keys(last).forEach(id => { const [k, r] = id.split("|"); if (r !== "u" && ITEMS[k] && wayLv(ITEMS[k], r) !== last[id]) say("the log ends at another level than the card shows", id); });
    if (!S.lg.some(e => Array.isArray(e[0]))) say("words used in sentences are missing from the log", "");
    if (S.lk.some(l => !l[0])) say("an answer without its kind of question", "");
    for (const k of ["Tc", "Pr", "Pt", "R", "W", "P", "L"]) { const ks = k === "Tc" ? C.wiki2.topics.map(t => t[0]) : k === "Pr" ? C.wiki2.princ.map(t => t[0]) : k === "Pt" ? Object.keys(C.pats) : k === "R" ? Object.keys(ROOTM) : null;
      (ks ? ks.map(x => k + ":" + x) : Object.keys(ITEMS).filter(x => x.startsWith(k + ":") && learned(ITEMS[x]))).forEach(key => {
        const d = document.createElement("div"); d.innerHTML = wkPage(wkNorm(key)); if (d.querySelector(".lv5w:not(.nl)") && !d.querySelector(".dlog")) say("a level without its log", key);
        d.querySelectorAll(".dlog").forEach(x => { logFill(x); if (!/dl-r/.test(x.innerHTML) || /undefined|null/.test(x.textContent)) say("an empty or broken log", key); }); }); }
    return out;
  });
  add("drill log", bad);
  await page.close();
}
await logged();

const widths = QUICK ? [390] : [360, 390], langs = QUICK ? ["ru"] : ["ru", "both"], states = [0, 14];
for (const w of widths) for (const l of langs) for (const n of states) await session(w, l, n);
await browser.close(); server.close();

/* ---------- report ---------- */
const order = ["error", "slow", "levels", "log", "plain", "voices", "deadend", "contrast", "twolinks", "drills", "tinyar", "tap", "clip", "overflow", "text", "squeeze", "small"];
const all = [...found.values()].sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k) || b.n - a.n);
const problems = all.filter(f => f.k !== "small"), notes = all.filter(f => f.k === "small");
console.log(`Scanned ${screens} screens.`);
for (const f of problems) console.log(`✗ ${f.k.padEnd(8)} ${f.sig}\n    ${f.n}× · e.g. ${f.ex}\n    at ${f.where}`);
if (notes.length) console.log(`\nNotes (not failures): ${notes.length} kinds of small buttons, e.g.\n` + notes.slice(0, 8).map(f => `  · ${f.sig} (${f.n}×) e.g. ${f.ex}`).join("\n"));
if (problems.length) { console.log(`\n${problems.length} kinds of interface problems.`); process.exit(1); }
console.log("✓ no interface problems found");
