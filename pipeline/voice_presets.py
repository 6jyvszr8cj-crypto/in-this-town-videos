"""Feste, eigene Stimmen für alle Episoden (Kokoro-Mischungen, keine echte Person).

Erzähler: freundlicher junger YouTuber – warm, leicht energiegeladen, nicht tief/ernst.
Max: jugendlich, ausdrucksstark, hörbar anders als der Erzähler.
Die Mischungen ergeben neue Stimmen; pitch_st hebt die Tonlage ohne Micky-Maus-Effekt
(Formanten bleiben). Werte aus der Analyse der Referenz (Tonhöhe ~140–300 Hz, sehr
bewegte Melodie, fließendes Sprechen).

Verwendung in scripts/make_*_episode.py:
    from pipeline.voice_presets import EPISODE_VOICE, NARRATOR, MAX
    "voice": EPISODE_VOICE, …  scene["voice"] = MAX, scene["emotion"] = "surprised"
"""

NARRATOR = {"name": "am_fenrir*0.7+am_puck*0.3", "pitch_st": 2.0, "speed_factor": 1.0}
MAX = {"name": "am_puck*0.6+am_eric*0.4", "pitch_st": 3.0, "speed_factor": 1.03}
# weitere Figuren: natürlich, aber klar unterscheidbar
FRIEND = {"name": "am_eric*0.6+am_liam*0.4", "pitch_st": 2.5, "speed_factor": 1.05}
GIRL = {"name": "af_heart*0.7+af_bella*0.3", "pitch_st": 1.0, "speed_factor": 1.03}
MOM = {"name": "af_heart", "pitch_st": 0.0, "speed_factor": 0.97}
OLD_MAN = {"name": "bm_george", "lang": "en-gb", "pitch_st": -0.5, "speed_factor": 0.93}

EPISODE_VOICE = {**{k: v for k, v in NARRATOR.items() if k != "speed_factor"},
                 "speed": 1.05, "lang": "en-us", "pace": "natural", "max_speed": 1.2}
