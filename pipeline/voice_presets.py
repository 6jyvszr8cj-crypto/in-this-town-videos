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

# engine "chatterbox": natürliche Betonung/Emotion (Chatterbox, MIT-Lizenz, lokal). Die Klangfarbe kommt aus
# einer kurzen Sprachprobe in assets/voices/*_prompt.wav, die selbst aus den Kokoro-Mischungen erzeugt wurde
# (also keine echte Person). "name"/"pitch_st" bleiben für Rückfall auf Kokoro und für Wortzeiten.
CB = {"engine": "chatterbox", "model": "standard"}
NARRATOR = {**CB, "name": "am_fenrir*0.7+am_puck*0.3", "pitch_st": 2.0, "speed_factor": 1.0,
            "prompt": "assets/voices/narrator_prompt.wav", "cb_pitch_st": 1.0}
MAX = {**CB, "name": "am_puck*0.6+am_eric*0.4", "pitch_st": 3.0, "speed_factor": 1.03,
       "prompt": "assets/voices/max_prompt.wav", "exaggeration_scale": 1.1}
MANAGER = {**CB, "name": "bm_george", "lang": "en-gb", "pitch_st": 0.0, "speed_factor": 0.95,
           "prompt": "assets/voices/manager_prompt.wav", "exaggeration_scale": 0.9}
# weitere Figuren: natürlich, aber klar unterscheidbar
FRIEND = {**CB, "name": "am_eric*0.6+am_liam*0.4", "pitch_st": 2.5, "speed_factor": 1.05, "prompt": "assets/voices/friend_prompt.wav"}
GIRL = {**CB, "name": "af_heart*0.7+af_bella*0.3", "pitch_st": 1.0, "speed_factor": 1.03, "prompt": "assets/voices/girl_prompt.wav"}
MOM = {"name": "af_heart", "pitch_st": 0.0, "speed_factor": 0.97}
OLD_MAN = {"name": "bm_george", "lang": "en-gb", "pitch_st": -0.5, "speed_factor": 0.93}

# Nur-Kokoro-Varianten (schnell, ohne Chatterbox)
KOKORO_ONLY = lambda p: {k: v for k, v in p.items() if k not in ("engine", "model", "prompt", "cb_pitch_st", "exaggeration_scale")}

EPISODE_VOICE = {**{k: v for k, v in NARRATOR.items() if k != "speed_factor"},
                 "speed": 1.05, "lang": "en-us", "pace": "natural", "max_speed": 1.2}
