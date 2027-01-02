// Jidr · checks that catch a slip before it blanks the app. Run: node tools/check.mjs   (also runs on GitHub for every push)
// SPDX-License-Identifier: AGPL-3.0-or-later
// 1. Every script parses: course.js, sw.js and each inline <script> in index.html and record.html.
//    One stray quote inside a string stops the whole app from starting, so this is the main check.
// 2. course.js loads and its keys hold together: unique step ids, texts after a real step, Saudi pairs on real items.
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = f => readFileSync(new URL(f, root), "utf8");
const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);

function parse(code, where) {
  try { new vm.Script(code, { filename: where }); return true; }
  catch (e) { err(where, `${e.name}: ${e.message}`); return false; }
}

for (const f of ["index.html", "record.html"]) {
  const html = read(f);
  const scripts = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)].filter(m => !/\bsrc=/.test(m[1] || ""));
  if (!scripts.length) err(f, "no inline script found");
  scripts.forEach((m, i) => {
    const line = html.slice(0, m.index).split("\n").length;
    parse(m[2], `${f} script ${i + 1} (from line ${line})`);
  });
}
parse(read("sw.js"), "sw.js");

let C = null;
if (parse(read("course.js"), "course.js")) {
  const ctx = { window: {} };
  try { vm.runInNewContext(read("course.js"), ctx); C = ctx.window.COURSE; }
  catch (e) { err("course.js", `fails when run: ${e.message}`); }
  if (!C) err("course.js", "window.COURSE is not set");
}

