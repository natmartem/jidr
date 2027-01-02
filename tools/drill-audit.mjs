// Jidr · drill audit: does every kind of question test Arabic, and not test-taking? Run: node tools/drill-audit.mjs
// SPDX-License-Identifier: AGPL-3.0-or-later
// It opens the app in a real browser at three points on the path (14 lessons, 45 lessons, all of them, everything learnt),
// builds every drill many times (Practice, every lesson, every topic, every drill in the list) and reads the guard's counts
// (GUARD in index.html). For each kind of question it reports:
//   rejected  how often the generator made a question that gave itself away (a hard cue: the answer on screen already,
//             the majority of the options, the odd skeleton, looks like / unlike the prompt) and had to try again
//   shown     how many questions of the kind were left
//   soft      for length, number of words, a question mark, script, final vowel: how often the RIGHT option alone stands
//             out on it, against how often a WRONG one does. A kind fails when the right one stands out in 20% of its
//             questions or more and at least twice as often as a wrong one: the learner could learn to spot it.
// Fails (exit 1) on: a soft cue that fails, a kind whose questions are rejected 90% of the time or more, a script error.
// When it fails, fix how the generator picks its options; never loosen the check to pass.
// Needs Chrome (CHROME=/path, default /usr/bin/google-chrome) and puppeteer-core (npm i --no-save puppeteer-core).
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const { default: puppeteer } = await import(process.env.PUPPETEER_PATH || "puppeteer-core");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png",
  ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".txt": "text/plain" };
const server = http.createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([/\\])+/, "");
  if (p.includes("..")) { res.writeHead(403); return res.end(); }
  try { const body = await readFile(join(ROOT, p || "index.html")); res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, r));
const url = `http://localhost:${server.address().port}/index.html`;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"], protocolTimeout: 3400000 });
const problems = [];
const MADE = new Set(); let NAMED = [];

