# The Jidr wiki: how it is built and how to keep it that way

This is the current specification of the wiki. Read it before you add a lesson, word, phrase, reading, fact, pattern or root,
and before you change any wiki card. It describes the wiki as of 3.43.0, after the overhaul of December 2026.

The history of how each rule was decided is in the project doc `DECISIONS-wiki-overhaul.md`, and the structure is drawn on the
"Jidr wiki map" artifact (To be view). When this document and those disagree, this document wins. If you change a rule, update
it here in the same change.

## Why the wiki is built this way

The app has two halves. The **path** is a sequence of bite-sized lessons in one flat order. The **wiki** is a lasting
encyclopedia: one card for every letter, root, pattern, word, form, phrase, reading and rule, whether or not a lesson teaches
it yet. A lesson is a short, ordered taste of the wiki. A card is where a thing lives for good.

Three problems shaped the design, all found in the 3.40.2 audit:

- **Duplication.** The same fact sat in three to five places and drifted apart.
- **Lost content.** 63 lessons explained things that no wiki page showed.
- **Tangled links.** Pages linked sideways and down to lessons, so nothing had one obvious home.

The fix is a tree with one home per fact, and links that only point up the tree or to a word.

## The tree

```
                                   Wiki index
        ┌───────────────┬──────────────┴──────────────┬───────────────────────┐
     Alphabet       Roots and patterns              Topics (18)            Rules (14)
        │           ┌──────┴───────┐                  │        ┌───────────┼────────────┐
     Letters      Roots         Patterns        Words, phrases,   change      make     closed
                    │             │             readings, stories  a word     words    families
                  Words  ◄────────┘                  │               │                    │
                    │                                │               │                    │
                  Forms  ──────────────────────────► rule card ◄──────┘           their own words
```

Every card hangs from exactly one of four parents: Alphabet, Roots and patterns, a Topic, or a Rule. A word has three kinds
of parent at once, each telling you something different: its topic (what it is about), its root (what family it belongs to),
and its pattern (what shape made it). These are shown as "↑" chips at the top of the word card.

## Links: the three kinds, and the one exception

**Structure links run down the tree**, from parent to child: a topic lists its words, a root its words, a pattern its words, a
rule its examples. A child shows its parents as "↑" chips. There are no sideways lists between siblings. "Same root",
"See also" and the old Saudi page were dropped because the tree already reaches everything they pointed to.

**Word links go everywhere.** Every Arabic word shown anywhere is meant to open its own card. That includes examples, phrases,
readings, tables, letter examples and Arabic inside English or Russian sentences (`wkText` for Arabic lines, `wkMix` for
mixed sentences). Release 4 finishes the places that are still plain text.

**Lessons link up, cards never link down.** A lesson links to its home card, or to two when it really covers two. A card
never links to a lesson and never lists its lessons. Instead it carries everything useful the lessons taught. A card may
name a lesson as plain text, for example "added to …", but never as a link.

**The one sideways link** is a Saudi word and its Standard twin. They point to each other, once, in the "Saudi and Standard"
box.

## The card types

Each card type has one structure, the same for every card of that type. Its page key, its renderer in `index.html` and its
data are named in the paragraph.

**Alphabet** (`A`, `wkAlphaPage`). Holds all the letters, grouped by shape (`hubScript`), then the sounds to tell apart
(`hubSounds`). Joining and vowel marks sit in fold-outs. Below that come the alphabet's level and its mix-ups.

**Letter** (`L:<letter>`, `wkLetterPage`). Holds everything that helps you learn, say and tell a letter apart:
- name, sound in English and Russian, mnemonic, recording
- shapes by position
- "looks like" rows: its shape family, or `alikeX` in course.js for letters with no family
- "sounds like" rows, one per sound group it is in (`sgs`)
- tips, real words by place, words that start with it, ☀/☾ status

The ء card holds the hamza seats.

**Root** (`R:<letters>`, `wkRootPage`). Every root with words has a card; there are 254. It holds:
- its words, each with a pattern chip
- the "Who and when" verb table, where the root has one (`C.forms`)
- more real words, the root note ("About this root"), sentences you can read
- its level

The list of every root is `Rt:all`.

**Pattern** (`Pt:<key>`, `wkPatPage`). Holds the shape with its root slots in amber on a root-tint chip, what it means, every
word on that shape with its root, and words outside the course. Patterns are defined in `C.pats`. Plural shapes and verb forms
II–X are patterns too.

