"""Chatterbox-Sprecher (MIT-Lizenz, lokal auf CPU) – wird von pipeline/voice.py in tools/cbenv gestartet.

Eingabe: JSON-Datei mit {"model": "standard"|"turbo", "jobs": [{text, out, prompt, tag, exaggeration, cfg_weight, temperature, seed}]}
(tag nur Turbo: Emotions-/Geräusch-Marke wie "[happy]" oder "[laugh]", wird vor den Text gesetzt, aber nicht geprüft)
Ausgabe: WAV-Dateien (24 kHz) an den angegebenen Pfaden. Bereits vorhandene Dateien werden übersprungen (Cache).

Qualitätskontrolle: jeder Satz wird mit Whisper (faster-whisper, small.en) zurückgelesen. Weicht der Text zu
stark ab (verschluckte/erfundene Wörter), wird er mit neuem Zufallswert neu erzeugt; der beste Versuch bleibt.
"""
import json, os, re, sys, time

os.environ.setdefault("HF_HUB_DISABLE_XET", "1")  # Xet-Speicher ist im Netz nicht freigegeben → klassischer Download
import torch
import torchaudio as ta

torch.set_num_threads(max(1, os.cpu_count() or 4))
spec = json.load(open(sys.argv[1]))
todo = [j for j in spec["jobs"] if not os.path.exists(j["out"])]
if not todo:
    sys.exit(0)
if spec.get("model") == "turbo":
    from chatterbox.tts_turbo import ChatterboxTurboTTS as M
else:
    from chatterbox.tts import ChatterboxTTS as M
model = M.from_pretrained(device="cpu")

try:
    from faster_whisper import WhisperModel
    asr = WhisperModel("small.en", device="cpu", compute_type="int8")
except Exception as e:  # ohne Prüfung weiterarbeiten
    print(f"⚠️  Whisper nicht verfügbar ({e}) – keine Textprüfung", flush=True)
    asr = None

NUM = {"0": "zero", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six", "7": "seven", "8": "eight", "9": "nine"}


def words(t):
    t = t.lower().replace("’", "'")
    t = re.sub(r"\d", lambda m: " " + NUM[m.group()] + " ", t)
    return re.findall(r"[a-z']+", t)


def wer(ref, hyp):
    r, h = words(ref), words(hyp)
    if not r:
        return 0.0
    d = list(range(len(h) + 1))
    for i in range(1, len(r) + 1):
        prev, d[0] = d[0], i
        for k in range(1, len(h) + 1):
            cur = d[k]
            d[k] = min(d[k] + 1, d[k - 1] + 1, prev + (r[i - 1] != h[k - 1]))
            prev = cur
    return d[len(h)] / len(r)


t0 = time.time()
for n, j in enumerate(todo, 1):
    kw = {k: j[k] for k in ("exaggeration", "cfg_weight", "temperature") if k in j}
    best = None
    for attempt in range(3):
        torch.manual_seed(j.get("seed", 0) + attempt * 101)
        say = (j["tag"] + " " + j["text"]) if j.get("tag") else j["text"]  # Turbo: [happy], [laugh], [crying] …
        if spec.get("model") == "turbo":
            kw = {k: v for k, v in kw.items() if k == "temperature"}
        wav = model.generate(say, audio_prompt_path=j.get("prompt"), **kw)
        tmp = j["out"] + ".tmp.wav"
        ta.save(tmp, wav, model.sr)
        dur = wav.shape[-1] / model.sr
        err = 0.0
        if asr is not None:
            segs, _ = asr.transcribe(tmp, beam_size=1, language="en")
            heard = " ".join(s.text for s in segs)
            err = wer(j["text"], heard)
        # zu lang = Gestammel/Halluzination
        n_words = max(1, len(words(j["text"])))
        if dur > 1.2 + n_words * 0.75:
            err += 0.5
        if best is None or err < best[0]:
            if best is not None and os.path.exists(best[1]):
                os.remove(best[1])
            keep = j["out"] + f".try{attempt}.wav"
            os.replace(tmp, keep)
            best = (err, keep)
        else:
            os.remove(tmp)
        if err <= 0.15:
            break
        print(f"   ↻ Abweichung {err:.0%} – neuer Versuch", flush=True)
    os.replace(best[1], j["out"])
    print(f"[{n}/{len(todo)}] {time.time() - t0:.0f}s  Fehler {best[0]:.0%}  {j['text'][:50]}", flush=True)