for (const stage of [14, 45, 999]) {
  const page = await browser.newPage();
  const errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto(url, { waitUntil: "networkidle0" });
  await page.evaluate(n => { S.done = STEPS.slice(0, n).map(s => s.id);
    STEPS.slice(0, n).forEach(st => [...st.letters, ...st.W, ...st.P].forEach(it => { grade(it.key, true); grade(it.key, true) })); S.lang = "both"; save(); }, stage);
  await page.reload({ waitUntil: "networkidle0" });
  const r = await page.evaluate(async () => {
    /* 3.45: every column of every row is reached: the typed meanings are loaded, and each learnt item is put on a column in turn */
    try { ANS = await (await fetch("answers.json")).json(); } catch (e) {}
    const cols = ROWCOLS;
    Object.keys(S.srs).forEach((k, i) => { const o = S.cl[k] = {}; Object.keys(cols).forEach(r => { o[r] = [cols[r][i % cols[r].length], 6, 0, "1111"]; }); });
    GUARD.stats = {}; const shown = {}, errors = [];
    const add = q => { if (q && q.label) shown[q.label[0]] = (shown[q.label[0]] || 0) + 1; };
    const run = (f, w) => { try { (f() || []).forEach(add); } catch (e) { errors.push(w + ": " + e.message); } };
    for (let i = 0; i < 25; i++) run(() => buildReview(), "Practice");
    STEPS.filter(isDone).forEach(st => { for (let i = 0; i < 2; i++) run(() => buildStepQuiz(st), "lesson " + st.id); });
    Object.keys(DRILLS).forEach(k => { for (let i = 0; i < 4; i++) run(() => DRILLS[k].ok() ? DRILLS[k].build() : [], "drill " + k); });
    (TOPICS || []).forEach(T => run(() => buildTopicDrill(T), "topic " + T.id));
    /* 3.46–3.48: made sentences make sense: no "then" or "when?" with like / want / live / know / speak, no vehicle after walking
       or to a room, the joined halves in one tense */
    { SPECS = null; const sp = specs(), bad = [];
      sp.forEach(x => { if (x.qx && isState(x.v)) bad.push("when/who + " + x.v.en);
        if (x.t === "K" && x.cj === "ثُمَّ" && (isState(x.a.v) || isState(x.b.v))) bad.push("then + " + x.a.v.en + "/" + x.b.v.en);
        if (x.t === "K" && !!x.a.past !== !!x.b.past) bad.push("joined halves in two tenses");
        /* 3.65: only plain statements are joined: “why does she…?, but…” and “I fix it, but I have to fix…” came out of halves with why / when or a modal */
        if (x.t === "K" && [x.a, x.b].some(h => h.q || h.qx || h.md || h.fut || h.lam)) bad.push("a joined half that is not a plain statement: " + cbRender(x).en);
        if (x.md && x.t === "V" && (isState(x.v) || (!x.md.f && x.p === 4) || x.past || x.neg || x.q)) bad.push("modal + " + x.v.en + " p" + x.p);
        if (x.md && x.t === "V") { const r = cbRender(x), i = r.parts.indexOf("أَن"); if (i < 0 || !/(َ|وا|ى|ا)$/.test(r.parts[i + 1]) && !x.sbad) bad.push("verb after أَن not in its -a form: " + r.ar); }
        if (x.by && (/^walk/.test(x.v.en) || cb().BYNOT.includes(x.c.x.ar))) bad.push("by " + x.by.en + " + " + x.v.en + " " + x.c.x.ar); });
      [...new Set(bad)].slice(0, 5).forEach(b => errors.push("sentence sense: " + b)); }
    /* 3.50 practice picker: a session of three Review batches mixes many kinds and never asks the same kind twice in a row */
    { const sess = []; Q = { endless: true, qs: [], i: 0 }; for (let b = 0; b < 3; b++) { try { const qs = buildReview(); Q.qs.push(...qs); sess.push(...qs); } catch (e) {} } Q = null;
      const kinds = new Set(sess.map(q => q.label[0])).size, twice = sess.filter((q, i) => i && sess[i - 1].label[0] === q.label[0] && q.kind !== "match").length;
      if (STEPS.filter(isDone).length >= 20 && kinds < 8) errors.push(`Practice session: only ${kinds} kinds of question in three batches`);
      if (twice > 2) errors.push(`Practice session: the same kind twice in a row ${twice} times`); }
    /* 3.61: an answer refreshes the memory it was picked for. Every way of every learnt item has a question, at every column, that tests that very way;
       and with every answer right over 12 sessions no item keeps coming back (before, a letter came 40 times: it was picked for a memory no question touched) */
    { const keep = JSON.stringify(S), none = new Set(), other = new Set(); setPool();
      learnedItems().forEach(it => fxAvail(it).forEach(w => ROWCOLS[w].forEach(c => { S.cl[it.key][w] = [c, 6, 0, "1111"];
        let q = null; for (let i = 0; i < 12 && !q; i++) q = genRow(it, w); if (!q) none.add(w + " " + it.key); else if (!q.lsp && rowOf(q) !== w) other.add(`${w} ${it.key}: ${q.label[0]}`); })));
      [...none].slice(0, 5).forEach(x => errors.push("a way no question can ask: " + x)); [...other].slice(0, 5).forEach(x => errors.push("a question that refreshes another way than it was picked for: " + x));
      S = JSON.parse(keep); const n = {}; S.auto = false;
      for (let s = 0; s < 12; s++) { S.sn++; startQuiz(buildReview(), { drill: "review" });
        Q.qs.slice().forEach((q, i) => { Q.i = i; Q.answered = false; if (q.kind === "match") return q.items.forEach(w => { lsRec(w, true); grade(w.key, true); fxRec(w, "m", 2); });
          if (!q.gen && q.item) n[q.item.key] = (n[q.item.key] || 0) + 1; answer(true); }); }
      Object.entries(n).filter(x => x[1] > 7).slice(0, 5).forEach(([k, c]) => errors.push(`${k} was asked ${c} times in 12 sessions, always answered right`));
      Q = null; S = JSON.parse(keep); }
    /* 3.45.1 (note 1): a question about a Saudi item says so (the guard adds the tag; this catches a kind built around it) */
    const qs = []; for (let i = 0; i < 10; i++) try { qs.push(...buildReview()); } catch (e) {}
    qs.filter(q => q.item && isSa(q.item) && !/Saudi|dtag sa/.test(q.label[0] + (q.prompt || ""))).slice(0, 3).forEach(q => errors.push(`Saudi item without the Saudi tag: ${q.label[0]} · ${q.item.ar}`));
    /* 3.45.1 (notes 6-7): every word a drill can show opens its own word card and sits on its root card */
    WORDS.concat(GBANK).forEach(w => { const h = wkPage(wkNorm(w.key));
      if (/isn't in Jidr's word list/.test(h) || !/wkhead/.test(h)) errors.push(`no word card: ${w.key}`);
      else if (w.root && ROOTM[w.root] && ![wkPage(wkNorm("R:" + w.root))].some(h => h.includes(w.ar) || h.includes(`data-wk="${w.key}"`))) errors.push(`not on its root card: ${w.key}`); });
    /* every word of a made sentence can be tapped: it opens a word, a phrase or a form, never "not in the list" */
    { const toks = new Set(); specs().forEach(x => cbRender(x).ar.replace(/[؟،.!]/g, "").split(/\s+/).forEach(t => t && toks.add(t)));
      const phr = new Set(PHRASES.map(p => bareW(p.ar.replace(/[؟،.!?,:]/g, ""))));
      [...toks].filter(t => !(ITEMS["W:" + t] || gbOf(t) || colFem(t) || ppOf(t) || peelTok(t) || kinOf(t) || glossOf(t) || phr.has(bareW(t)) || [...skel(t)].length === 1)).slice(0, 8).forEach(t => errors.push(`a word in a made sentence has no page: ${t}`));
      /* people: women and men hold every job */
      const J = specs().filter(x => x.t === "J"), f = J.filter(x => x.h.g === "f").length;
      if (J.length > 40 && (f < J.length * 0.35 || f > J.length * 0.65)) errors.push(`job sentences: ${f} of ${J.length} are about women`); }
    /* 3.45.1 (note 5): a closed-set card shows every member with at least three examples */
    for (const id of ["front", "ends"]) { const d = document.createElement("div"); d.innerHTML = wkPage("Pr:" + id);
      [...d.querySelectorAll(".setrow")].forEach(r => { const n = r.querySelectorAll(".wkw").length; if (n < 3) errors.push(`Pr:${id}: “${r.querySelector(".ar").textContent}” has ${n} examples`); }); }
    /* numbers in use without recordings too (typing the number is the kind asked then) */
    learnedItems().filter(it => it.type === "W" && numV(it.ar) > 0).forEach(it => { for (let i = 0; i < 4; i++) run(() => [numFor(it)], "numbers " + it.key); });
    /* 3.49: the same builders once more as if every item had a recording, so the kinds that need audio are asked too */
    { const had = new Set(Object.keys(AUD)); Object.keys(ITEMS).forEach(k => { if (!AUD[k]) AUD[k] = ["x"]; });
      for (let i = 0; i < 10; i++) run(() => buildReview(), "Practice (audio)");
      STEPS.filter(isDone).forEach(st => run(() => buildStepQuiz(st), "lesson (audio) " + st.id));
      Object.keys(DRILLS).forEach(k => { for (let i = 0; i < 3; i++) run(() => DRILLS[k].ok() ? DRILLS[k].build() : [], "drill (audio) " + k); });
      /* every cell of the ladder for every learnt item, and numbers in use, so rare kinds are reached on purpose */
      learnedItems().forEach(it => { Object.keys(RG[it.type] || {}).forEach(row => (ROWCOLS[row] || []).forEach(c => { S.cl[it.key] = S.cl[it.key] || {}; S.cl[it.key][row] = [c, 6, 0, "1111"]; run(() => [genRow(it, row, c)], "cell " + it.key + " " + row + c); }));
        if (it.type === "W" && numV(it.ar) > 0) for (let i = 0; i < 4; i++) run(() => [numFor(it)], "numbers " + it.key); });
      Object.keys(AUD).forEach(k => { if (!had.has(k)) delete AUD[k]; }); }
    /* 3.49: tables keyed by a question's label name only kinds that still exist (a removed drill leaves no label behind) */
    { const made = new Set(Object.keys(shown).concat(Object.keys(GUARD.stats || {})));
      const named = [...GUARD_EXEMPT.looks, ...GUARD_EXEMPT.final, ...SKILLS.flatMap(s => s[3]), ...Object.keys(GLBL), ...SPOT_LBL, ...K_MEAN, ...K_SPELL, ...K_TYPED];
      window.__named = [...new Set(named)]; window.__made = [...made]; }
    return { stats: GUARD.stats, shown, errors, named: window.__named, made: window.__made };
  });
  const name = stage === 999 ? "all lessons" : `${stage} lessons`;
  console.log(`\n== ${name}`);
  r.errors.forEach(e => problems.push(`${name}: script error in ${e}`));
  (r.made || []).forEach(l => MADE.add(l)); NAMED = r.named || NAMED;
  errs.forEach(e => problems.push(`${name}: page error ${e}`));
  Object.entries(r.stats).sort((a, b) => b[1].bad / b[1].n - a[1].bad / a[1].n).forEach(([label, s]) => {
    const rej = s.bad / s.n, soft = [];
    Object.entries(s.soft).forEach(([d, [right, wrong, n]]) => {
      if (n < 15) return; const a = right / n, b = wrong / n;
      if (a >= .2 && a >= 2 * b) { soft.push(`${d} ${Math.round(100 * a)}% vs ${Math.round(100 * b)}%`); problems.push(`${name}: “${label}”: the right option alone stands out on ${d} in ${Math.round(100 * a)}% of questions (a wrong one in ${Math.round(100 * b)}%)`); }
    });
    if (rej >= .9 && s.n >= 10) problems.push(`${name}: “${label}”: ${Math.round(100 * rej)}% of its questions gave themselves away (${JSON.stringify(s.cues)}): fix how it picks its options`);
    console.log(`${String(Math.round(100 * rej)).padStart(3)}% rejected · ${String(r.shown[label] || 0).padStart(4)} shown · ${label}${Object.keys(s.cues).length ? "  " + JSON.stringify(s.cues) : ""}${soft.length ? "  ⚠ " + soft.join(", ") : ""}`);
  });
  await page.close();
}
await browser.close(); server.close();
/* 3.49: a label named in a table (guard exemptions, skills, principles, facets) that no drill produces any more is a leftover */
/* every kind of question asked is listed in tools/drilling.json (a new kind is added there on purpose) */
{ const kinds = new Set(JSON.parse(await readFile(join(ROOT, "tools/drilling.json"), "utf8")).kinds);
  if (process.env.LIST_KINDS) console.log("KINDS " + JSON.stringify([...MADE].sort()));
  [...MADE].filter(l => !kinds.has(l)).forEach(l => problems.push(`“${l}” is asked but not listed in tools/drilling.json: add it there and to the drilling guide, on purpose`)); }
NAMED.filter(l => !MADE.has(l)).forEach(l => problems.push(`“${l}” is named in a label table, but no drill asks it any more: take it out`));
if (problems.length) { console.error(`\n✗ ${problems.length} problem${problems.length > 1 ? "s" : ""}:\n` + problems.map(p => "  - " + p).join("\n")); process.exit(1); }
console.log("\n✓ no kind of question gives its answer away");
