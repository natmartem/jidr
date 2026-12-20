# Working on Jidr

Jidr is natmartem's Arabic learning app (index.html = the app, course.js = the content). She is its main user and tests every
version on her phone. Version notes for each release are in the Claude project as `jidr/MAINTAINING-<version>.md`; read the
latest one before changing anything.

## The combination principle (check it on every change)

Everything learnt is reused in as many combinations as possible, as long as they make sense: every word in every slot it fits,
with every person, tense and grammar point already taught, most frequent and useful first. This is one of the app's biggest
principles, for drilling especially. A lesson phrase is one example; the drills should let the learner meet its words again in
new sentences, not the same line again.

When a change adds or touches a lesson, a word, or a grammar point:
1. Wire the new words into `combo` in course.js (places, food, things, people, verbs, adjectives, time words…). A word that
   truly shouldn't be combined goes into `combo.coverage` as `never`, with the reason. `node tools/check.mjs` fails otherwise.
2. A new grammar point (a person, a tense, a preposition, an agreement) becomes a kind of sentence in the engine (`specs()`,
   `cbRender()`, `variants()` in index.html), extended across everything already known: all persons, both tenses, every table
   it applies to. Its wrong options change exactly that one thing (and unStar then makes one of them change two, so the right
   option is never simply what the wrong ones agree on: see the principles below).
3. Existing tables follow the new grammar: a new person or tense gets forms for every verb (`combo.they`, `combo.past`).
4. Measure the result in a real browser, not only that it parses: how many sentences and kinds `specs()` makes with every
   lesson done, and over several simulated practice days, how often the same sentence and the same kind of question come back.
5. `combo.coverage` "next" is the backlog. It may only shrink: when you wire words in, take them out and lower `BACKLOG_MAX`
   in tools/check.mjs. Never raise it.

Variety of question kinds is a separate thing from variety of combinations. Check both.

## Her feedback: build the system, don't fix the instance

Each note is ONE instance she happened to spot. She has had to say it several times: generalize and apply every fix
systemically. A fix to the spotted word, page or drill alone is not done. For every note:
1. Name the principle it breaks, in words that cover cases she hasn't seen (not "the chair question", but "the right option
   must not be readable from the prompt").
2. Find every place it applies: every question kind (list them all: `node tools/drill-audit.mjs` prints them), every wiki page
   type, every lesson, every kind of item (words, phrases, Saudi pairs, letters, verbs, the guess bank). Siblings first: when
   one root-and-shape drill is a puzzle, so are the others.
3. Fix it where all of them pass through (a shared helper, the guard, the page router), not in each generator, so future
   kinds inherit it. Then fix the generators the shared check exposes.
4. Make it a check that fails: in tools/check.mjs (content), tools/drill-audit.mjs (questions) or tools/ui-check.mjs (screens),
   and add the principle to the list below.
5. Measure before and after in a real browser, and say the numbers.
6. Log it in GENERALIZATIONS.md: the principle, the notes it came from (version, number, her words in short), where it was
   applied, the check that enforces it, the numbers. A new case of an existing principle is added to that entry. Also log a
   generalization that came from your own audit rather than a note, and say so.
Take her notes seriously and stay the expert: when something has a reason she may not see, explain it.

## Drills test Arabic, not test-taking (the principles her notes add up to)

A question is only worth asking if the Arabic it is about is what gets you the answer. Checked on every question by the guard
at the top of the script (cueCheck / cueSoft / guardGen: every function named g?_… is wrapped) and per kind by
tools/drill-audit.mjs:
- Nothing on screen gives the answer: no translation when reading or spelling the Arabic is the task; no shape written out when
  the shape is the task; no meaning-carrying tag ((Najdi)) on an option.
- The context must do work. A sentence around a gap must decide the answer; if the translation decides it, the sentence is
  decoration ("find the word for office"). Gaps only where grammar rules the wrong options out (gapDs).
- No majority: wrong options that each change one thing make the right one their centre. Balance them (unStar: one wrong
  option changes two things).
- No odd one out by form: the right option must not be alone in its length, number of words, punctuation, script, final vowel,
  or be the one skeleton among three forms of one word, more often than a wrong option is.
- Exactly one right answer. No grouping tasks where another grouping is defensible (Which one doesn't belong? is gone); no
  vowel options that are also right in another sentence (case endings: caseSlot); no two pictures that could stand for the
  same word (PIC_NEAR); no option of the same meaning (sameSense).
- No logic puzzles: assembling a word from a root and a vowelled shape, matching a shape by eye. Ask what the shape MEANS.
- The mistake is not always in the topic word: wrong spellings, gaps and look-alikes fall on any known word.
- Wrong options are fair traps that teach a difference (look-alike letters, the other person, the other gender, sound-alikes),
  never noise.
When a check fails, fix how the generator picks its options; never loosen the check to pass.

## The wiki (read docs/WIKI.md first)

The wiki is a tree of cards (Alphabet, Roots and patterns, 18 Topics, 14 Rules), specified in `docs/WIKI.md`: why it is built
this way, every card type, where content goes, the data in `wiki2` (course.js), and what to do when you add a lesson, word,
phrase, reading, fact or pattern. Its rules in short: one home per fact; links run down the tree or to a word; lessons link up
to their card (`wiki2.lessonHome`), cards never link to lessons; every word has a parent (`wiki2.wordParent`); Saudi is a badge
and a column, never a card. A change to a card type is made to every card of that type, checked against docs/WIKI.md, written
into it, and raised with her first if it breaks a rule. `node tools/check.mjs` and `tools/ui-check.mjs` enforce the tree.

## The same thing looks the same

Pages and cards of the same kind have one structure: every form of a verb opens the verb's one page (vParts), Saudi words sit
in a column next to their Standard word, every word met has a wiki page, spelling is one skill.

## Rules that protect her progress

- Never change a step id or the Arabic of an existing word, phrase or reading line: progress and recordings are keyed to them.
- Every word uses only letters taught by its step or earlier.
- New saved-state fields get a default; bump `STATE_VER` only if the shape changes.

## Checks before a push

- `node tools/check.mjs` (also runs on GitHub)
- `node tools/ui-check.mjs` (needs puppeteer-core; also runs on GitHub)
- `node tools/drill-audit.mjs` (needs puppeteer-core; also runs on GitHub): every kind of question against the principles above
- Bump `APP_VERSION`, note the change in README.md, then write the MAINTAINING note for the version in the project.
