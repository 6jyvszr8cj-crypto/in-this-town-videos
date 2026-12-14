# in-this-town-videos

Automatisierte Produktion von „In This Town“-Kurzvideos (Englisch, 9:16, 45–60 s, MP4):
Geschichte → KI-Erzählerstimme → Untertitel → 3D-Szenen → Musik/SFX → fertiges Video.
Alles läuft mit kostenloser Open-Source-Software, ohne bezahlte APIs.

## Stand

| Phase | Inhalt | Status |
|---|---|---|
| 1 | Grundgerüst, Episode-Schema, Stimme (Kokoro), Untertitel, MP4-Export | ✅ |
| 2 | 3D: Klötzchenfiguren, Umgebungen, Requisiten, Animation, Kamera (Three.js, headless Chromium) | ✅ |
| 3 | Musik + Soundeffekte (CC0), Ducking | ⏳ |
| 4 | Geschichten-Generator, GitHub Actions („Video auf Knopfdruck“ vom iPad) | ⏳ |
| 5 | Mac-Einrichtung (Ollama, GPU-Rendering) | ⏳ |

## Einrichtung

```bash
bash scripts/setup.sh                    # Python-venv, Kokoro-Modell (~350 MB), Three.js, ggf. Playwright
./.venv/bin/python -m pipeline doctor    # prüft alle Installationen einzeln
```

Voraussetzungen: `ffmpeg` (mit libass), `node` ≥ 20, `python3` ≥ 3.10.
Auf dem Mac: `brew install ffmpeg node python`.

## Ein Video erzeugen

```bash
./.venv/bin/python -m pipeline make episodes/laughing-costs-a-dollar
# → episodes/laughing-costs-a-dollar/build/final.mp4
```

Episoden: `laughing-costs-a-dollar` (Stadt, Geldglas), `the-warrior-who-never-fights` (Wikinger, eigene Geschichte).

| Befehl | Zweck |
|---|---|
| `make <ep>` | alles: prüfen → Stimme → Untertitel → 3D → MP4 (Cloud: ~5 min pro 60-s-Video) |
| `make <ep> --draft` | schnelle Vorschau in halber Auflösung |
| `make <ep> --no-3d` | ohne 3D (Platzhalter-Bild, ~1 min) – zum Prüfen von Text und Timing |
| `stills <ep>` | ein Standbild pro Szene nach `build/stills/` – zum schnellen Prüfen von Bildausschnitten |
| `validate`, `voice`, `subs`, `render`, `compose` | Einzelschritte |
| `doctor` | Installationsprüfung |

`voice` passt das Sprechtempo automatisch an, bis die Länge in `duration.min`–`duration.max` liegt
(Standard 45–60 s; Tempo-Bereich 0.85–1.25); reicht das nicht, warnt die Pipeline.
Faustregel bei Tempo 1.0: **~125 Wörter ≈ 45 s, ~160 Wörter ≈ 60 s**.

## Eine Episode schreiben

`episodes/<id>/episode.json` – das Schema `schema/episode.schema.json` legt alle erlaubten Werte fest.
Jede Szene hat Erzähltext, Ort, Tageszeit, Kamera, Figuren mit Aktion/Position und Requisiten:

```json
{
  "id": "pay",
  "narration": "He dropped one hundred dollars into the jar ...",
  "setting": "town_hall",
  "time_of_day": "day",
  "camera": "close_up",
  "focus": "max",
  "characters": [{ "id": "max", "action": "laugh", "position": "left" }],
  "props": [{ "type": "money_jar", "position": "back", "offset": [0, 0, -2] }]
}
```

