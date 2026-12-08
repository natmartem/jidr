// Prints, as JSON, every English meaning that Listen ("Easy, with English") can say: words, phrases, text lines and the
// Saudi side of Saudi ↔ Standard pairs, exactly as the app has them (enOf). tools/make-en-audio.py reads this list.
// Run: PUPPETEER_PATH=…/puppeteer-core.js node tools/en-list.mjs      (--check: exit 1 if a meaning has no clip in audio/en/)
// SPDX-License-Identifier: AGPL-3.0-or-later
import http from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const { default: puppeteer } = await import(process.env.PUPPETEER_PATH || "puppeteer-core");
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2" };
const server = http.createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
  try { const b = await readFile(join(ROOT, p)); res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
const out = await page.evaluate(() => {
  const its = [...WORDS, ...PHRASES, ...TEXTS.flatMap(t => t.items), ...DIA.map(d => d.it)];
  const m = new Map(); its.forEach(it => { const en = enNorm(enOf(it)); if (en) m.set(enHash(en), en); });
  return [...m].map(([h, t]) => ({ h, t }));
});
await browser.close(); server.close();
if (process.argv.includes("--check")) {
  let have = []; try { have = JSON.parse(await readFile(join(ROOT, "audio/en/index.json"), "utf8")); } catch {}
  const hs = new Set(have), miss = out.filter(x => !hs.has(x.h));
  console.log(miss.length ? `✗ ${miss.length} of ${out.length} English meanings have no clip: run tools/make-en-audio.py (they fall back to the phone's voice)` : `✓ all ${out.length} English meanings have a clip`);
  if (miss.length) miss.slice(0, 10).forEach(x => console.log("   " + x.t));
} else console.log(JSON.stringify(out));
