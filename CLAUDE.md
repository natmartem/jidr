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
   it applies to. Its wrong options change exactly that one thing.
3. Existing tables follow the new grammar: a new person or tense gets forms for every verb (`combo.they`, `combo.past`).
4. Measure the result in a real browser, not only that it parses: how many sentences and kinds `specs()` makes with every
   lesson done, and over several simulated practice days, how often the same sentence and the same kind of question come back.
5. `combo.coverage` "next" is the backlog. It may only shrink: when you wire words in, take them out and lower `BACKLOG_MAX`
   in tools/check.mjs. Never raise it.

Variety of question kinds is a separate thing from variety of combinations. Check both.

## Her feedback

Each note is one instance she happened to spot. Fix the whole class: look for the same problem in other words, pages, drills
and lessons. Take her notes seriously and stay the expert: when something has a reason she may not see, explain it.

## Rules that protect her progress

- Never change a step id or the Arabic of an existing word, phrase or reading line: progress and recordings are keyed to them.
- Every word uses only letters taught by its step or earlier.
- New saved-state fields get a default; bump `STATE_VER` only if the shape changes.

## Checks before a push

- `node tools/check.mjs` (also runs on GitHub)
- `node tools/ui-check.mjs` (needs puppeteer-core; also runs on GitHub)
- Bump `APP_VERSION`, note the change in README.md, then write the MAINTAINING note for the version in the project.
