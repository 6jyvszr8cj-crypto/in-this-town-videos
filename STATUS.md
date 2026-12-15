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
