# Arbeitsstand (zum Weitermachen)

## Blink-Video „In this town, nobody is allowed to blink after 6 PM" – fast fertig
- Episode: `episodes/nobody-is-allowed-to-blink/episode.json` (35 Szenen, Loop ohne Abspann)
- Erzeugt aus `scripts/make_blink_episode.py` (Text exakt wie vorgegeben; Stimme am_michael, max. Tempo 1.32).
- Stand: Stimme (57,7 s), Cues und Untertitel waren erzeugt, Probebilder geprüft und gut.
- **Nächster Schritt:** nur noch rendern und zusammenbauen (Laufzeit ca. 35–40 min):
  ```
  python scripts/make_blink_episode.py          # episode.json neu schreiben (optional)
  python -m pipeline voice episodes/nobody-is-allowed-to-blink
  python scripts/make_blink_episode.py          # passt die Loop-Drehung an die Länge der letzten Szene an
  python -m pipeline cues episodes/nobody-is-allowed-to-blink
  python -m pipeline subs episodes/nobody-is-allowed-to-blink
  python -m pipeline render episodes/nobody-is-allowed-to-blink
  python -m pipeline mix episodes/nobody-is-allowed-to-blink
  python -m pipeline compose episodes/nobody-is-allowed-to-blink
  ```
- Neue Bausteine: `renderer/src/blink.js` (Monster-Kopf-Set, world_flip, antigravity, fly, blow_away, fall_in, monster),
  Kamera `path`, Gesichter stare/closed/strain/cry, Aktionen stare/blink/resist/glasses_on/float/whisper/phone/cry,
  Requisiten cat/pizza/moving_truck/boxes, Look `hoodie`/`backpack`/`messy`, rote Untertitel (`caption_keywords_red`),
  neue Sounds buzz/tick/lock/inhale/rumble/bloop/sneeze_blast.

## Follower-Video „My followers buy me everything" – pausiert
- Bausteine liegen in `renderer/src/social.js` (Follower/Geld-Anzeige `hud`, `notify`, `profile`, `tears`, `vanish`, `drive`),
  Handy in der Hand (`holding: "phone"`), offenes Cabrio (`sports_car` mit `convertible`). Noch **ungetestet**, Episode noch nicht geschrieben.

## Stimmen-Upgrade (natürliche Stimmen)
- Referenz analysiert: Tonhöhe ~140–300 Hz (Median ~205), sehr bewegte Melodie, fließend, kaum Pausen.
- Neue eigene Stimmen in `pipeline/voice_presets.py` (Kokoro-Mischungen + Tonhöhe mit erhaltenen Formanten):
  Erzähler `am_fenrir*0.7+am_puck*0.3` +2 HT, Max `am_puck*0.6+am_eric*0.4` +3 HT.
- `scene.emotion` (mysterious, suspense, funny, excited, surprised, scared, confused, frustrated, warm),
  `voice.pace = natural` (leicht unregelmäßige Pausen, kleine Tempo-/Tonhöhen-Schwankungen, Fragen heben an).
- Mix: Wärme/Präsenz-EQ, Entzischen, sanfte Kompression, kleiner Raum.
- Room-100-Skript nutzt die neuen Stimmen (noch nicht neu gerendert). Vergleich: output/stimmen-vergleich-room100.m4a
- Bessere Modelle (z. B. Chatterbox) bräuchten Zugriff auf huggingface.co – vom Nutzer abgelehnt; bezahlte APIs nur mit Zustimmung.

## Episode: The Longer You Don't Shower, The Richer You Get (fertig)
- Skript: scripts/make_shower_episode.py (QUICK=1 = nur Kokoro für schnelle Timings)
- Neue Sets: modern_bathroom, golden_bathroom, restaurant (renderer/src/shower.js); Effekte shower, stink, day_card; Look "dirt"
- Neue Sounds: shower/water, vibrate, engine, drain
- Chatterbox-Lektion: kurze Sätze wie "Day five." oder "Wait..." werden falsch gesprochen -> immer ganze Sätze mit Kommas
- Ergebnis: output/the-longer-you-dont-shower-the-richer-you-get.mp4 (70,3 s, -13,9 LUFS)

