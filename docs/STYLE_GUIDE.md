# Stil-Leitfaden „In This Town“ (verbindlich für alle Videos)

Abgeleitet aus zwei Referenzvideos des Nutzers (Roblox-inspirierte Kurzvideos, 9:16).
Nichts davon wird kopiert – keine fremden Figuren, Logos, Texte oder Stimmen. Es geht nur um
die *Qualitätsmerkmale*, die ein Video professionell wirken lassen.

## 1. Bild / Look

| Merkmal | Referenz | Umsetzung bei uns |
|---|---|---|
| Licht | hell, weich, gleichmäßig („high key“), kaum harte Schatten, Schatten aufgehellt | Grading `pop` (Tag) mit angehobenen Schatten, weniger Kontrast, weniger Vignette |
| Farben | kräftig, bunt, leicht pastellig, warm | Sättigung ~1.2, warmer Tint |
| Nacht | nie schwarz: violett-blauer Himmel, viele warme Lichterketten mit Glühen | Grading `night` aufgehellt + violett; Bloom für Lichter |
| Tiefenschärfe | Nahaufnahmen: Hintergrund leicht unscharf, Figur knackscharf | Tiefenschärfe-Pass, Fokus automatisch auf die Hauptfigur |
| Kamera | nah dran mit Weitwinkel (Figur füllt das Bild, Hände ragen zur Kamera), Untersicht, leichte Handkamera-Bewegung | `handheld`-Mikrobewegung bei jeder Einstellung; Nahaufnahmen mit größerem Bildwinkel |
| Schnitt | ~50 Schnitte in 90 s → **ein Schnitt alle 1,5–2 s** | 2–3 Einstellungen pro Satz (`at`) |
| Gesichter | große, glänzende Augen mit 2 Glanzpunkten, rosige Wangen, ausdrucksstarke Brauen, Mund weit offen bei Freude/Schreck | Augen mit Iris-Verlauf + 2 Glanzlichtern, Wangenrot bei freundlichen Gesichtern, Gesichtstextur 512 px (scharf in Nahaufnahmen) |
| Figuren | abgerundete Klötzchen, Kleidung mit Muster/Details (Namensschild, Aufdruck, Sprenkel) | bestehende Looks + Details (Badge, Kette, Jacke) nutzen |
| Effekte | leuchtende Goldmünzen, „+$1“-Texte mit Glühen, Funken, Sterne | Emissive Materialien + Bloom, Partikel |
| Welt | dicht gefüllt: Palmen, Laternen, Passanten, Läden, Schilder | Crowds + Requisiten in jeder Szene, nie leere Flächen |

## 2. Untertitel
- **Ein Wort** (max. 2) gleichzeitig, sehr groß, fett, abgerundete Schrift.
- Füllung gelb-grün/gelb, dicke schwarze Kontur + Schatten, Position leicht unter der Mitte.
- Schlüsselwörter farbig (gelb), Gefahr/Schock rot.

## 3. Ton / Stimme
- Erzähler: freundlicher junger YouTuber, warm, leicht energiegeladen, **nicht tief/ernst**.
  Referenz-Tonhöhe ~140–300 Hz (Median ~205 Hz), sehr bewegte Melodie, fließend, kaum Pausen.
- Emotion je Szene (`scene.emotion`), natürliche Schwankungen, Fragen heben an.
- Musik leise unter der Stimme (Ducking), Lautheit −14 LUFS.
- Details: `pipeline/voice_presets.py`, `pipeline/voice.py`.

## 4. Checkliste vor dem Rendern
1. Jede Szene: mindestens eine Nahaufnahme mit Gesicht + eine Totale.
2. Kein Schuss länger als ~3 s ohne Bewegung oder Schnitt.
3. Hintergrund nie leer oder schwarz (außer bewusst bei Horror-Momenten).
4. Standbilder prüfen (`--stills`), Kontaktbogen ansehen, dann rendern.

## Stimmen – verbindlicher Standard (ab 16.12.2026)
Wunsch des Nutzers: Stimmen müssen **menschlich** klingen, nicht nach Text-to-Speech.
- Immer die `H_*`-Presets aus `pipeline/voice_presets.py` verwenden (`H_EPISODE_VOICE`, `H_NARRATOR`, `H_MAX`, `H_FRIEND`, `H_GIRL`, `H_MOM`, `H_MANAGER`).
  Modell: Chatterbox Turbo, Sprachproben `assets/voices/h_*.wav` (aus den menschlich aufgenommenen Standardstimmen von Chatterbox abgeleitet).
- Emotionen über Turbo-Marken (automatisch aus `scene.emotion`; pro Szene überschreibbar mit `voice.tag`): `[happy]`, `[surprised]`, `[fear]`, `[angry]`, `[dramatic]`, `[laugh]`, `[crying]`, `[sigh]`, `[gasp]`, `[whispering]`.
- Kein Strecken / keine Tonhöhenänderung pro Satz (`no_stretch`). Nur wenn die Episode zu lang ist, höchstens ×1.15 – besser Text kürzen.
- Keine Kurzsätze („Day five.“, „Wait...“): ganze Sätze mit Kommas schreiben, sonst verspricht sich das Modell.
- Alte Presets (Kokoro-Proben, `NARRATOR`, `MAX` …) nicht mehr für neue Videos benutzen.

## Villa / Außenorte
- Orte nie „leer“: die Villa (`mansion`) hat jetzt Nachbarschaft (Hecke, Straße, parkende Autos, Nachbar-Villen, Häuser, Bäume, Skyline, Hügel). Neue Außen-Sets genauso mit Umgebung bauen.
