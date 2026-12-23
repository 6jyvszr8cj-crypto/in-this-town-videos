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

# ---------- MENSCHLICHE STIMMEN (Standard ab Dezember 2026) ----------
# Chatterbox Turbo (MIT) mit Emotions-Marken ([happy], [surprised], [laugh], [crying] …).
# Sprachproben assets/voices/h_*.wav stammen aus den eingebauten, menschlich aufgenommenen Standardstimmen von
# Chatterbox (keine reale Person aus dem Netz geklont); unterschiedliche Figuren entstehen durch Klangfarben-
# Verschiebung der Probe – das Modell spricht danach sauber neu, ohne Verfremdungs-Artefakte.
# Kein künstliches Strecken/Tonhöhe pro Satz (no_stretch) – das klang nach "Text-to-Speech".
HUMAN = {"engine": "chatterbox", "model": "turbo", "no_stretch": True, "max_gap": 0.4, "temperature": 0.8}
H_NARRATOR = {**HUMAN, "name": "am_fenrir*0.7+am_puck*0.3", "prompt": "assets/voices/h_narrator.wav", "default_tag": "[narration]"}
H_MAX = {**HUMAN, "name": "am_puck*0.6+am_eric*0.4", "prompt": "assets/voices/h_max.wav"}
H_FRIEND = {**HUMAN, "name": "am_eric*0.6+am_liam*0.4", "prompt": "assets/voices/h_friend.wav"}
H_MANAGER = {**HUMAN, "name": "bm_george", "lang": "en-gb", "prompt": "assets/voices/h_manager.wav"}
H_GIRL = {**HUMAN, "name": "af_heart*0.7+af_bella*0.3", "prompt": "assets/voices/h_girl.wav"}
H_MOM = {**HUMAN, "name": "af_heart", "prompt": "assets/voices/h_mom.wav"}
# Tiefer, männlicher Story-Erzähler (Wunsch des Nutzers, 17.12.2026): Probe = h_narrator.wav, Klangfarbe 1,5 Halbtöne
# tiefer (inkl. Formanten → "größere" Stimme). Ergebnis ~110 Hz Grundton statt ~157 Hz – typische Lage von Story-Erzählern.
H_STORYTELLER = {**HUMAN, "name": "am_onyx*0.5+am_fenrir*0.5", "prompt": "assets/voices/h_storyteller.wav", "default_tag": "[narration]"}
H_STORY_VOICE = {**H_STORYTELLER, "speed": 1.0, "lang": "en-us", "pace": "natural", "max_speed": 1.15}
# Horror-Erzähler (Dez. 2026): ruhig, tief, britisch gefärbt, sauber – Prompt ist reine Kokoro-Ausgabe (keine Tonhöhenverschiebung = keine Artefakte)
H_NIGHT = {**HUMAN, "name": "bm_fable*0.5+am_onyx*0.5", "prompt": "assets/voices/h_night.wav", "default_tag": "[narration]"}
H_NIGHT_VOICE = {**H_NIGHT, "speed": 0.94, "lang": "en-gb", "pace": "natural", "max_speed": 1.08}
H_EPISODE_VOICE = {**H_NARRATOR, "speed": 1.0, "lang": "en-us", "pace": "natural", "max_speed": 1.15}

# Nur-Kokoro-Varianten (schnell, ohne Chatterbox)
KOKORO_ONLY = lambda p: {k: v for k, v in p.items() if k not in ("engine", "model", "prompt", "cb_pitch_st", "exaggeration_scale", "no_stretch", "default_tag", "tag", "max_gap")}

EPISODE_VOICE = {**{k: v for k, v in NARRATOR.items() if k != "speed_factor"},
                 "speed": 1.05, "lang": "en-us", "pace": "natural", "max_speed": 1.2}
