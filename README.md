# in-this-town-videos

Automatisierte Produktion von „In This Town“-Kurzvideos (Englisch, 9:16, 45–60 s, MP4):
Geschichte → KI-Erzählerstimme → Untertitel → 3D-Szenen → Musik/SFX → fertiges Video.
Alles läuft mit kostenloser Open-Source-Software, ohne bezahlte APIs.

## Stand

| Phase | Inhalt | Status |
|---|---|---|
| 1 | Grundgerüst, Episode-Schema, Stimme (Kokoro), Untertitel, MP4-Export | ✅ |
| 2 | 3D: Klötzchenfiguren, Umgebungen, Requisiten, Animation, Kamera (Three.js, headless Chromium) | ✅ |
| 3 | Musik + Soundeffekte (lizenzfrei selbst synthetisiert), Ducking, Effekte, Abspann | ✅ |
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

Episoden: `laughing-costs-a-dollar` (Stadt, Geldglas), `the-warrior-who-never-fights` (Wikinger, eigene Geschichte), `mogging-makes-you-rich` (Mogging, Goldaura, Geldregen, Villa, Abspann), `everyone-has-a-secret-rank` (Zukunftsstadt, Rang-Hologramme, Admin), `i-stole-the-kings-secret-power` (Part 2 zu Mogging: King, Helikopter, Energie-Duell, God Mode), `the-king-turned-everyone-into-brainrots` (Part 3: Brainrot-Virus, Six-Seven-Tänzer, Boss LEVEL 67, Infinite Rizz, Portal), `every-time-i-say-six-seven-i-get-rich` (eigenständig, erstes Video mit neuer Grafik: detaillierte Stadt, Villa, Boutique, Dach, Autounfall, Standbild-Ende).

| Befehl | Zweck |
|---|---|
| `make <ep>` | alles: prüfen → Stimme → Cues → Untertitel → 3D → Tonmischung → MP4 (Cloud: ~15 min pro 60-s-Video mit Nachbearbeitung) |
| `make <ep> --draft` | schnelle Vorschau in halber Auflösung |
| `make <ep> --no-3d` | ohne 3D (Platzhalter-Bild, ~1 min) – zum Prüfen von Text und Timing |
| `stills <ep>` | ein Standbild pro Szene nach `build/stills/` – zum schnellen Prüfen von Bildausschnitten |
| `validate`, `voice`, `cues`, `subs`, `render`, `mix`, `compose` | Einzelschritte |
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
| Orte (`setting`) | `town_square`, `street`, `park`, `town_hall`, `house_interior`, `school`, `shop`, `viking_village`, `shore`, `farm`, `mansion`, `penthouse`, `neo_city` (Zukunftsstadt), `neo_plaza` (Platz mit Rangliste), `system_void` (Inneres des Systems) |
| Tageszeit | `morning`, `day`, `evening`, `night` (Licht, Himmel, beleuchtete Fenster), `black_sky` (schwarzer Himmel, goldener Horizont) |
| Kamera | `wide`, `medium`, `close_up`, `dolly_in`, `dolly_out`, `orbit`, `pan`, `top_down`, `low_angle`, `tracking`, `over_shoulder`, `punch_in` (Ruck aufs Gesicht), `dutch` (schräg), `drone` (Anflug von oben), `rank_shot` (Gesicht + Rang-Hologramm) |
| Aktionen | `idle`, `walk`, `run`, `wave`, `point`, `jump`, `cheer`, `shocked`, `talk`, `laugh`, `angry`, `sad`, `sit`, `dance`, `fight`, `kneel`, `mog` (überlegen, Arme verschränkt, leuchtende Augen), `mogged` (schrumpft), `flex`, `evil`, `touch` (Hand ausstrecken) |
| In der Hand (`holding`) | `sword`, `wooden_sword`, `axe`, `shield`, `sword_and_shield`, `torch` |
| Positionen | `center`, `left`, `right`, `front(_left/_right)`, `back(_left/_right)`, `far_left`, `far_right`, `near_left`/`near_right` (nah beieinander, z. B. für `touch`) |
| Requisiten | `money_jar`, `coins`, `money_bag`, `sign` (mit `text`), `podium`, `dog` (mit `sweater`), `banana`, `banana_peel`, `potato_cloud`, `cloud`, `car`, `tree`, `bench`, `lamp_post`, `table`, `desk`, `chair`, `sofa`, `tv`, `bed`, `plant`, `fountain`, `statue`, `flag`, `cake`, `ball`, `phone`, `books`, `fence`, `counter`, `shelf`, `trash_can`, `longship`, `campfire`, `barrel`, `haystack`, `wheat_field`, `feast_table`, `weapon_pile`, `sports_car` (mit `color`), `money_stack`, `gold_bars`, `palm`, `throne`, `helicopter` (Rotor dreht sich; mit `id` für `land`) |