**Topic** (`Tc:<id>`, `wkTcPage`). The 18 topics are listed in `wiki2.topics`. A topic card holds:
- its words, with a Saudi column where the Saudi word differs
- its phrases
- its stories and readings, as rows that open reading cards
- facts from its lessons
- its level, mix-ups and a drill

A word belongs to a topic through `wiki2.wordParent`. A phrase belongs to the topic of its lesson's home card, or, failing
that, to the topic most of its words belong to (`phraseTopic`).

**Rule** (`Pr:<id>`, `wkPrPage`). The 14 rules are listed in `wiki2.princ`, in three kinds:
- rules that change a word: the word for "the", little words in front, person endings, X of Y, masculine and feminine, one-two-many, verbs past and present, Standard endings, numerals
- rules that make words: roots and patterns, roots that bend
- closed families: I-you-he-she, this and that, prepositions

A rule card holds:
- the rule: the concept text, or `PR_TXT` for rules that had no concept of their own
- one table that covers every case
- sentences you can read, mix-ups and facts

The verbs card has a tab per tense, followed by the full table of every person for one verb, plus links to every verb with a
table. A closed family lists its own words. A rule's level still reads the old topic groups (`PR_T`), because scoring is out of
scope for now.

**Word** (`W:<arabic>`, `wkWordPage`). Holds:
- its parents (topic, root, pattern)
- audio and Split
- gender twin, plural, synonyms
- the forms table
- the Saudi twin, once
- phrases and readings it appears in, sentences you can read, facts

A Saudi word carries the 🇸🇦 badge; a Standard word carries no badge.

**Phrase** (`P:<arabic>`, `wkPhrasePage`). Holds word by word (skipped for a one-word phrase), in conversation, say it when,
Saudi and Standard, and Split and Translate.

**Reading** (`Rd:<id>`, `wkRdPage`). There is one card for each easy reading (t01–t30) and each story (r01–r05), under its
topic. It holds the text line by line, with every word tappable, a play button, transliteration, and the translation behind a
tap. For easy readings, a button opens the reader with its questions.

**Form** (planned). Every form, such as الكِتاب, كِتابُها, كُتُب or كَتَبتُ, will get its own card, linking up to its word and to its
rule. Today a tapped form opens its word card with the form on top.

**Every card**, whatever its type, gets two things from its lessons through `withLessons`. The first is a "How it works"
section, from `wiki2.notes`. The second is the phrases of lessons whose home is this card, when the card is not a topic. Both
are inserted before the card's first section.

## Where content goes: deciding the one home

Each fact lives once, on the most specific card it is about, and other cards link to it. Many small cards are fine. Repeating a
fact, or splitting apart things that only make sense together, is not. To place something, ask these in order:

1. **Is it about one word?** Then it goes on the word card. This covers its meaning, forms, Saudi twin and a fact about the word.
2. **Is it about one letter, root or pattern?** Then it goes on that card.
3. **Is it a rule that changes words, makes words, or a closed set of words?** Then it goes on that rule's card. A rule that
   applies to only one kind of topic, such as how questions or descriptions are built, goes on that topic instead. This is why
   "No 'is' in the present" lives on Describing things, and questions on Questions and saying no.
4. **Otherwise it is vocabulary for a situation.** It goes on its topic, chosen by meaning, not by the lesson that taught it.
   For example, وين goes to Questions even though a Saudi verbs lesson teaches it.

Fun facts are the one exception. A fact is written once, but it shows on every card it applies to, and only after its lesson is
done (`factOpen`). A fact with no lesson always shows.

Saudi is never a card of its own. It appears as a badge on Saudi items and as a parallel column wherever the Saudi word differs.

## The data behind it (course.js)

- `wiki2.topics`: the 18 topics as `[id, English, Russian]`.
- `wiki2.princ`: the 14 rules as `[id, kind, English, Russian]`. The kind is `word`, `make` or `family`.
- `wiki2.lessonHome`: maps each lesson id to its one or two home cards.
- `wiki2.wordParent`: maps every word to its topic id, or to `pronouns`, `this` or `preps`.
- `wiki2.notes`: maps a card id to its "How it works" paragraphs, as `[English, Russian]`, written as card text.

Card ids in course.js are `A`, `L:<letter>`, `R:<root>`, `P:<pattern key>`, `T:<topic>`, `Pr:<rule>` and `Rd:<reading or
story>`. In the app, `cardKey` turns `T:` into `Tc:` and `P:` into `Pt:`.