## Episode: The Richer You Are, The Bigger You Get (fertig, 16.12.2026)
- Skript: scripts/make_bigger_episode.py – erste Episode mit menschlichen Turbo-Stimmen (H_*-Presets)
- Neu: Effekt `grow` (federndes Wachsen/Schrumpfen), lebendigere Arme (jump/cheer/flex/shocked ohne T-Pose)
- Tipp: bei Riesen-Figuren (size ≥ 3) keine Auto-Kameras (low_angle/close_up) nah am Körper → Pfad-Kameras mit Abstand
- Teil-Reparatur ohne Komplett-Render: Einzelbilder per --stills neu rendern und mit ffmpeg einsetzen (siehe Verlauf)
- Ergebnis: output/the-richer-you-are-the-bigger-you-get.mp4 (64,6 s, -14 LUFS)

## Episode: Every Time You Sneeze, Money Comes Out (fertig, 16.12.2026)
- Skript: scripts/make_sneeze_episode.py – 23 Szenen, H_*-Stimmen (66,0 s)
- Neu: Effekt `sneeze` (Ausholen + Geld-/Gold-Fontäne, auch für Requisiten wie die Katze), echte Brille mit Glas
- Ergebnis: output/every-time-you-sneeze-money-comes-out.mp4 (66,0 s, -14 LUFS)

## Episode: If You High-Five Someone, You Swap Bodies (fertig, 16.12.2026)
- Skript: scripts/make_highfive_episode.py – 19 Szenen, H_*-Stimmen (67,3 s); Stimme der Figur = wessen Geist im Körper steckt
- Neu: Aktion `high_five` (Doppel-High-Five), Effekt `body_swap` (Blitz + zwei leuchtende Seelen fliegen über Kreuz)
- Tipp: Figuren sind ~5,5 Einheiten hoch → Zwei-Personen-Seitenansicht braucht ~16–18 Abstand (9:16 ist schmal)
- Tipp: Kurze Ausrufe wie "SWAP!" oder "Max!" als eigener Satz werden von Chatterbox gern doppelt gesprochen → in längere Sätze einbauen
- Tipp: Comic-Texte nicht bei y≈-0.3 (kollidiert mit Untertiteln) → oben (y 0.4) oder weglassen, wenn sie ein Gesicht verdecken
- Teil-Reparatur: Skript für Fenster-Austausch per Einzelbilder (Frames per --stills n/30, dann ffmpeg trim/concat)
- Ergebnis: output/if-you-high-five-someone-you-swap-bodies.mp4 (67,3 s, -14,4 LUFS)

## Augen-Fix (16.12.2026)
- Augen haben jetzt einen hellen Rand (kräftig bei dunkler Haut oder Brille) → nie mehr "unsichtbare" oder nur ein Auge
- Gesichts-Decal liegt etwas vor dem Kopf (polygonOffset), Brillenglas davor und kaum getönt

## Episode: A Treasure Has Been Hidden For 100 Years (fertig, 16.12.2026)
- Skript: scripts/make_treasure_episode.py – 21 Szenen, Abenteuer für Jung und Alt, H_*-Stimmen (76,0 s)
- Neu (renderer/src/treasure.js): Requisiten treasure_map, chest, golden_key; Effekte map_card (Karte im Vollbild, Weg zeichnet sich),
  chest_open (Deckel + Goldlicht + Funken), sparkle, prop_rise; swap mit quiet (ohne Puff, für Enthüllungen mit Schnitt)
- Kapuze (accessory hood) mit hood_color
- Ergebnis: output/a-treasure-has-been-hidden-for-100-years.mp4 (76,0 s, -14 LUFS)