if (C) {
  const ids = new Set();
  (C.steps || []).forEach((s, i) => {
    if (!s.id) err(`step ${i + 1}`, "has no id");
    else if (ids.has(s.id)) err(`step ${s.id}`, "duplicate id");
    else ids.add(s.id);
    for (const [kind, list, n] of [["word", s.words, 4], ["phrase", s.phrases, 4]])
      (list || []).forEach((w, j) => { if (!Array.isArray(w) || w.length < n || !w[0] || !w[2]) err(`step ${s.id} ${kind} ${j + 1}`, "needs Arabic, transliteration, English and Russian"); });
  });
  /* 3.63: a word is written out in one lesson only; a later lesson that wants it lists it in again */
  { const at = {}; (C.steps || []).forEach((s, i) => { (s.words || []).forEach(w => { if (w[0] in at) err(`step ${s.id}`, `writes out “${w[0]}” again: list it in again`); else at[w[0]] = i; });
      (s.again || "").split(" ").filter(Boolean).forEach(a => { if (!(a in at) || at[a] === i) err(`step ${s.id} again`, `“${a}” is not a word of an earlier lesson`); }); }); }
  const arabic = new Set();
  (C.steps || []).forEach(s => { (s.words || []).forEach(w => arabic.add(w[0])); (s.phrases || []).forEach(p => arabic.add(p[0])); });
  (C.texts || []).forEach((t, i) => {
    const where = `text ${t.id || i + 1}`;
    if (!ids.has(t.after)) err(where, `comes after “${t.after}”, which is not a step id`);
    if (!Array.isArray(t.t) || t.t.length !== 2) err(where, "title needs English and Russian");
    (t.lines || []).forEach((l, j) => { if (!l[0] || !l[2]) err(`${where} line ${j + 1}`, "needs Arabic and English"); arabic.add(l[0]); });
  });
  (C.dia || []).forEach((d, i) => { if (!arabic.has(d[0])) err(`Saudi pair ${i + 1} (${d[0]})`, "the Saudi side is not a word, phrase or text line of the course"); });
  /* wiki data keyed by course words: nouns (gender, plural), masculine/feminine twins, same-meaning notes */
  const words = new Set(); (C.steps || []).forEach(s => (s.words || []).forEach(w => words.add(w[0])));
  Object.entries(C.nouns || {}).forEach(([k, v]) => { if (!words.has(k)) err(`nouns “${k}”`, "is not a course word"); if (!Array.isArray(v) || !["m", "f", "mf"].includes(v[0]) || v.length < 4) err(`nouns “${k}”`, "needs [m|f|mf, plural, EN, RU]"); });
  (C.gtwins || []).forEach((p, i) => p.forEach(k => { if (!words.has(k)) err(`gender twin ${i + 1} (${k})`, "is not a course word"); }));
  /* 3.15: collective nouns, wiki-only person tables, words met only inside phrases, and every concept's examples */
  Object.entries(C.coll || {}).forEach(([k, v]) => { if (!words.has(k)) err(`coll “${k}”`, "is not a course word"); if (!Array.isArray(v) || !v[0] || !v[1] || !v[2]) err(`coll “${k}”`, "needs [one of them, EN, RU]"); });
  (C.conj || []).forEach((r, i) => { if (!words.has(r[0])) err(`conj ${i + 1} (${r[0]})`, "is not a course word"); if (!Array.isArray(r[1]) || r[1].length !== 4 || !Array.isArray(r[4]) || r[4].length !== 4) err(`conj ${i + 1}`, "needs four forms and four Russian forms"); });
  Object.entries(C.gloss || {}).forEach(([k, v]) => { if (!Array.isArray(v) || !v[0] || !v[1]) err(`gloss “${k}”`, "needs [EN, RU]"); });
  const gids = new Set();
  ((C.wiki && C.wiki.grammar) || []).forEach(g => { if (gids.has(g[0])) err(`concept ${g[0]}`, "duplicate id"); gids.add(g[0]);
    g[6].split("|").filter(Boolean).forEach(a => { if (!arabic.has(a)) err(`concept ${g[0]}`, `example “${a}” is not a word or phrase of the course`); });
    g[3].split(" ").filter(Boolean).forEach(id => { if (!ids.has(id)) err(`concept ${g[0]}`, `taught in “${id}”, which is not a step id`); }); });
  /* 3.19: a lesson that teaches a concept names it (g), and the concept exists; a concept lesson has no words of its own */
  { const gids = new Set(((C.wiki && C.wiki.grammar) || []).map(g => g[0])), seen = new Set();
    (C.steps || []).forEach(s => {
      if (s.kind === "concept" && !s.g) err(`step ${s.id}`, "is a concept lesson without a concept (g)");
      if (s.g && !gids.has(s.g)) err(`step ${s.id}`, `teaches the unknown concept “${s.g}”`);
      if (s.g && seen.has(s.g)) err(`step ${s.id}`, `is a second lesson for the concept “${s.g}”`);
      if (s.g) seen.add(s.g);
      if (s.kind === "concept" && ((s.words || []).length || (s.phrases || []).length)) err(`step ${s.id}`, "is a concept lesson with its own words; put them in a topic");
      if (!(s.words || []).length && !(s.phrases || []).length && s.kind !== "concept" && !(s.recap || []).length) err(`step ${s.id}`, "has nothing to learn");
    }); }
  /* 3.20 topics: every lesson in exactly one topic, each topic of a known type, every home names a topic and a course word or phrase */
  { const tps = C.topics || [], ids = new Set(tps.map(t => t[0])), sids = (C.steps || []).map(s => s.id), seen = {};
    tps.forEach(t => { if (!["vocab", "rule", "script"].includes(t[1])) err(`topic ${t[0]}`, `has an unknown type “${t[1]}”`);
      t[4].split(" ").forEach(id => { if (!sids.includes(id)) err(`topic ${t[0]}`, `lists the unknown lesson ${id}`); if (seen[id]) err(`lesson ${id}`, `is in two topics, ${seen[id]} and ${t[0]}`); seen[id] = t[0]; }); });
    if (tps.length) sids.forEach(id => { if (!seen[id]) err(`lesson ${id}`, "is in no topic"); });
    const have = new Set((C.steps || []).flatMap(s => (s.words || []).concat(s.phrases || []).map(x => x[0])));
    Object.entries(C.home || {}).forEach(([a, t]) => { if (!ids.has(t)) err(`home of ${a}`, `is the unknown topic ${t}`); if (!have.has(a)) err(`home ${a}`, "is not a course word or phrase"); });
    Object.entries(C.also || {}).forEach(([a, t]) => { const T = tps.find(x => x[0] === t); if (!T) err(`also of ${a}`, `is the unknown topic ${t}`); else if (T[1] !== "vocab") err(`also of ${a}`, `${t} is not a vocabulary topic`); if (!have.has(a)) err(`also ${a}`, "is not a course word"); }); }
  /* a step's recap table (all the time words in one place) lists course words (or, in a | group, course phrases), and covers the step's own words */
  (C.steps || []).forEach(s => { if (!s.recap) return; const r = new Set();
    s.recap.forEach((g, j) => { if (!Array.isArray(g) || !g[0] || !g[1] || !g[2]) err(`step ${s.id} recap ${j + 1}`, "needs [EN, RU, words]"); else { const ph = g[2].includes("|"); g[2].split(ph ? "|" : " ").filter(Boolean).forEach(a => { r.add(a); if (ph ? !arabic.has(a) : !words.has(a)) err(`step ${s.id} recap`, `“${a}” is not a course ${ph ? "phrase" : "word"}`); }); } });
    (s.words || []).forEach(w => { if (!r.has(w[0])) err(`step ${s.id} recap`, `leaves out the step's own word “${w[0]}”`); }); });
  /* Saudi pair themes: each theme id named on a pair must be listed in diaThemes */
  { const th = new Set((C.diaThemes || []).map(t => t[0])); (C.dia || []).forEach((d, i) => { if (d[6] && !th.has(d[6])) err(`Saudi pair ${i + 1} (${d[0]})`, `theme “${d[6]}” is not in diaThemes`); }); }
  (C.syn || []).forEach((p, i) => { [p[0], p[1]].forEach(k => { if (!words.has(k)) err(`same-meaning note ${i + 1} (${k})`, "is not a course word"); }); if (!p[2] || !p[3]) err(`same-meaning note ${i + 1}`, "needs English and Russian"); });
  /* 3.36 the combination principle: everything learnt is reused in as many sensible combinations as possible. Every course word is
     either in a combination table (combo.*) or listed in combo.coverage: "never" with the reason, or "next", the backlog.
     The backlog may only shrink: a new lesson wires its words into the tables, or lists them as never with a reason. */
  { const X = C.combo || {}, used = new Set(), add = a => a && String(a).split("+").forEach(x => used.add(x));
    (X.verbs || []).forEach(r => add(r[0])); (X.places || []).concat(X.countries || []).forEach(r => add(r[0])); (X.food || []).forEach(r => add(r[0])); (X.things || []).forEach(r => add(r[0]));
    (X.adjs || []).forEach(r => add(r[0])); (X.people || []).forEach(r => add(r[1])); (X.objPeople || []).forEach(r => add(r[1])); (X.body || []).forEach(r => add(r[0]));
    (X.langs || []).forEach(r => add(r[0])); (X.when || []).forEach(r => add(r[1])); (X.open || []).forEach(add);
    if (X.sa) { Object.values(X.sa).forEach(k => k && k.w && add(k.w)); (X.sa.when || []).forEach(t => add(t[0])); }
    if (X.where) { (X.where.preps || []).forEach(r => add(r[4] || r[0])); (X.where.rules || []).forEach(r => [r[0], r[2]].forEach(l => l.split(" ").forEach(add))); ((X.where.sides || {}).on || []).forEach(r => add(r[4])); add("هُنا"); }
    if (X.there) { add("فيه"); (X.there.std || []).concat(X.there.sa || []).forEach(r => add(r[0])); }
    if (X.have) { add(X.have.w); (X.have.x || []).forEach(r => add(r[0])); }
    (X.adv || []).forEach(r => add(r[0])); (X.jobs || []).forEach(r => add(r[0])); (X.join || []).forEach(r => add(r[0])); (X.by || []).forEach(r => add(r[1])); (X.modal || []).forEach(r => add(r[0])); if (X.modal) add("أَن"); if (X.sa) (X.sa.mod || []).forEach(r => add(r[0]));
    Object.keys(X.ruInf || {}).forEach(k => { if (!(X.verbs || []).some(r => r[0] === k)) err(`combo.ruInf ${k}`, "is not a combo verb"); });
    /* little words the engine itself puts into sentences */
    ["في","إِلى","لا","هَل","أَينَ","ماذا","مَتى","مَن","هٰذا","هٰذِهِ","مَعَ","أَمس","رِسالة","هُم","نَحنُ","هُوَ","هِيَ","أَنا","أَنتَ","أَنتِ",
     "مِن","كانَ","لَيسَ","لَم","لَن","سَوفَ","لِماذا","أَظُنُّ","أَنَّ","ذٰلِكَ","تِلكَ","هُناكَ"].forEach(add);
    (X.soon || []).forEach(r => add(r[0]));
    Object.keys(X.fut || {}).concat(X.jus || []).forEach(k => { if (!(X.verbs || []).some(r => r[0] === k)) err(`combo.fut / jus ${k}`, "is not a combo verb"); });
    Object.entries(X.fut || {}).forEach(([k, f]) => { if (!f.c || (f.ru || []).length !== 5) err(`combo.fut ${k}`, "needs c and five Russian forms"); });
    Object.keys(X.past || {}).forEach(k => { if (!(X.verbs || []).some(r => r[0] === k)) err(`combo.past ${k}`, "is not a combo verb"); });
    Object.keys(X.they || {}).forEach(k => { if (!(X.verbs || []).some(r => r[0] === k)) err(`combo.they ${k}`, "is not a combo verb"); });
    (X.jobs || []).forEach(r => { if (!r[3] || !/ة$/.test(r[3]) || !r[4]) err(`combo job ${r[0]}`, "has no she-form: any person can have any job"); });
    (X.verbs || []).forEach(r => { if (!(X.they || {})[r[0]]) err(`combo verb ${r[0]}`, "has no they-form in combo.they"); });
    /* 3.59: a country row is complete (every Russian case it is said in), and the map says each pair one way only */
    (X.countries || []).forEach(r => { if (r.length < 7 || r.slice(0, 5).some(x => !x)) err(`combo.countries ${r[0]}`, "needs [arabic, EN, RU where, RU to, RU genitive, gender, RU gender]"); if (!arabic.has(r[0])) err(`combo.countries ${r[0]}`, "is not a course word or phrase"); });
    { const opp = { "شَمالَ": "جَنوبَ", "جَنوبَ": "شَمالَ", "شَرقَ": "غَربَ", "غَربَ": "شَرقَ" }, seen = {};
      ((X.where || {}).rules || []).filter(r => opp[r[1]]).forEach(r => r[0].split(" ").forEach(a => r[2].split(" ").forEach(b => { const k = [a, b].sort().join("|"), side = a < b ? r[1] : opp[r[1]];
        if (seen[k] && seen[k] !== side) err(`map ${a} ${r[1]} ${b}`, "contradicts another line of combo.where.rules"); seen[k] = side; }))); }
    const listed = {}; let next = 0;
    (X.coverage || []).forEach((g, i) => { if (!["never", "next"].includes(g[0]) || !g[1] || !Array.isArray(g[2])) { err(`combo.coverage ${i + 1}`, "needs [never|next, reason or kind of sentence, words]"); return; }
      g[2].forEach(w => { if (!words.has(w)) err(`combo.coverage “${w}”`, "is not a course word");
        if (listed[w]) err(`combo.coverage “${w}”`, "is listed twice"); listed[w] = g[0];
        if (used.has(w)) err(`combo.coverage “${w}”`, `is combined now: take it out of the ${g[0] === "next" ? "backlog" : "never list"}`);
        if (g[0] === "next") next++; }); });
    words.forEach(w => { if (!used.has(w) && !listed[w]) err(`word “${w}”`, "is in no combination and not in combo.coverage: wire it into combo, or list it as never with a reason"); });
    const BACKLOG_MAX = 135; /* 3.65 (was 212 at 3.36); lower this as the backlog is wired in, never raise it */
    if (next > BACKLOG_MAX) err("combo.coverage", `the backlog has ${next} words, more than ${BACKLOG_MAX}: wire the new words in instead of adding them to the backlog`);
    else console.log(`· combinations: ${used.size} words combined, ${next} in the backlog, ${Object.values(listed).filter(x => x === "never").length} never`); }
  /* 3.40 guess bank: real words NOT on the path, each a known root in a known shape, every root letter in the word */
  { const strip = a => String(a).replace(/[\u064B-\u0652\u0670ـ]/g, ""), onPath = new Set([...words].map(strip)), seenG = new Set();
    (C.guess || []).forEach(g => { const w = `guess “${g[0]}”`;
      if (!Array.isArray(g) || g.length !== 5 || g.some(x => typeof x !== "string" || !x)) { err(w, "needs [arabic, EN, RU, root, pattern code]"); return; }
      if (!(C.pats || {})[g[4]]) err(w, `has the unknown pattern ${g[4]}`);
      if (!(C.steps || []).some(s => (s.words || []).some(x => x[4] === g[3]))) err(w, `its root ${g[3]} is on no path word, so it can never be guessed`);
      const hz = a => a.replace(/[أإآؤئء]/g, "ء"), sk = hz(strip(g[0])), rt = [...hz(g[3])]; let i = 0; for (const c of sk) if (c === rt[i]) i++;
      if (i < [...g[3]].length && !/[ويء]/.test(g[3])) err(w, `does not hold its root ${g[3]} in order`);
      if (onPath.has(strip(g[0]))) err(w, "is a path word: take it out of the bank");
      if (seenG.has(strip(g[0]))) err(w, "is in the bank twice"); seenG.add(strip(g[0])); });
    console.log(`· guess bank: ${(C.guess || []).length} words`); }
  /* 3.55: a meaning is plain English or Russian: a drill shows it, so Arabic in it gives the answer away (examples go in eg) */
  { const AR = /[\u0621-\u064A]/;
    (C.steps || []).forEach(s => (s.words || []).forEach(x => { if (AR.test(x[2] + x[3])) err(`word “${x[0]}”`, "has Arabic in its meaning"); }));
    (C.guess || []).forEach(g => { if (AR.test(g[1] + g[2])) err(`guess “${g[0]}”`, "has Arabic in its meaning"); });
    const seenK = new Set();
    (C.kin || []).forEach(k => { const w = `kin “${k[0]}”`;
      if (k.length < 3 || !k[0] || !k[1] || !k[2]) err(w, "needs [arabic, EN, RU, root, pattern, f]");
      if (k[4] && !(C.pats || {})[k[4]]) err(w, `has the unknown pattern ${k[4]}`);
      if (seenK.has(k[0])) err(w, "is in kin twice"); seenK.add(k[0]);
      if (words.has(k[0])) err(w, "is taught by a lesson now: take it out of kin"); });
    /* 3.62: a word with a root card links to it, whether a lesson, a phrase or nothing teaches it */
    const rootsUsed = new Set((C.steps || []).flatMap(s => (s.words || []).map(x => x[4])).filter(Boolean));
    Object.entries(C.gloss || {}).forEach(([k, g]) => { if (g[2] && !(C.roots || {})[g[2]] && !rootsUsed.has(g[2])) err(`gloss “${k}”`, `has the unknown root ${g[2]}`); if (g[3] && !(C.pats || {})[g[3]]) err(`gloss “${k}”`, `has the unknown pattern ${g[3]}`); });
    const linked = (C.kin || []).filter(k => rootsUsed.has(k[3]) && k[5] !== "f").length;
    console.log(`· root cards: ${linked} words no lesson teaches yet, on the cards of ${rootsUsed.size} roots`); }
  /* 3.41.0 wiki overhaul: the card tree. Every lesson links up to one card, or two, and each id names a real card;
     every word has one parent (a topic or a closed family); every word's pattern tag is a known shape. */
  { const W = C.wiki2 || {}, T = new Set((W.topics || []).map(t => "T:" + t[0])), P = new Set((W.princ || []).map(t => "Pr:" + t[0]));
    const real = c => c === "A" || T.has(c) || P.has(c) || (c.startsWith("P:") && (C.pats || {})[c.slice(2)]) || (c.startsWith("R:") && (C.roots || {})[c.slice(2)])
      || (c.startsWith("L:") && (C.letters || []).some(l => l[0] === c.slice(2)));
    (C.steps || []).filter(s => !/^t\d/.test(s.id)).forEach(s => { const h = (W.lessonHome || {})[s.id];
      if (!Array.isArray(h) || h.length < 1 || h.length > 2) err(`lesson ${s.id}`, "needs one home card, or two, in wiki2.lessonHome");
      else h.forEach(c => { if (!real(c)) err(`lesson ${s.id}`, `links to the unknown card ${c}`); }); });
    Object.keys(W.lessonHome || {}).forEach(id => { if (!(C.steps || []).some(s => s.id === id)) err("wiki2.lessonHome", `names the unknown lesson ${id}`); });
    const parents = new Set([...(W.topics || []).map(t => t[0]), "pronouns", "this", "preps"]), seenW = new Set();
    (C.steps || []).forEach(s => (s.words || []).forEach(w => { if (seenW.has(w[0])) return; seenW.add(w[0]);
      const p = (W.wordParent || {})[w[0]]; if (!p) err(`word ${w[0]}`, "has no parent in wiki2.wordParent"); else if (!parents.has(p)) err(`word ${w[0]}`, `has the unknown parent ${p}`);
      if (w[5] && !(C.pats || {})[w[5]]) err(`word ${w[0]}`, `has the unknown pattern ${w[5]}`); }));
    Object.keys(W.notes || {}).forEach(c => { if (!real(c)) err("wiki2.notes", `names the unknown card ${c}`);
      (W.notes[c] || []).forEach((n, i) => { if (!Array.isArray(n) || !n[0] || !n[1]) err(`wiki2.notes ${c} #${i + 1}`, "needs English and Russian"); }); });
    /* 3.58: a topic card groups its words by meaning: every word of a topic is in exactly one group, or is a form listed on its own word's card */
    const inG = {}, isTopic = p => (W.topics || []).some(t => t[0] === p);
    Object.entries(W.formOf || {}).forEach(([f, b]) => { if (!seenW.has(f) || !seenW.has(b) || (W.formOf || {})[b]) err(`wiki2.formOf ${f}`, "needs two lesson words, and the second may not be a form itself"); });
    Object.entries(W.groups || {}).forEach(([t, gs]) => { if (!isTopic(t)) err("wiki2.groups", `names the unknown topic ${t}`);
      gs.forEach(g => { if (g.length !== 3 || !g[0] || !g[1]) err(`wiki2.groups ${t}`, "a group needs English, Russian and words");
        if (/saudi|саудов/i.test(g[0] + g[1])) err(`wiki2.groups ${t}`, "Saudi is a column, never a group");
        g[2].split(" ").forEach(w => { if (inG[w]) err(`word ${w}`, "is in two topic groups"); inG[w] = t;
          if ((W.wordParent || {})[w] !== t) err(`word ${w}`, `is grouped under ${t}, but its parent is ${(W.wordParent || {})[w]}`); }); }); });
    seenW.forEach(w => { if (isTopic((W.wordParent || {})[w]) && !inG[w] && !(W.formOf || {})[w]) err(`word ${w}`, "is in no group of its topic card (wiki2.groups)");
      if (inG[w] && (W.formOf || {})[w]) err(`word ${w}`, "is a form of another word: it can't also be in a topic group"); });
    console.log(`· wiki tree: ${Object.keys(W.lessonHome || {}).length} lessons with a home card, ${seenW.size} words with a parent`); }
}

