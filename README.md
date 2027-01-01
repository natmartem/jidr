# Jidr · جذر

A small installable web app for learning everyday Arabic, Standard and Saudi side by side, explained in English and Russian. جذر means "root": words are learnt in families, through their roots and patterns. It works offline once opened, and progress stays on your device.

**Try it:** https://natmartem.github.io/jidr/

## Guiding principles

- **Arabic for daily life.** Speaking, listening, reading and texting, not exams. The most frequent and useful words come first.
- **Roots and patterns are the spine.** One root opens a family of words, and a known pattern lets you guess words you have never met.
- **Learn something, then use it everywhere.** The app builds new sentences from what you already know, in as many combinations as make sense.
- **Drills test Arabic, not test-taking.** The answer never gives itself away by its look, its length or what the other options share. Wrong options teach a difference.
- **From recognising to recalling.** Each word climbs from choosing to typing with nothing to lean on, and each way of knowing it has its own memory.
- **Mistakes steer practice.** The option you picked shows what slipped, and pairs you mix up come back side by side.
- **No manipulation.** No streaks, points, locks or "due today". A break costs nothing. The reward is reading a real sentence.
- **Standard and Saudi together.** Saudi words are always marked and shown next to their Standard twin.
- **Real voices.** Arabic is only ever played from recordings by people.
- **Language comes with its world.** Facts, memory tricks and parallels with English, Russian and Spanish; everyday life, not postcards; examples without sexist roles.
- **Everything has one home.** Tap any Arabic word to open its card in the built-in wiki.
- **Calm design.** One screen, one main job.

## What is inside

- **Home** offers what is most useful now: the next lesson, a reading, Practice or Listen.
- **Path**: short lessons in order, all open.
- **Practice** runs until you stop, and picks what needs it most.
- **Listen**: hands-free and non-stop, with English or with pauses to repeat, also with the screen locked, and with a sleep timer.
- **Wiki**: a card for every letter, word, root, pattern, topic and rule.
- **More**: feedback, recordings, settings, backup and adding your own lessons.

## Files

- `index.html`: the app
- `course.js`: all lessons and content; `answers.json`: accepted typed answers
- `record.html`: a page where a native speaker records the words (`?speaker=2` for a second voice); `rec-extra.json`: its list of word forms and sentences
- `sw.js`, `manifest.webmanifest`, `icons/`, `fonts/`: offline use, installing, self-hosted fonts
- `audio/en/`: English meanings as mp3, made with `tools/make-en-audio.py`
- `tools/`: checks that run on every push. `check.mjs` (content), `ui-check.mjs` (every screen in Chrome at phone width) and `drill-audit.mjs` (every kind of question against the principles above; its contract is `drilling.json`). The last two need `npm i --no-save puppeteer-core`.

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
- Which words come first: counted in FrequencyWords by Hermit Dave (from OpenSubtitles; lists CC BY-SA 4.0), https://github.com/hermitdave/FrequencyWords, grouped into dictionary words with CAMeL Tools (MIT) by CAMeL Lab, New York University Abu Dhabi; Saudi speech in the Saudi Dialect Corpus by T. Tarmom, W. Teahan, E. Atwell and M.A. Alsalka (2020). Only the counts guided the choice of words; none of these lists is in the app.
- Spaced review: the FSRS-4.5 memory model and its default parameters, by Jarrett Ye and the open-spaced-repetition contributors (MIT), https://github.com/open-spaced-repetition. It runs on a practice clock: time is counted in answers, never in days.
- The drill ladder (choose from plain options → from tricky ones → type with a hint → type with nothing): cued before free recall and graded difficulty, after Nation and Laufer & Goldstein below, and the 85% line further down.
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