Words keep their pattern as the sixth field of the word tuple. Shapes that mean only "a thing" are listed in `PAT_PLAIN`. The
shape question never asks about them or offers them as options.

Old page keys still open the right card: old topics, concepts, themes, hubs and skills all go through `wkNorm` with `OLD2CARD`
and `G2CARD`. Drills, scores and Listen still use the old topic groups (`C.topics`, each lesson's `T`). Changing that is the
separate drill overhaul.

## When you add something

**A lesson.**
1. Give it a home in `wiki2.lessonHome`: one card, or two if it really covers two.
2. Every word it introduces needs a `wordParent`.
3. Anything the lesson explains that its card doesn't say yet goes into `wiki2.notes` for that card, written as card text.
   Don't write "in this lesson", "coming up" or "you know". Name the subject, and give Russian too.
4. Don't add a link from any card to the lesson.

**A word.**
1. Give it a `wordParent`, chosen by meaning.
2. Give it a root and a pattern tag when it has them. Leave the pattern empty for a form with an ending, a particle, a loan
   word or an irregular shape.
3. If it is Saudi, pair it with its Standard twin in `C.dia` so the column and the twin box fill in.
4. If it needs a new shape, add it to `C.pats` and to `PAT_GROUPS`. Add it to `PAT_PLAIN` if all it means is "a thing", and
   to `PAT_KIN` if its meaning overlaps another shape's.

**A phrase** needs nothing extra. It follows its lesson's home topic.

**A reading** goes under its topic through its `tp` and `OLD2CARD`. A new old-topic id needs an `OLD2CARD` entry.

**A fact** needs its lesson (`step`) so that `factOpen` can hide it until that lesson is done. It also needs `on` links to
the cards it is about.

**A root or a letter** needs nothing extra. It gets a card automatically from its words.

**A new topic or rule** is a structural change; see the next section.

## When you change the wiki itself

Changes to card types are welcome, as long as they are deliberate. Before changing a card type, adding a topic or rule, or
moving content between cards:

1. Read this document and check the change against the rules above: the tree, the three kinds of link, one home per fact, and
   one structure per card type.
2. If the change breaks a rule, raise it with Natalia as a decision. Say which rule it breaks and why.
3. Apply the change to every card of that type, through the shared renderer. Never apply it to one card only.
4. Update this document. Also update `DECISIONS-wiki-overhaul.md` if a rule changed, and the map artifact if the structure
   changed.
5. Make the rule a check that fails, as listed below, and log it in GENERALIZATIONS.md.

Anything good that clashes with a rule goes to Natalia as a question. Nothing is dropped quietly.

## What the checks enforce

`tools/check.mjs`, "wiki tree", checks the data:
- every lesson has one or two real home cards
- every word has a parent
- every pattern tag is a known shape
- every `wiki2.notes` key names a real card, and every paragraph has both English and Russian

`tools/ui-check.mjs` scans every card at 360 and 390 px in both languages: A, `Rt:all`, every `Tc:`, `Pr:` and `Rd:`, and
every word, letter, root and pattern. It checks that:
- no wiki card links to a lesson (`lessonlink`)
- no section heading appears twice on one page (`twice`)
- nothing is squeezed, overflows or is covered (the usual checks)

`tools/drill-audit.mjs` keeps the shape question honest after pattern changes.

## Deliberately dropped, and why

- **"Taught in" and "Its lessons":** cards don't link to lessons.
- **Root topic pages:** folded into root cards.
- **The Saudi page and the "Standard Arabic" band:** replaced by the badge and the column.
- **Same root, See also and other sideways lists:** the tree reaches them.
- **The root × patterns sheet:** replaced by the root's verb table and the pattern cards.
- **Pronounce toggles:** the play button does the same.
- **"Worth another look":** belongs to the drill overhaul.
- **Examples that a table on the same card already shows:** `arOn` skips them.

## Still to do

**Release 4** makes every remaining Arabic word tappable: the big word and the forms table on word cards, the conjugation
cells, letter examples, mnemonics, tips and fact text. It also adds form cards.

**Release 6** removes dead code: `wkTopicPage`, `wkGrammarPage`, `wkThemePage`, `wkIndexOld` and the Saudi hub.

**Out of scope until their own overhaul:** drills, scoring, levels and Listen.
