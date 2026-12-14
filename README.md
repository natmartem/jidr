# Jidr · جذر

A small installable web app for learning Arabic through roots and patterns: letters grouped by shape and by sound, syllables, high-frequency words and everyday phrases, with drills and spaced review. It runs fully offline once opened, and progress stays on the device.

- `index.html` — the app
- `course.js` — the lessons (letters, lessons, words, phrases, patterns, easy-reading texts, fun facts; each lesson is a topic, a set of words, or a principle, a rule, and a principle's lesson is built from its wiki concept), and `combo`: tables the app crosses to build new sentences only from words and grammar already learned (verbs × people × things and places, with or without the pronoun, she with هِيَ since 3.33; adjectives; this is a … with هٰذا / هٰذِهِ; what and where with a verb, ماذا تَكتُبُ؟ أَينَ تَسكُنُ؟; since 3.34 the past (ذَهَبتُ إِلى السّوقِ أَمس, did you…?, what did you…?), buying, opening, waiting for and helping someone, with someone (مَعَ أُمّي), Saudi sentences tagged Saudi (أَبغى قَهوة، تَروح السوق بُكرة؟) with the Standard form as a wrong option, and where it hurts (رَأسي يُؤلِمُني، عَيني تُؤلِمُني); since 3.35 they (يَسكُنونَ، سَكَنوا), Arabic, English, Russian and Spanish after speak and study, an adjective inside (أَسكُنُ في شَقّة صَغيرة، اِشتَرَيتُ سَيّارة جَديدة) and a made question with the answer that fits it; since 3.37 where things are (المِفتاحُ تَحتَ الكِتاب، المَطبَخُ بِجانِبِ الحَمّام), I have (عِندي سَيّارة جَديدة، هَل عِندَكَ مِفتاح؟), jobs (أَخي سائِق), Saudi come and see (أَجي البيت بُكرة، أَشوف أُمّي), the furniture and kitchen words, understand, speak slowly, at work, now, at night, every week; a lesson phrase met twice comes back more often as a made twin than as itself (Built like a phrase you know), and the last 150 made sentences answered are held back; where-questions, not, yes/no questions, time words). Practice serves three sentences a batch, the kind of sentence least seen lately first, plus replies and everyday situations
- **Home** has a few ways in and nothing else, ordered by what is most useful now: continue the path (the next lesson), the next reading, a practice drill (it runs until you tap Finish, a few questions or many, each answer saved as it is given; it draws on your recent lessons, what is fading in memory and your repeated mix-ups; each word, letter and phrase has its own memory per way it is asked, scheduled with FSRS; since 3.32 a word comes back in many kinds of question, the kind asked least in the session first, never the same kind twice in a row, at most twice in 30 questions, and a missed word once more four questions later in another form; once its meaning holds, sometimes through its root, pattern, Saudi twin or a new sentence), and Listen, always last. Practice moves to the top when what you have learnt is slipping (8 items or a tenth of what is learnt under 80% recall, or a rule under 60% right), naming the topics slipping most; an unread reading comes before the next lesson: one from your last three lessons first, while the words are fresh, then older ones in path order. Path, Wiki and More are the secondary tabs
- **Path**: every lesson in order, in sections; no locks
- **Wiki** (the Wiki tab, or tap any Arabic word anywhere), laid out like Корень's since 3.25: three buttons at the top jump between its parts. **Topics**, the words you need in a place, each with its level word, how many of its words you've met and ▶ to drill it, then the **Readings**, each under the topic it practises (`topic` on each text in `course.js`). **Principles**, how Arabic is built, by family (Script, Sounds, Word building, Grammar, Saudi & Standard), each with one line on what it lets you do (`can` in `course.js`), then the roots met so far in path order and Fun facts. **How it's going** at the end: what you can do (the six ways of knowing, the weakest in bold, ▶ for each) and the families, parts weakest first, in level words; the number behind each sits on the topic's own page. A topic's page has its one-pager, what holds its score back, its common mistakes and its lessons. Pages for every letter, word, phrase, root, pattern and concept, all linked. Drills by kind of question (reading, hearing, spelling, building, replying) are folded below. Reading never changes progress Since 3.30 the wiki shows no lesson numbers or /100 scores: a page's corner chip says ✓ / now / later and opens the topic by name, and a box shows its level word with a bar. A pattern or colour word (سائِق, مِلعَقة, أَحمَر) is also in the vocabulary topic its meaning belongs to (`also` in `course.js`, 3.31): its corner chip opens that topic, its pattern chip the pattern.
- **More**: feedback for Claude and recordings first; settings, backup, adding lessons and about are folded. Copying the feedback prompt marks each note as sent with that version; after an update the card offers to clear the sent notes, and a kept one is flagged "already sent" (3.30)
- **Look** (3.26, after Корень's «Зимний вечер»): by default Home opens on maghrib in a Saudi neighbourhood of the 80s and 90s, the time Gulf millennials call زمن الطيبين: a villa behind its wall, an apartment block over the corner baqala, window AC boxes, roof tanks and dishes, a street lamp and the minaret's green light. A home window lights up for each share of the path you finish (warm bulbs, white tube lights, the blue of a TV); string lights hang on a balcony only during Ramadan (Umm al-Qura calendar). The caption above the cards is real, fully vowelled Arabic with its English and Russian below; tapping it explains زمن الطيبين, the root ط ي ب and the word بقالة. Warm dusk colours with a little grain; Jidr's teal accent and amber roots stay. Once every window is lit, the picture becomes the whole street at night and scrolls sideways: a mosque, a pharmacy, a little park with a street cat, a shawarma shop, a laundry with washing on a balcony, and the city's tower on the skyline (3.29). More → Settings → Look also offers Al-Balad (an evening in old Jeddah whose rawashin light up, with a note on the word rawshan) and Classic, which follows the phone's light or dark mode.
- **Reading pictures** (3.29): every easy reading opens with a small scene in the same style, drawn for what the text is about (the bakery's sign, the camel at sunset, the green road sign to the university, the dhow by the sea…). A new reading borrows its topic's picture until it gets its own (`RP_PIC`, `RP_TOPIC` in index.html).
- **Listen** (Home): hands-free with headphones, in two styles. *Easy, with English* is for half-attending: known words and phrases go Arabic → a moment to recall → English → Arabic; new ones English → Arabic → Arabic; Saudi pairs Saudi → Standard → English → Saudi; texts line by line with the English, then whole, twice. *Repeat aloud* leaves a pause after each item to say it. It keeps playing with the screen locked, and never checks you or changes progress. Arabic plays only from recordings
- **English voice**: the English meanings are pre-made mp3s in `audio/en/` (voice: Kokoro-82M, Apache-2.0), named by a hash of the text, with `audio/en/index.json` listing them, so they play with the screen locked too. After adding or changing lessons, run `python3 tools/make-en-audio.py <model> <voices>` (setup is at the top of the script; `node tools/en-list.mjs --check` shows what is missing). A meaning without a clip uses the phone's English voice
- `tools/check.mjs` — checks that every script parses and the course keys hold together (runs on GitHub for every push). Since 3.36 it also holds the combination principle: every course word is either in a combination table or listed in `combo.coverage` (never, with the reason, or the backlog, which may only shrink)
- `CLAUDE.md` — working rules for changing Jidr, the combination principle first
- `tools/ui-check.mjs` — opens every tab, step, drill and wiki page in Chrome at phone width and looks for buttons that are covered or cut off, squeezed labels, sideways scrolling, “undefined” on screen and script errors (runs on GitHub for every push; locally: `npm i --no-save puppeteer-core` first)
- `record.html` — a page for a native speaker to record pronunciations (`record.html?speaker=2` for a second voice)
- `sw.js`, `manifest.webmanifest`, `icons/` — offline support and app install
- `fonts/` — self-hosted fonts

## Licenses

Different parts of this project are under different licenses:

| Part | License |
|---|---|
| Code: `index.html`, `record.html`, `sw.js`, `manifest.webmanifest` | [GNU AGPL-3.0-or-later](LICENSE) |
| Course content: `course.js` (lesson selection, order, explanations, translations) | [CC BY-NC-SA 4.0](LICENSE-CONTENT.txt) |
| English meaning audio in `audio/en/` (made with Kokoro-82M, Apache-2.0) | [CC BY-NC-SA 4.0](LICENSE-CONTENT.txt), like the lessons it reads |
| Fonts in `fonts/` (Noto Naskh Arabic, Onest, Unbounded, Amiri) | SIL Open Font License 1.1, see `fonts/LICENSE-*.txt` |
| Audio recordings (`jidr-audio.json`, `jidr-audio-2.json`, if present) | Not licensed. All rights remain with the person who recorded them. |

In short:
- **Code:** you may use, change and share it, including on a server, as long as your changed version stays under the AGPL and its source is offered to its users.
- **Lessons:** you may share and adapt them for non-commercial purposes, with credit, under the same license.
- **Recordings:** do not reuse them without the speaker's permission.

## Credits

What Jidr uses that others made, and the ideas it is built on.

**Bundled files**
- Fonts (SIL Open Font License 1.1, licence files in `fonts/`): Noto Naskh Arabic, © 2022 The Noto Project Authors; Onest, © 2021 The Onest Project Authors; Unbounded, © 2022 The Unbounded Project Authors; Amiri, © 2010–2022 The Amiri Project Authors (Khaled Hosny), used for the display Arabic in the Neighbourhood and Al-Balad looks.
- English meaning audio in `audio/en/`: generated with the Kokoro-82M text-to-speech model by hexgrad (Apache-2.0), voice af_heart.
- The GitHub mark in the footer: from GitHub's Octicons (MIT).
- Emoji are drawn by the phone's own emoji font; none are bundled.
- Arabic recordings: made by the speakers who recorded them, who keep all rights.

**Methods** (implemented from their published descriptions; no code copied)
- Spaced review: the FSRS-4.5 memory model and its default parameters, by Jarrett Ye and the open-spaced-repetition contributors (MIT), https://github.com/open-spaced-repetition.
- Knowing a word in separate ways (recognition and recall, form and meaning): I.S.P. Nation, *Learning Vocabulary in Another Language*; B. Laufer and Z. Goldstein (2004), "Testing vocabulary knowledge: size, strength, and computer adaptiveness", *Language Learning*.
- Asking a known word in varied ways, and again soon after a miss: R.A. Bjork (1994), "Memory and metamemory considerations in the training of human beings" (desirable difficulties: varying the conditions of practice); J.D. Karpicke and H.L. Roediger (2008), "The critical importance of retrieval for learning", *Science*.
- Wrong options that teach: J.L. Little and E.L. Bjork, research on multiple-choice tests with competitive alternatives (2012, 2015).
- Mixing look-alikes to learn their differences (interleaving): N. Kornell and R.A. Bjork (2008), "Learning concepts and categories: is spacing the 'enemy of induction'?", *Psychological Science*.
- The 85% practice line: R.C. Wilson, A. Shenhav, M. Straccia and J.D. Cohen (2019), "The Eighty Five Percent Rule for optimal learning", *Nature Communications*.
- Guessing a new word from its root, pattern and context: the approach of *Al-Kitaab fii Ta'allum al-'Arabiyya* (K. Brustad, M. Al-Batal, A. Al-Tonsi).
- Listen mode: the engine of Koren, natmartem's Russian learning app.
- The Neighbourhood and Al-Balad looks: modelled on Koren's «Зимний вечер» look (a scene on Home whose windows light up with the path).

## How it was made

Built with AI assistance (Claude, by Anthropic). The design, learning approach and lesson selection were directed by natmartem, who also reviewed and curated every change and tested the app hands-on on a real device, reporting the bugs and inconsistencies that shaped each version. Purely machine-written parts may not be protected by copyright in some countries; the licenses above apply to everything that is.

Copyright © 2026 natmartem.