| Bereich | Werte |
|---|---|
| Orte (`setting`) | `town_square`, `street`, `park`, `town_hall`, `house_interior`, `school`, `shop`, `viking_village`, `shore`, `farm` |
| Tageszeit | `morning`, `day`, `evening`, `night` (Licht, Himmel, beleuchtete Fenster) |
| Kamera | `wide`, `medium`, `close_up`, `dolly_in`, `dolly_out`, `orbit`, `pan`, `top_down`, `low_angle`, `tracking`, `over_shoulder` |
| Aktionen | `idle`, `walk`, `run`, `wave`, `point`, `jump`, `cheer`, `shocked`, `talk`, `laugh`, `angry`, `sad`, `sit`, `dance`, `fight`, `kneel` |
| In der Hand (`holding`) | `sword`, `wooden_sword`, `axe`, `shield`, `sword_and_shield`, `torch` |
| Positionen | `center`, `left`, `right`, `front(_left/_right)`, `back(_left/_right)`, `far_left`, `far_right` |
| Requisiten | `money_jar`, `coins`, `money_bag`, `sign` (mit `text`), `podium`, `dog` (mit `sweater`), `banana`, `banana_peel`, `potato_cloud`, `cloud`, `car`, `tree`, `bench`, `lamp_post`, `table`, `desk`, `chair`, `sofa`, `tv`, `bed`, `plant`, `fountain`, `statue`, `flag`, `cake`, `ball`, `phone`, `books`, `fence`, `counter`, `shelf`, `trash_can`, `longship`, `campfire`, `barrel`, `haystack`, `wheat_field`, `feast_table`, `weapon_pile` |

Figuren werden in `cast` definiert (`look`: `skin`, `shirt`, `pants`, `hair`, `hair_style`, `face`, `accessory`, `beard`).
Accessoires: `glasses`, `cap`, `top_hat`, `crown`, `bow`, `viking_helmet`, `hood`.
Fehlende Werte werden aus der `id` reproduzierbar gewählt. Die Figur-IDs `townsfolk`, `crowd`, `villagers`, `kids`, `raiders`, `warriors` usw. erzeugen eine Menge;
sie übernimmt Helm/Bart/Frisur aus ihrem `cast`-Eintrag und `holding` aus der Szene.

## Aufbau

```
episodes/<id>/episode.json   Geschichte + Szenen
episodes/<id>/build/         erzeugt (nicht in Git): voice.wav, timings.json, subtitles.ass, video.mp4, final.mp4
pipeline/                    Python: voice.py (Kokoro), subtitles.py (ASS), compose.py (ffmpeg), doctor.py
renderer/                    3D: render.mjs (Steuerung), browser.mjs (headless Chromium), page.html
renderer/src/                Three.js: director.js, character.js, sets.js, props.js, camera.js, environment.js
assets/                      Schriften, Musik, SFX – jede Datei in assets/LICENSES.md eintragen
models/                      Kokoro-Modelle (von setup.sh geladen, nicht in Git)
```

### Datenfluss

1. **Stimme** – jeder Satz wird einzeln mit Kokoro vertont → exakte Satz-/Szenenzeiten in `timings.json`.
2. **Untertitel** – 1–3 Wörter, Großbuchstaben, aktives Wort gelb, Position frei von Shorts-Bedienelementen.
3. **3D** – `renderer/render.mjs` öffnet mehrere headless-Chromium-Instanzen parallel; jede rendert einen
   Zeitabschnitt Bild für Bild (feste Zeitschritte → reproduzierbar) und schickt PNGs an ffmpeg → `video.mp4`.
   Szenenwechsel = harter Schnitt am Szenenbeginn laut `timings.json`.
4. **Compose** – Bild + Untertitel + Ton (Sprach-Kompressor, 2-Pass-Loudnorm −14 LUFS, Stereo) →
   H.264/AAC, 1080×1920, 30 fps, `+faststart`.

Renderer-Leistung: Cloud (Software-WebGL, 4 Kerne) ≈ 130 ms/Bild mit 3 Workern → ~4 min für 60 s.
Auf dem Mac wird automatisch die GPU genutzt (`RENDER_GPU=0/1` überschreibt die Erkennung).

### Stimmen

Englische Kokoro-Stimmen, z. B. `am_michael` (Standard), `am_adam`, `am_onyx`, `bm_george`, `bm_lewis`, `af_heart`, `bf_emma`.
In `episode.json` unter `voice.name` einstellen.

## Lizenzen

- Kokoro-82M: Apache-2.0 · kokoro-onnx: MIT · Three.js: MIT · Playwright: Apache-2.0 · Inter: OFL-1.1
- Alle 3D-Figuren, Orte und Requisiten werden per Code erzeugt – keine fremden Modelle.
- Stil ist „Roblox-ähnlich“ (Klötzchenfiguren), verwendet aber **keine** Roblox-Namen, -Logos oder -Assets.
