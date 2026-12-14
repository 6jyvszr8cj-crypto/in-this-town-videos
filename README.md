# in-this-town-videos

Automatisierte Produktion von „In This Town“-Kurzvideos (Englisch, 9:16, 45–60 s, MP4):
Geschichte → KI-Erzählerstimme → Untertitel → 3D-Szenen → Musik/SFX → fertiges Video.
Alles läuft mit kostenloser Open-Source-Software, ohne bezahlte APIs.

## Stand

| Phase | Inhalt | Status |
|---|---|---|
| 1 | Grundgerüst, Episode-Schema, Stimme (Kokoro), Untertitel, MP4-Export mit Platzhalter-Bild | ✅ |
| 2 | 3D: Klötzchenfiguren, Umgebungen, Animation, Kamera (Three.js, headless Chromium) | ⏳ |
| 3 | Musik + Soundeffekte (CC0), Ducking | ⏳ |
| 4 | Geschichten-Generator, GitHub Actions („Video auf Knopfdruck“ vom iPad) | ⏳ |
| 5 | Mac-Einrichtung (Ollama, GPU-Rendering) | ⏳ |

## Einrichtung

```bash
bash scripts/setup.sh          # Python-venv, Kokoro-Modell (~350 MB), Three.js
```

Voraussetzungen: `ffmpeg` (mit libass), `node` ≥ 20, `python3` ≥ 3.10.
Auf dem Mac: `brew install ffmpeg node python`.

## Ein Video erzeugen

```bash
./.venv/bin/python -m pipeline make episodes/laughing-costs-a-dollar
# → episodes/laughing-costs-a-dollar/build/final.mp4
```

Einzelschritte: `validate`, `voice`, `subs`, `compose` (gleiche Syntax).
`voice` passt das Sprechtempo automatisch an, bis die Länge in `duration.min`–`duration.max` liegt
(Standard 45–60 s; Tempo-Bereich 0.85–1.25);
reicht das nicht, warnt die Pipeline und der Text muss gekürzt/verlängert werden.
Faustregel bei Tempo 1.0: **~125 Wörter ≈ 45 s, ~160 Wörter ≈ 60 s**.

## Aufbau

```
episodes/<id>/episode.json   Geschichte + Szenen (Schema: schema/episode.schema.json)
episodes/<id>/build/         erzeugt (nicht in Git): voice.wav, timings.json, subtitles.ass, final.mp4
pipeline/                    Python: voice.py (Kokoro), subtitles.py (ASS), compose.py (ffmpeg)
renderer/                    Three.js-Renderer (Phase 2)
assets/                      Schriften, Musik, SFX – jede Datei in assets/LICENSES.md eintragen
models/                      Kokoro-Modelle (von setup.sh geladen, nicht in Git)
```

### Datenfluss

1. **Stimme** – jeder Satz wird einzeln mit Kokoro vertont → exakte Satz-/Szenenzeiten in `timings.json`
   (Wortzeiten innerhalb eines Satzes per Silben geschätzt).
2. **Untertitel** – 1–3 Wörter, Großbuchstaben, aktives Wort gelb, Position frei von Shorts-Bedienelementen.
3. **Compose** – nutzt `build/frames/*.png` (ab Phase 2), sonst Platzhalter-Farbflächen pro Szene;
   Ton: Sprach-Kompressor + 2-Pass-Loudnorm (Ziel −14 LUFS); H.264/AAC, 1080×1920, 30 fps, `+faststart`.

### Stimmen

Englische Kokoro-Stimmen, z. B. `am_michael` (Standard), `am_adam`, `am_onyx`, `bm_george`, `bm_lewis`, `af_heart`, `bf_emma`.
In `episode.json` unter `voice.name` einstellen.

## Lizenzen

- Kokoro-82M: Apache-2.0 · kokoro-onnx: MIT · Three.js: MIT · Inter: OFL-1.1
- Stil ist „Roblox-ähnlich“, verwendet aber **keine** Roblox-Namen, -Logos oder -Assets.
