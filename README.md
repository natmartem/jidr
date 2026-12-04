# Jidr · جذر

A small installable web app for learning Arabic through roots and patterns: letters grouped by shape and by sound, syllables, high-frequency words and everyday phrases, with drills and spaced review. It runs fully offline once opened, and progress stays on the device.

- `index.html` — the app
- `course.js` — the lessons (letters, lessons, words, phrases, patterns, easy-reading texts, fun facts; each lesson is a topic, a set of words, or a principle, a rule, and a principle's lesson is built from its wiki concept), and `combo`: tables the app crosses to build new sentences only from words and grammar already learned (verbs × people × things and places, adjectives, where-questions, not, yes/no questions, time words), plus replies and everyday situations
- Wiki (the Wiki tab, or tap any Arabic word anywhere): six family hubs (Script, Sounds, Word building, Grammar, Vocabulary, Saudi & Standard), each with its main table, its concepts and how practice is going; pages for every letter, word, phrase, root, pattern, theme and concept, all linked, with fun facts on culture, history, faith and language parallels. Nouns show their gender, plural and my/your/his… forms; root pages show every real word of the root and, for verbs, past and present for each person; Saudi words are always marked next to their Standard twin; words met only inside a set phrase have a page too. Reading it never changes progress
- Practice: Review, then every drill grouped by family, then Progress on two axes: what you know (one row per family, against a research-based line of about 85%) and how you use it (Read, Hear, Spell, Build, Reply). Every answer counts toward the pages it tests and one ability; a wrong pick also names the page that slipped, and it shows up in that page's mix-ups
- Listen and repeat (Practice tab): hands-free with headphones. Your recordings play in order with a pause after each one to say it aloud; texts and dialogues whole, then line by line, then whole again; Saudi next to Standard. It keeps playing with the screen locked, and it never checks you or changes progress. Only recorded items play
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
| Fonts in `fonts/` (Noto Naskh Arabic, Onest, Unbounded) | SIL Open Font License 1.1, see `fonts/LICENSE-*.txt` |
| Audio recordings (`jidr-audio.json`, `jidr-audio-2.json`, if present) | Not licensed. All rights remain with the person who recorded them. |

In short:
- **Code:** you may use, change and share it, including on a server, as long as your changed version stays under the AGPL and its source is offered to its users.
- **Lessons:** you may share and adapt them for non-commercial purposes, with credit, under the same license.
- **Recordings:** do not reuse them without the speaker's permission.

## How it was made

Built with AI assistance (Claude, by Anthropic). The design, learning approach and lesson selection were directed by natmartem, who also reviewed and curated every change and tested the app hands-on on a real device, reporting the bugs and inconsistencies that shaped each version. Purely machine-written parts may not be protected by copyright in some countries; the licenses above apply to everything that is.

Copyright © 2026 natmartem.