Figuren werden in `cast` definiert (`look`: `skin`, `shirt`, `pants`, `hair`, `hair_style`, `face`, `accessory`, `beard`, `chain`, `tie`, `cape`);
eine Szene kann `look` pro Figur überschreiben, `facing` (`camera` oder andere Figur) setzt die Blickrichtung.
Accessoires: `glasses`, `sunglasses`, `cap`, `top_hat`, `crown`, `bow`, `viking_helmet`, `hood`. Gesichter u. a. `smug`, `mog`, `evil`, `admin` (ohne Mund, leuchtende Augen).
Fehlende Werte werden aus der `id` reproduzierbar gewählt. Die Figur-IDs `townsfolk`, `crowd`, `villagers`, `kids`, `raiders`, `warriors` usw. erzeugen eine Menge;
sie übernimmt Helm/Bart/Frisur aus ihrem `cast`-Eintrag und `holding` aus der Szene.

### Schneller Schnitt, Effekte, Ton

```json
"shots":   [{ "camera": "medium" }, { "camera": "punch_in", "focus": "max" }],   // eine Einstellung pro Satz
"music":   "drop",                                                               // Musikabschnitt ab dieser Szene
"effects": [{ "type": "gold_aura", "target": "max", "on_word": "stared" },
            { "type": "money_stream", "from": "chad", "to": "max", "on_word": "flew", "duration": 2.5 },
            { "type": "money_rain", "at": 0.5 }, { "type": "shake", "on_word": "jawline" }],
"sfx":     [{ "name": "vine_boom", "on_word": "stared" }]
```

`on_word` = genau dann, wenn der Sprecher das Wort sagt (`nth`, `offset_s` optional); `at` = Sekunden ab Szenenbeginn.
Musikabschnitte: `intro`, `build`, `drop`, `tension`, `break`, `reveal`, `silence`.
Soundeffekte: `vine_boom`, `bling`, `coin`, `cha_ching`, `whoosh`, `riser`, `impact`, `heartbeat`, `honk`, `sad_trombone`,
`record_scratch`, `glitch`, `bass_drop`, `car_horn`, `final_hit`, `rank_up`, `power_down`, `blip`, `teleport`, `alarm`, `explosion`.
Auf Episodenebene: `music.track: "synth:dramatic"` oder `"synth:cyber"` (selbst erzeugt, lizenzfrei), `voice.pace: "fast"` (kürzere Pausen),
`caption_keywords` (immer gelb in den Untertiteln), `end_card` (`text`, `duration`: Schwarzbild mit Text am Ende).

### Ränge (Hologramme über dem Kopf)

Figuren bekommen `"rank"`: `unranked`, `bronze`, `silver`, `gold`, `diamond`, `admin`, `system_owner`, `unknown`
(bei Mengen auch `random`). Effekte dazu:

```json
{ "type": "rank_steal", "from": "butler", "to": "max", "rank": "bronze", "on_word": "jumped" },
{ "type": "rank_set", "target": "max", "rank": "system_owner", "on_word": "system" },
{ "type": "appear", "target": "admin", "on_word": "appeared" },
{ "type": "glitch", "on_word": "glitched", "duration": 0.8 },
{ "type": "action", "target": "max", "action": "flex", "on_word": "head" }
```

`action` wechselt die Aktion einer Figur (oder einer ganzen Menge) mitten in der Szene; `gold_aura` hat optional `color`.
Dialog mit anderer Stimme: in der Szene `"voice": { "name": "am_onyx", "speed_factor": 0.82 }`.

### Geld, Kampf, Weltuntergang

Figuren bekommen `"money": 12000000` (Kontostand über dem Kopf, unter 3 Mio. rot). Effekte:

```json
{ "type": "money_set", "target": "max", "value": 5000000, "rate": 350000, "on_word": "five" },   // rate = $/s Abfluss
{ "type": "money_set", "target": "max", "mode": "infinite", "on_word": "mode" },
{ "type": "sky_black", "on_word": "until", "duration": 1.1 },
{ "type": "land", "target": "heli", "at": 0, "duration": 2.6, "height": 36 },
{ "type": "energy_clash", "from": "max", "to": "king", "at": 0, "duration": 6, "bias": -0.3 },
{ "type": "explosion", "pos": [-14, 12, -24], "scale": 1.5, "color": "#b06bff", "on_word": "shook" },
{ "type": "disintegrate", "on_word": "vanishing", "duration": 6.5, "keep": ["max"] }
```

### Brainrots (Part 3)

