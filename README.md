# Jidr · جذر

A small installable web app for learning Arabic through roots and patterns: letters grouped by shape and by sound, syllables, high-frequency words and everyday phrases, with drills and spaced review. It runs fully offline once opened, and progress stays on the device.

- `index.html` — the app
- `course.js` — the lessons (letters, lessons, words, phrases, patterns, easy-reading texts, fun facts; each lesson is a topic, a set of words, or a principle, a rule, and a principle's lesson is built from its wiki concept), and `combo`: tables the app crosses to build new sentences only from words and grammar already learned (verbs × people × things and places, adjectives, where-questions, not, yes/no questions, time words), plus replies and everyday situations
- **Home** has three ways in and nothing else: continue the path (the next lesson), a practice drill (a dozen or so questions from your recent lessons, what's due and your weakest topics), and Listen. Path, Wiki and More are the secondary tabs
- **Path**: every lesson in order, in sections; no locks
- **Wiki** (the Wiki tab, or tap any Arabic word anywhere): everything as topics (vocabulary, principles, letters and sounds), each with its score and ▶ to drill it; a topic's page has its one-pager, what holds its score back, its common mistakes and its lessons. Pages for every letter, word, phrase, root, pattern and concept, all linked, with fun facts. Drills by kind of question (reading, hearing, spelling, building, replying) are folded at the end. Reading never changes progress
- **More**: feedback for Claude and recordings first; settings, backup, adding lessons and about are folded
- **Listen** (Home): hands-free with headphones, in two styles. *Easy, with English* is for half-attending: known words and phrases go Arabic → a moment to recall → English → Arabic; new ones English → Arabic → Arabic; Saudi pairs Saudi → Standard → English → Saudi; texts line by line with the English, then whole, twice. *Repeat aloud* leaves a pause after each item to say it. It keeps playing with the screen locked, and never checks you or changes progress. Arabic plays only from recordings
- **English voice**: the English meanings are pre-made mp3s in `audio/en/` (voice: Kokoro-82M, Apache-2.0), named by a hash of the text, with `audio/en/index.json` listing them, so they play with the screen locked too. After adding or changing lessons, run `python3 tools/make-en-audio.py <model> <voices>` (setup is at the top of the script; `node tools/en-list.mjs --check` shows what is missing). A meaning without a clip uses the phone's English voice
- `tools/check.mjs` — checks that every script parses and the course keys hold together (runs on GitHub for every push)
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
| Fonts in `fonts/` (Noto Naskh Arabic, Onest, Unbounded) | SIL Open Font License 1.1, see `fonts/LICENSE-*.txt` |
| Audio recordings (`jidr-audio.json`, `jidr-audio-2.json`, if present) | Not licensed. All rights remain with the person who recorded them. |

In short:
- **Code:** you may use, change and share it, including on a server, as long as your changed version stays under the AGPL and its source is offered to its users.
- **Lessons:** you may share and adapt them for non-commercial purposes, with credit, under the same license.
- **Recordings:** do not reuse them without the speaker's permission.

## How it was made

Built with AI assistance (Claude, by Anthropic). The design, learning approach and lesson selection were directed by natmartem, who also reviewed and curated every change and tested the app hands-on on a real device, reporting the bugs and inconsistencies that shaped each version. Purely machine-written parts may not be protected by copyright in some countries; the licenses above apply to everything that is.

Copyright © 2026 natmartem.
