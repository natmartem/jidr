// Builds rec-extra.json: the Arabic the app shows that is not a course letter, word, phrase or text line, so the
// recorder can offer it too. Two kinds, each with the lesson that unlocks it:
//   forms  — single words the app makes from course words: البَيت, بَيتُكِ, تَكتُبينَ, root × pattern forms, glossed words.
//            Recorded once, they also let the app play any sentence word by word.
//   sents  — every sentence the mix-and-match tables can build (verbs × people × places…), with its meaning.
// Only correct Arabic is collected: the right option, the prompt, the answer card, tables and sentences.
// Wrong options (misspellings, wrong vowels) and fragments are never listed.
// Run after changing course.js or the sentence tables:
//   PUPPETEER_PATH=…/puppeteer-core.js node tools/rec-list.mjs
import http from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const { default: puppeteer } = await import(process.env.PUPPETEER_PATH || "puppeteer-core");
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2" };
const server = http.createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
  try { const b = await readFile(join(ROOT, p)); res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}/index.html`;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage();
// the drills pick questions at random: a fixed seed makes the list the same on every run, so a check can compare it
await page.evaluateOnNewDocument(() => { let x = 20261207; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; });
await page.goto(url);
const ids = await page.evaluate(() => STEPS.map(s => s.id));
await page.evaluate(d => { localStorage.clear(); localStorage.setItem("jidr-state", JSON.stringify({ ver: 2, done: d, lang: "en", auto: false, lastBackup: Date.now() })); }, ids);
await page.goto(url);
await new Promise(r => setTimeout(r, 500));
const out = await page.evaluate(() => {
  const have = new Set(Object.keys(ITEMS).filter(k => /^[LWPT]:/.test(k)).map(k => sayNorm(k.slice(2))));
  DIA.forEach(d => { have.add(sayNorm(d.sa)); have.add(sayNorm(d.msa)); });
  const haveBare = new Set([...have].map(bareW));
  const ok = t => /[\u0621-\u064A]/.test(t) && !/[\u25CC_\uFF3F=A-Za-z0-9\u2009\u00A0\u200C\u200D]/.test(t) && [...t.replace(/[\u064B-\u0652\u0670\s]/g, "")].length >= 2
    && !t.split(" ").every(w => [...w.replace(/[\u064B-\u0652\u0670]/g, "")].length < 2); // not spaced-out letters
  const forms = new Map(), sents = new Map();
  const add = (raw, si, en, from) => {
    if (/[\u2009\u00A0\u0640]/.test(raw || "")) return; // a pattern drawn with blanks, not a word
    const t = sayNorm(raw); if (!ok(t) || have.has(t)) return;
    if (!/[ً-ْ]/.test(t) && haveBare.has(bareW(t))) return; // an unvowelled copy of something already listed
    const m = /\s/.test(t) ? sents : forms, o = m.get(t);
    if (!o || si < o.si) m.set(t, { si, en: en || (o && o.en) || "", from: from || (o && o.from) || "" });
  };
  const tx = e => { const vb = e.querySelector(".vb"); return vb ? vb.textContent : e.textContent; };
  const top = d => [...d.querySelectorAll(".ar,[lang=ar]")].filter(e => !e.parentElement.closest(".ar,[lang=ar]"));
  const txt = h => { const d = document.createElement("div"); d.innerHTML = h || ""; return top(d).map(tx); };
  const src = it => it ? `${it.ar} · ${it.en}` : "";
  // 1. every sentence the app can build, unlocked by its last word's lesson; its words become forms too
  // the lesson that unlocks a sentence: replay the path lesson by lesson and note where it first appears
  const all = S.done.slice(), first = new Map();
  STEPS.forEach((st, k) => {
    S.done = STEPS.slice(0, k + 1).map(x => x.id); SPECS = null; POOLSTEP = null; setPool();
    specs().forEach(x => { const r = cbRender(x), a = sayNorm(r.ar); if (!first.has(a)) first.set(a, { si: k, en: r.en }); });
  });
  S.done = all; SPECS = null; setPool();
  first.forEach((o, a) => {
    if (a.split(" ").every(t => [...t.replace(/[\u064B-\u0652\u0670]/g, "")].length < 2)) return; // spaced root letters, not a sentence
    add(a, o.si, o.en);
    a.split(" ").forEach(t => add(t, o.si, "", ""));
  });
  // 2. correct Arabic in every kind of drill (questions that show fragments or wrong spellings on purpose are skipped)
  const take = q => {
    const it = q.item, si = it && it.step ? it.step.si : 0, lab = q.label ? q.label[0] : "";
    if (/missing|vowels|spelling|Heavy or light|root letters|pattern|inside/.test(lab)) return;
    const f = src(it);
    txt(q.prompt).concat(txt(q.after)).forEach(t => add(t, si, "", f));
    if (q.opts && q.ans != null) { const o = q.opts.find(o => o.k === q.ans); if (o) txt(o.html).forEach(t => add(t, si, "", f)); }
    if (q.target && q.join !== "") add(q.target, si, "", f);
  };
  for (let r = 0; r < 4; r++) {
    STEPS.forEach(st => buildStepQuiz(st).forEach(take));
    TOPICS.forEach(T => buildTopicDrill(T).forEach(take));
    Object.keys(DRILLS).forEach(k => { try { DRILLS[k].build().forEach(take); } catch (e) {} });
  }
  // 3. word forms in wiki tables: verb persons, root × pattern, my/your forms, plurals, glossed words
  const keys = [...WORDS.map(w => w.key), ...Object.keys(ROOTM).map(r => "R:" + r), ...Object.keys(C.pats).map(p => "Pt:" + p), "A", "L:ى", ...LET.map(l => "L:" + l.c), ...C.wiki2.topics.map(t => "Tc:" + t[0]), ...C.wiki2.princ.map(p => "Pr:" + p[0])];
  const homeSi = k => { const l = STEPS.filter(st => homeKeys(st).includes(k)); return l.length ? l[0].si : 0; }; // a card unlocks with its first lesson
  keys.forEach(k => {
    let h = ""; try { h = wkPage(k); } catch (e) {}
    const it = ITEMS[k], ws = k.startsWith("R:") ? WORDS.filter(w => w.root === k.slice(2)) : k.startsWith("Pt:") ? WORDS.filter(w => w.pat === k.slice(3)) : [],
      T = /^(Tc|Pr):/.test(k);
    /* a root with no course word yet (ع ر ف, س أ ل) goes to the end: 9999 = "roots not in the course yet" */
    const si = it && it.step ? it.step.si : ws.length ? Math.min(...ws.map(w => w.step.si)) : k.startsWith("R:") ? 9999 : T ? homeSi(k) : 0;
    const f = it ? src(it) : k.startsWith("R:") ? "root " + spaced(k.slice(2)) : "";
    const d = document.createElement("div"); d.innerHTML = h;
    top(d).filter(e => e.closest("table") || e.matches(".wkword,.w-ar,.big")).forEach(e => add(tx(e), si, "", f));
  });
  // the words named in the notes on Saudi and Standard pairs (سَودا beside سَوداء)
  { const at = STEPS.findIndex(x => x.id === "g-saudi"); (C.dia || []).forEach(d => (String(d[4] || "").match(/[\u0621-\u0652\u0670]+/g) || []).forEach(t => add(t, at, "", d[0] + " · " + d[2]))); }
  // 4. every word of a root's table, also the verb forms behind a tab that isn't open
  Object.entries(C.forms || {}).forEach(([r, F]) => { const ws = WORDS.filter(w => w.root === r); const si = ws.length ? Math.min(...ws.map(w => w.step.si)) : 9999;
    /* a verb is written as its table writes it (the app looks recordings up by the exact marks) */
    F.w.forEach(x => { const cj = VFORMS.includes(x[0]) ? conjOf(r, x[0]) : null; (cj ? [cjWord(cj[0][3]), cjWord(cj[1][3])] : [x[1]]).forEach(a => add(a, si, x[2], "root " + spaced(r))); }); });
  const by = {};
  const put = (m, kind) => m.forEach((o, ar) => { (by[o.si] = by[o.si] || { forms: [], sents: [] })[kind].push([ar, o.en || o.from || ""]); });
  put(forms, "forms"); put(sents, "sents");
  return { ver: APP_VERSION, lessons: Object.keys(by).map(Number).sort((a, b) => a - b).map(si => ({ si, id: si === 9999 ? "more" : STEPS[si].id, t: si === 9999 ? "Roots not in the course yet" : STEPS[si].t[0], forms: by[si].forms, sents: by[si].sents })) };
});
const nF = out.lessons.reduce((n, l) => n + l.forms.length, 0), nS = out.lessons.reduce((n, l) => n + l.sents.length, 0);
const text = JSON.stringify({ app: "jidr-rec-extra", lessons: out.lessons });
if (process.argv.includes("--check")) {
  // in the GitHub check: fail when the committed list no longer matches the course
  const old = await readFile(join(ROOT, "rec-extra.json"), "utf8").catch(() => "");
  if (old.trim() !== text) { console.log("✗ rec-extra.json is out of date: run node tools/rec-list.mjs and commit it"); process.exitCode = 1; }
  else console.log("✓ rec-extra.json matches the course");
} else await writeFile(join(ROOT, "rec-extra.json"), text);
console.log(`rec-extra.json: ${nF} forms, ${nS} sentences, in ${out.lessons.length} lessons`);
await browser.close(); server.close();