## Referenz 3 (Ninja-Dorf-Video) – Lehren & Upgrade (16.12.2026)
- Bild lebt: ständig treibende Partikel (Blüten/Blätter am Tag, Glut im Alarm, Funken im System, Konfetti beim Fest)
- Lichtbogen der Geschichte: heller Tag → roter Alarm (Grade `crimson`) → Nacht mit Feuerwerk (Grade `festival`)
- Schnelle Schnitte, Drohnen- und Untersicht-Fahrten, Ein-Wort-Untertitel (max_words 1)
- Neu (renderer/src/atmos.js): Effekte `ambient` (petals/leaves/embers/sparks/dust/confetti), `fireworks`, `speech` (Sprechblase),
  `tag` (schwebendes Schild wie "NPC" über Figur oder ganzer Menge, `glitch_out`); Requisite `big_button`
- Neu: Tageszeit `crimson`, Sounds `firework` und `crowd`/`crowd_cheer` (echter Jubel)

## Episode: Everyone Is An NPC... Except Me (fertig, 16.12.2026)
- Skript: scripts/make_npc_episode.py – 22 Szenen, Ich-Erzähler (H_MAX), Lily/Kevin/System-Wächter mit eigenen Stimmen
- Ablauf: NPC-Stadt → Loch im Himmel → Kontrollraum (TOWN.EXE) → Alarm + Wächter-Jagd → roter Knopf → Fest mit Feuerwerk → Twist (NPC-Schild über Max)
- Ergebnis: output/everyone-is-an-npc-except-me.mp4 (77,2 s, -14 LUFS); Render ~69 Min (Feuerwerk-/Massen-Szenen sind langsamer)

## Episode: Everyone Has An Aura Meter (fertig, 17.12.2026)
- Skript: scripts/make_aura_episode.py – 20 Szenen, Ich-Erzähler (H_MAX), Chad (H_FRIEND), Lily (H_MOM), Mia (H_GIRL, klein: look.size 0.8)
- Neu: Effekt `aura_meter` (animierter Aura-Zähler über Kopf oder ganzer Menge; from/to/ramp, text z. B. "ERROR",
  Farbe automatisch rot/grün/gold; pro Figur ist immer nur der zuletzt gestartete Zähler sichtbar)
- Ablauf: Aura-Stadt → Max -9000, Chad 1 Mio → Aura farmen scheitert → Lastwagen rollt auf Mia zu, Chad rennt weg → Rettung → Zähler ERROR → Twist "+10 Aura"
- Hinweis: Kamera nie in Gebäude (x < -9 / > 9 auf main_street) und Laternen am Gehweg beachten
- Ergebnis: output/everyone-has-an-aura-meter.mp4 (76,0 s, -14 LUFS), Render ~56 Min

## Neue Erzählerstimme H_STORYTELLER (17.12.2026)
- Wunsch: wieder Erzähler in der 3. Person, männlicher/tiefer, passend zu Story-Videos (statt Ich-Erzähler mit H_MAX)
- assets/voices/h_storyteller.wav = h_narrator.wav 1,5 Halbtöne tiefer (inkl. Formanten); Ergebnis ~110 Hz statt ~157 Hz
- Presets: H_STORYTELLER (Szenen), H_STORY_VOICE (Episoden-Standard). Hörprobe: output/stimmprobe-alt-vs-neu.mp3

## Episode: Every Day At 3 PM The Floor Turns Into Lava (fertig, 17.12.2026)
- Skript: scripts/make_lava_episode.py – 20 Szenen, Erzähler H_STORYTELLER, Max/Leo, sprechender Hund (H_MANAGER deep)
- Neu: Effekt `lava` (renderer/src/lava.js: glühende fließende Lava steigt/versinkt, Blasen, oranges Licht von unten; lava_level, rise, drain)
- Figuren können auf Requisiten stehen (offset y: Bank 1.25, Autodach 3.45, Brunnenrand 1.2); Hund mit scale 0.55
- Ergebnis: output/the-floor-is-lava-at-3pm.mp4 (81,2 s, -14 LUFS)

