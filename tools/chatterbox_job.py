"""Chatterbox-Sprecher (MIT-Lizenz, lokal auf CPU) – wird von pipeline/voice.py in tools/cbenv gestartet.

Eingabe: JSON-Datei mit {"model": "standard"|"turbo", "jobs": [{text, out, prompt, exaggeration, cfg_weight, temperature, seed}]}
Ausgabe: WAV-Dateien (24 kHz) an den angegebenen Pfaden. Bereits vorhandene Dateien werden übersprungen (Cache).
"""
import json, os, sys, time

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
t0 = time.time()
for n, j in enumerate(todo, 1):
    torch.manual_seed(j.get("seed", 0))
    kw = {k: j[k] for k in ("exaggeration", "cfg_weight", "temperature") if k in j}
    wav = model.generate(j["text"], audio_prompt_path=j.get("prompt"), **kw)
    tmp = j["out"] + ".tmp.wav"
    ta.save(tmp, wav, model.sr)
    os.replace(tmp, j["out"])
    print(f"[{n}/{len(todo)}] {time.time() - t0:.0f}s  {j['text'][:50]}", flush=True)
