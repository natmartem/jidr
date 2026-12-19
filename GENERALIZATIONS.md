# Generalizations log

Every time one of her notes is turned into a rule, it is logged here: the principle, the notes it came from (version, number,
her words in short), where it was applied, and the check that now enforces it. Newest first. CLAUDE.md says when to add an entry.
A principle that later grows (a new case of the same thing) gets the new note added to its entry, not a new entry.

## G13 · One home per fact, one rule for each kind of thing, nothing said twice on a page (3.41.0, Dec 19)
- From: the wiki overhaul decisions (Dec 18–19: "we are afraid of duplicating information and separating things that should be
  merged"; "fact shows only after its lesson"; Saudi badge only on Saudi) and my own audit of 3.40.2 (not her notes): root topic
  pages showed "Did you know" twice, facts on wiki pages ignored lessons done while Home's did not, خ lost its first sound group
  to a loader that kept only the last, she and they were marked "new" in the verb table.
- Rule: one decision has one function that every surface calls (factOpen for facts, sgs for sound groups); a page never shows
  the same section heading twice; Standard carries no badge.
- Applied: factOpen in factsFor, topic pages and the facts page; one "Did you know" on root topics; Examples headings named when
  one page holds several concepts; every sound group on the letter card; alikeX for letters with no shape family; PTAUGHT.
- Checks: tools/ui-check.mjs "twice" (a section heading twice on one page); tools/check.mjs "wiki tree" (every lesson has one
  or two real home cards, every word a parent, every pattern tag a known shape).
- Measured: 13,232 screens scanned, 0 problems (the new check first found 20 Letters pages with Examples twice).
- 3.42.0: lessons link up, cards never link down (wiki overhaul decision, Dec 18). Applied at the shared helpers: stepTag is a status
  only, fxLine names the lesson without a link, letter cards link up to the Alphabet and the rules they touch. Check: tools/ui-check.mjs
  "lessonlink" (a wiki card with a link to a lesson fails); it first found the 30 letter cards. Also: a topic table row with no
  Saudi word lets its meaning take the empty Saudi cell (a long Russian meaning was squeezed to 79 px).

## G12 · Every fix is generalized and made a check (3.40.2, Dec 18)
- From: her messages after 3.40.1: "You are supposed to generalize and apply all fixes systemically", "We building the system
  not just fixing single bugs", and the "Which pattern?" screenshot (still matchable by eye after its sibling was fixed in 3.40.0).
- Rule: name the principle, find every place it applies, fix it where everything passes through, make it a failing check, measure,
  log it here (CLAUDE.md, "Her feedback").
- Applied: the guard (cueCheck / cueSoft / guardGen) wraps every generator; tools/drill-audit.mjs runs on every push.

## G11 · The answer must not be readable from the form of the options (3.40.0–3.40.2)
- From: 3.40 note 23 (sentence options "always easy to deduce without actually using the language"); her "Which pattern?"
  screenshot after 3.40.0; 3.40.2 audit findings (not her notes): the right guess was the longest option, the pink letter was the
  only option in the word, three forms of مَساء around ماذا, (Najdi) tags on Saudi meanings, Standard verbs alone ending in ـُ.
- Rule: the right option must not be the centre of the wrong ones (majority), nor alone in length, words, punctuation, script,
  final vowel or skeleton more often than a wrong one is, nor alone look like / unlike the prompt. Dialect tags never on options.
- Applied: unStar (sentence engine), cueCheck hard cues on every question, cueSoft per kind, gUntag, guess options as first sense,
  pink-letter options from the same word, Saudi⇄Standard options matched in length and look.
- Measured: 1,979 of 2,940 sentence questions were solvable by majority before; 0 after. Audit clean at 14, 45 and all lessons.
- Exception kept on purpose: a final case vowel marking Standard against Saudi is Arabic knowledge (dialects drop case endings).

## G10 · The context must decide the answer (3.38.0, extended 3.40.2)
- From: 3.38 notes 2, 6 ("the sentence doesn't add anything", "зачем нужно все предложение если переводится одно слово"),
  7, 8 ("Find it in the sentence"), 14 ("translation makes the original pointless"), 21 ("built like a phrase you know"
  distracts). In 3.40.2 the same was found in "Which word fits?" and "Fill the gap" (translation shown → "find the word for office").
- Rule: if a translation or a mark decides the answer, the sentence is decoration. Hide the translation until answered and make
  the gap one that grammar settles (after a preposition, after a noun, the object of a verb with a clear kind of object).
- Applied: gW_here and gW_insent removed (3.38); gC_reply hides its translation (3.38); twin hint removed (3.40); gapDs for
  gW_fits and gP_gap (3.40.2).

## G9 · No logic puzzles: ask what a shape means, never match it by eye (3.40.0–3.40.1)
- From: 3.40 note 22 ("Root + pattern: build it" — "на логику, а не на язык"), then her screenshot of "Which pattern?" (3.40.1).
- Rule: a shape is knowledge when you know what it does; with the vowelled template on screen, root + shape → word, or word →
  template, is matching.
- Applied: gW_rp and the rp spelling mode removed; gW_make became "Root + meaning: which word?"; gW_pat became "What does this
  shape mean?" (options are meanings, the shape is shown after).

## G8 · Exactly one defensible answer (3.38.0, extended 3.40)
- From: 3.38 notes 3, 12 ("Which one doesn't belong?" topics not well defined), 3.40 notes 15 ("let's remove these tasks"),
  19 (she picked the only feminine word: also right), 20 (two breads for مَخبَز).
- Rule: if another answer can be defended, the question is wrong, not the learner.
- Applied: gW_oddT removed (3.40); PIC_NEAR + same-root pictures never as wrong options; case-ending vowels never as wrong
  options in the vowel kinds (caseSlot, 3.40.2: بَيتِنا is right too); sameSense everywhere.

## G7 · Same kind of thing, same structure (3.38.0–3.40.0)
- From: 3.38 notes 17, 18, 20 (verb forms), 22 (Saudi in a column), 21 (spelling as one skill); 3.40 note 32 (я вижу and ты видишь
  cards built differently).
- Rule: pages and cards of one kind look the same; one place per thing.
- Applied: every verb form opens its verb's word page (vParts, 3.40); Saudi column in topic tables; one spelling row (3.38).

## G6 · Every word met has a page; all forms of a verb on one page (3.38.0)
- From: 3.38 notes 26–29 (wiki card for every word, all verb forms that are asked on one page), 19 (عِندَنا read as "our").
- Applied: VMAP with they and past forms, PREP_PRON, 50 gloss entries; audit: 0 unresolved tokens.

## G5 · Wrong options are fair traps that teach a difference (3.38.0–3.40.0)
- From: 3.38 note 9 (the misspelling always in the topic word), 11 (sarir vs sarir by ear), 4 (audio played the wrong side);
  3.40 note 17 (look-alike letters in Build the word: "really good").
- Rule: traps are look-alike letters, sound-alikes, the other person, gender or shape; the mistake falls on any known word.
- Applied: gW_wrong on any word, soundScore by ear, q.play for the right side, look-alikes in tiles.

## G4 · Put together what you know: guess real unmet words (3.38.0–3.40.0)
- From: 3.38 note 5 ("все составляющие прошли, а теперь соберите"), 3.40 note 16 ("let's do more of that"); Dec 8 ask (Al-Kitaab).
- Applied: guess per lesson and per Review batch; the guess bank C.guess (53 real words not on the path, 3.40) so it never runs out.

## G3 · Combinations: everything learnt in every slot it fits (3.36–3.38)
- From: her Dec 14 principle ("create as many combinations as possible as long as they make sense"); 3.38 note 13 (the chair is
  always in the living room).
- Applied: combo tables, specs()/variants(), twins at 85%, check.mjs backlog that may only shrink. See CLAUDE.md.

Entries G1–G2 (progress keyed to step ids and Arabic; letters taught before use) predate this log; they are the "Rules that
protect her progress" in CLAUDE.md.
