# Jidr · English meaning audio for Listen ("Easy, with English"), as in Koren.
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# Makes one mp3 per English meaning (words, phrases, text lines, Saudi pairs) in audio/en/, named by the hash the app
# uses (enHash in index.html), plus audio/en/index.json listing them. Only new texts are made: rerun after adding lessons.
# The list comes from tools/en-list.mjs (needs puppeteer-core and Chrome, like tools/rec-list.mjs).
#
# Voice: Kokoro-82M (Apache-2.0, https://github.com/hexgrad/kokoro), voice af_heart, via kokoro-onnx (MIT).
# Setup, once:
#   pip install kokoro-onnx soundfile
#   curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx
#   curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
# Run from the repo root:  PUPPETEER_PATH=… python3 tools/make-en-audio.py /path/to/kokoro-v1.0.int8.onnx /path/to/voices-v1.0.bin
# Needs node and ffmpeg.
import json, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio", "en")
VOICE = "af_heart"

def speakable(t):
    t = re.sub(r"\s+", " ", t).strip()
    t = re.sub(r"\((m|masc\.?)\)", "(masculine)", t)
    t = re.sub(r"\((f|fem\.?)\)", "(feminine)", t)
    t = re.sub(r"^\((.*)\)\s*", r"\1: ", t)                # (reply) You too → reply: You too
    t = re.sub(r"\s*\(([^)]*)\)", r", \1,", t)             # hello (polite) → hello, polite,
    t = t.replace(" / ", " or ").replace("/", " or ").replace(";", ",")
    t = re.sub(r",(\s*,)+", ",", t)
    t = re.sub(r",\s*([.?!:]|$)", r"\1", t).strip(" ,:")
    t = re.sub(r"([?!.]),", r"\1", t)                       # How are you?, to a man → How are you? to a man
    return t

def main():
    model, voices = sys.argv[1], sys.argv[2]
    items = json.loads(subprocess.check_output(["node", os.path.join(ROOT, "tools", "en-list.mjs")], cwd=ROOT))
    os.makedirs(OUT, exist_ok=True)
    todo = [x for x in items if not os.path.exists(os.path.join(OUT, x["h"] + ".mp3"))]
    print(f"{len(items)} texts, {len(todo)} new")
    if todo:
        from kokoro_onnx import Kokoro
        import soundfile as sf
        k = Kokoro(model, voices)
        with tempfile.TemporaryDirectory() as tmp:
            for n, x in enumerate(todo, 1):
                samples, sr = k.create(speakable(x["t"]), voice=VOICE, speed=0.95, lang="en-us")
                wav = os.path.join(tmp, "a.wav")
                sf.write(wav, samples, sr)
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-ar", "22050", "-b:a", "48k",
                                os.path.join(OUT, x["h"] + ".mp3")], check=True)
                if n % 50 == 0: print(f"  {n}/{len(todo)}")
    have = sorted(f[:-4] for f in os.listdir(OUT) if f.endswith(".mp3"))
    with open(os.path.join(OUT, "index.json"), "w") as f:
        json.dump(have, f)
    print(f"audio/en/index.json: {len(have)} clips")

if __name__ == "__main__":
    main()