Aussehen: `"size": 2.6` (Riesen; Kameras rahmen automatisch weiter), Gesichter `derp` und `shadow`, Masse mit `"palette": "neon"`.
Aktionen `six_seven` und `rizz`. Ränge `level67`, `infinite_rizz`, `brainrot`. Figuren-`offset: [x,y,z]` verschiebt vom Anker. Effekte (renderer/src/brainrot.js):

```json
{ "type": "swap", "from": "bob", "to": "bob67", "on_word": "turned" },          // Verwandlung mit Puff + Konfetti
{ "type": "throw", "target": "max", "duration": 2, "height": 8, "land_at": [-12, 0, -6] },
{ "type": "projectiles", "from": "boss", "to": "max", "count": 14, "duration": 3 },  // fliegende "67"
{ "type": "hearts", "target": "max", "duration": 4 },
{ "type": "portal", "pos": [0, 13, -20], "radius": 12 }
```

### Grafik (seit dem Qualitäts-Upgrade)

- **Nachbearbeitung** (`renderer/src/post.js`): Umgebungsverdeckung (GTAO), Bloom, Kantenglättung (SMAA), Farbstimmung
  je Szene (`"grade": "neutral" | "warm" | "gold" | "cool" | "night" | "drama"`), Vignette, leichtes Filmkorn.
  Metall und Glas spiegeln eine Umgebungskarte. Abschalten (schneller): `node renderer/render.mjs <ep> --no-post`.
- **Texturen** (`textures.js`): selbst erzeugte Backstein-, Putz-, Asphalt-, Gehweg-, Dachziegel-, Holz-, Marmor- und
  Markisenmuster mit Relief.
- **Neue Kulissen** (`town.js`): `main_street` (Straße mit Läden und Wohnhäusern auf beiden Seiten, Kreuzung mit
  Querverkehr, Passanten, die aus Ladentüren kommen, Stadtmobiliar, Skyline, Rathaus), `mansion_interior` (Marmor,
  Freitreppe, Kronleuchter), `boutique` (Goldketten-Vitrinen, Kleiderständer, Sportwagen-Bühne: Position `car_stage`),
  `mansion_roof` (Dachterrasse über der Stadt). Statische Teile werden pro Material verschmolzen → schnell.
- **Animation**: Schrittlänge passt zur Laufgeschwindigkeit (keine rutschenden Füße), Laufwege beschleunigen und
  bremsen, Aktionswechsel werden 0,25 s überblendet.

### Comedy-Effekte

```json
{ "type": "comic_text", "text": "SOLD!", "pos": [0, 14, -16], "star": true, "color": "#ff3b3b", "size": 12, "on_word": "mansion" },
{ "type": "comic_text", "text": "LOAN", "screen": [0, 0.5], "size": 8, "on_word": "loan" },   // fest im Bild
{ "type": "car_crash", "pos": [0, 0, -14], "on_word": "crashed", "offset_s": -1.3, "duration": 1.3 },
{ "type": "money_set", "target": "max", "value_to": 100000, "duration": 1.0, "on_word": "seven" },  // zählt hoch
{ "type": "money_set", "target": "max", "mode": "minus_infinite", "on_word": "minus" },
{ "type": "money_rain", "wind": 4, "count": 220, "at": 0 },          // Scheine wirbeln durch die Straße
{ "type": "flash", "on_word": "seven", "color": "#fff3b0", "duration": 0.3 },
{ "type": "freeze", "on_word": "what", "offset_s": 0.15 }             // Standbild ab hier
```

Ende als Standbild statt Schwarzbild: `"end_card": {"text": "WHAT?!", "duration": 2.4, "mode": "freeze"}`.
Musik `synth:fun` (fröhlicher Four-on-the-floor-Beat), neue SFX `boing`, `crash`, `airhorn`, `pop`, `slide_up`, `slide_down`.
Langgezogene Schreie über Lautschrift: `"voice": {"speed_factor": 0.8, "phonemes": "sˈɪɪɪɪks... sˈɛɛɛɛvən!"}`.
Mengen: `{"id": "townsfolk", "action": "six_seven", "count": 18}`.

## Aufbau

```
episodes/<id>/episode.json   Geschichte + Szenen
episodes/<id>/build/         erzeugt (nicht in Git): voice.wav, timings.json, subtitles.ass, video.mp4, final.mp4
pipeline/                    Python: voice.py (Kokoro), cues.py (Zeitpunkte), sound.py (Musik/SFX-Synthese), mix.py, subtitles.py (ASS), compose.py (ffmpeg), doctor.py
renderer/                    3D: render.mjs (Steuerung), browser.mjs (headless Chromium), page.html
renderer/src/                Three.js: director.js, character.js, sets.js, props.js, camera.js, effects.js, ranks.js, battle.js, brainrot.js, comedy.js, town.js, textures.js, post.js, environment.js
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