// 3.44 (G14): no dates in scheduling or scoring. The clock is the answer count (S.ac); today() may appear only where old day
// stamps are converted once (fxSeed, clockMig) and for the English-audio cache, which is not scheduling.
/* 3.57: a colour variable that was never defined falls back to its default (white) in every look: the typing box was white on white */
{ const html = read("index.html"), def = new Set([...html.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
  for (const v of new Set([...html.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]))) if (!def.has(v)) err("index.html", `var(${v}) is used but never defined`); }
{ const app = read("index.html"), ok = new Set(["fxSeed", "clockMig", "warmEn"]);
  const fnAt = i => { const m = [...app.slice(0, i).matchAll(/function (\w+)\(/g)].pop(); return m ? m[1] : ""; };
  let n = 0; for (const m of app.matchAll(/today\(\)/g)) { if (app.slice(m.index - 20, m.index).includes("const today=")) continue;
    const f = fnAt(m.index); if (!ok.has(f)) err("index.html", `today() used for scheduling in ${f || "top level"}: the clock is the answer count`); else n++; }
  console.log(`· practice clock: no dates in scheduling (${n} allowed uses in migration and the audio cache)`); }

/* 3.50.1: the drilling contract. tools/drilling.json holds the values the drilling design rests on; they must equal the code's,
   so the design changes only on purpose (both in one commit, on natmartem's decision). */
{
  const html = read("index.html"), values = JSON.parse(read("tools/drilling.json")).values;
  Object.entries(values).forEach(([k, v]) => { const want = v.replace(/\s+/g, "");
    if (k === "LV5") { const got = (html.match(/const LV5=\[(.*?)\];/) || [])[1] || ""; const names = [...got.matchAll(/\["([^"]+)","[^"]+"\]/g)].map(x => x[1]).join("|");
      if (names.replace(/\s+/g, "") !== want) err("contract LV5", `index.html has “${names}”, tools/drilling.json says “${v}”`); return; }
    const at = html.search(new RegExp("(?:const |,)" + k + "=")); let got = null;
    if (at >= 0) { let i = html.indexOf(k + "=", at) + k.length + 1, d = 0, j = i;
      for (; j < html.length; j++) { const c = html[j]; if ("{[(".includes(c)) d++; else if ("}])".includes(c)) d--; else if (d === 0 && (c === ";" || c === "," || c === "\n")) break; }
      got = html.slice(i, j).replace(/\s+/g, ""); }
    if (got !== want) err(`contract ${k}`, got == null ? "is not defined in index.html" : `index.html has ${got}, tools/drilling.json says ${want}: change both together, on purpose`); });
}
/* every word, phrase and reading line uses only letters taught by its lesson or earlier; a hamza on a seat needs ء and the seat, ى counts as ي */
if (C) {
  const seat = { "أ": "ءا", "إ": "ءا", "آ": "ءا", "ؤ": "ءو", "ئ": "ءي", "ى": "ي" }, all = new Set(C.letters.map(l => l[0])), known = new Set(); let n = 0;
  const look = (where, ar) => { n++; const m = [...new Set([...ar].flatMap(c => [...(seat[c] || c)]).filter(c => all.has(c) && !known.has(c)))];
    if (m.length) err(where, `“${ar}” uses ${m.join(" ")} before it is taught`); };
  C.steps.forEach(s => { [...(s.L || "")].forEach(c => known.add(c)); [...(s.words || []), ...(s.phrases || [])].forEach(w => look(`step ${s.id}`, w[0]));
    (C.texts || []).filter(t => t.after === s.id).forEach(t => t.lines.forEach(l => look(`text ${t.id}`, l[0]))); });
  console.log(`· letters: ${n} words, phrases and lines use only letters already taught`);
}

/* the public repo holds code, course and README.md; working documents are kept elsewhere */
{ const walk = (d, at) => readdirSync(d, { withFileTypes: true }).forEach(e => { if (["node_modules", ".git"].includes(e.name)) return;
    if (e.isDirectory()) walk(new URL(e.name + "/", d), at + e.name + "/");
    else if (/\.md$/i.test(e.name) && at + e.name !== "README.md") err(at + e.name, "is a document: only README.md belongs in the public repo"); });
  walk(root, ""); }

if (errors.length) {
  console.error(`✗ ${errors.length} problem${errors.length > 1 ? "s" : ""}:\n` + errors.map(e => "  - " + e).join("\n"));
  process.exit(1);
}

console.log("✓ all scripts parse; course.js loads and its keys hold together");