## Neue Erzählerstimme H_NIGHT (23.12.2026) – ersetzt H_STORYTELLER (klang "nicht clean")
- Ursache: h_storyteller.wav war tonhöhenverschoben → Artefakte. Neu: Prompt ist reine Kokoro-Mischung bm_fable 50 % + am_onyx 50 %
  (britisch gefärbt, tief, ruhig), Tempo 0.94, Chatterbox Turbo klont diesen sauberen Prompt
- Messung: F0 ~91 Hz (Referenz-Video 4: ~89 Hz), spektral sauber; kein Klonen fremder Stimmen
- Presets: H_NIGHT (Szenen), H_NIGHT_VOICE (Episoden-Standard). Hörprobe: output/stimmprobe-night-narrator.mp3
- Ab jetzt Standard-Erzähler für Story-/Horror-Videos

## Episode: El Silbón – The Whistler (fertig, 23.12.2026)
- Referenz 4 (Horror-Erzählung "Nightmare Roulette", Du-Form) – eigene Fassung, nicht nacherzählt:
  Feldweg nachts → Omas Regel (nah = sicher, fern = hinter dir) → Pfiff wird leiser → Knochensack schleift → Flucht → Hund bellt
  (El Silbón hasst Hunde) → Oma holt dich rein → draußen zählt er Knochen → "Solange du ihn zählen hörst..." → das Zählen hört auf
- Neu: Set `night_field` (Gras im Wind per Shader, Zaun, Wald, Farmhaus mit Licht, Mond), Requisiten `silbon` (12 hoch, Strohhut,
  Knochensack, eigenes Randlicht) und `farmhouse`, Intro-Effekt `legend_roulette`, Sounds whistle/whistle_far/bones/dog_bark/crickets
- Skript: scripts/make_silbon_episode.py – 21 Szenen, Erzähler H_NIGHT, Oma H_MOM
- Ergebnis: output/el-silbon-the-whistler.mp4 (89,9 s, -14 LUFS, Whisper-Check fehlerfrei), Render ~52 Min (fertig)

## Episode: In My Town, Inshallah Means No (fertig, 24.12.2026)
- Referenz 5 (deutsche Comedy "In meiner Stadt heißt Inshallah nein") – eigene, abgewandelte Fassung auf Englisch, ohne
  Beleidigungen/Klischees über Frauen, Drogen oder Polizei: Omar schuldet Yusuf seit 2019 €50, BMW "in der Werkstatt" seit 2019,
  Neuer Lukas ("Salami... a-lie-come?") glaubt Inshallah = ja, wartet Samstag allein, Schawarma-Rechnung (alle prügeln sich ums
  Zahlen, keiner hat Geld), Lukas zahlt, Notizbuch "STREET DICTIONARY: Inshallah = NO", Loop: "Yusufs €50? Inshallah tomorrow."
- Neu: Effekte `note_card` (liniertes Notizbuch, Zeilen erscheinen, letzte rot eingekreist) und `title_card` (Abspann-Titel)
  in renderer/src/notebook.js; post.js schaltet GTAO ab, solange eine Karte mit userData.noAO sichtbar ist (sonst Schatten auf der Karte)
- Skript: scripts/make_inshallah_episode.py – 22 Szenen, Erzähler H_NIGHT (Tempo 1.03), Omar H_FRIEND, Lukas H_MAX, Kellner H_MANAGER
- Tipp: Sprechblasen (`speech`) werden in Nahaufnahmen oben abgeschnitten → dort Comic-Text mit y 0.55 verwenden
- Ergebnis: output/inshallah-means-no.mp4 (77,4 s, -14 LUFS, Whisper-Check vollständig), Render ~67 Min
