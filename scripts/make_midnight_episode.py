"""Erzeugt episodes/everyone-disappears-at-12-am/episode.json (eigenständige Horror-Comedy-Geschichte)."""
import json, os

EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "everyone-disappears-at-12-am")
os.makedirs(EP, exist_ok=True)

# Max: gleiches Aussehen in jeder Szene (blauer Hoodie, zerzauste dunkle Haare)
MAX = {"skin": "#eac086", "hair": "#3b2414", "hair_style": "messy", "hoodie": True, "shirt": "#2a6f97",
       "pants": "#2b2d42", "shoes": "#f1f1f1", "face": "neutral"}
MAYOR = {"skin": "#f1c27d", "shirt": "#1d1d2b", "pants": "#15151f", "hair": "#6b6b6b", "hair_style": "short",
         "accessory": "top_hat", "tie": "#b91c1c", "face": "neutral"}
MAXV = {"name": "am_puck", "speed_factor": 1.0}
ANNOUNCER = {"name": "am_eric", "speed_factor": 0.95, "fx": "radio"}
MAYORV = {"name": "am_onyx", "speed_factor": 0.95, "fx": "deep", "pitch": 0.86}
WHISPER = {"name": "af_nicole", "speed_factor": 0.9, "fx": "ghost", "pitch": 0.94}

ep = {
  "id": "everyone-disappears-at-12-am",
  "title": "In This Town, Everyone Disappears at 12 AM",
  "premise": "Standalone mystery: at midnight everyone in town vanishes except Max. He finds the frozen citizens under the town hall, shuts down the time machine - and learns from the mayor why he never disappears.",
  "duration": {"min": 62, "max": 74},
  "voice": {"name": "am_michael", "speed": 1.08, "lang": "en-us", "pace": "fast", "max_speed": 1.3},
  "music": {"track": "synth:horror", "volume": 0.5},
  "caption_keywords": ["emergency", "inside", "people", "outside", "empty", "abandoned", "flickering", "shops", "phone", "message",
                       "rang", "town", "hall", "secret", "door", "underground", "glass", "hundreds", "machine", "tower", "lever",
                       "moving", "mayor", "smiling", "here"],
  "caption_keywords_red": ["midnight", "terrifying", "twelve", "vanished", "happened", "trust", "clock", "gone", "frozen", "eyes",
                           "froze", "awake", "never", "disappears", "backward", "again"],
  "cast": [
    {"id": "max", "name": "Max", "role": "hero", "look": MAX},
    {"id": "mayor", "name": "Mayor", "role": "mayor", "look": MAYOR},
    {"id": "townsfolk", "role": "crowd", "look": {}},
  ],
  "scenes": [],
}
S = ep["scenes"]


def sc(id, narration, setting, chars, shots, effects=None, sfx=None, voice=None, music=None, props=None, grade="horror", pause=None):
    d = {"id": id, "narration": narration, "setting": setting, "time_of_day": "night", "characters": chars, "shots": shots}
    for k, v in (("voice", voice), ("effects", effects), ("sfx", sfx), ("music", music), ("props", props), ("grade", grade)):
        if v:
            d[k] = v
    if pause is not None:
        d["pause_after"] = pause
    S.append(d)


def path(frm, to, look, look_to=None, fov=50, fov_to=None, ease="inout", roll=None):
    p = {"camera": "path", "from": frm, "to": to, "look": look, "fov": fov, "ease": ease}
    if look_to: p["look_to"] = look_to
    if fov_to: p["fov_to"] = fov_to
    if roll is not None: p["roll"] = roll
    return p


def at(e, word=None, t=None, offset=None):
    if word: e["on_word"] = word
    else: e["at"] = t or 0
    if offset: e["offset_s"] = offset
    return e


EMPTY = [{"type": "empty_town", "at": 0}, {"type": "flicker", "at": 0, "duration": 30, "strength": 0.85}]
LAB_AFTER = [{"type": "lab", "at": 0, "empty": True}, {"type": "lab", "at": 0, "offline": True}]
CLOCK_XY = [10.6, 3.0, -9.4]  # Digitaluhr auf dem Nachttisch

# ---------- 1: 23:59 ----------
sc("hook", "Every night in this town, something terrifying happens at exactly midnight.", "bedroom",
   [{"id": "max", "action": "phone", "holding": "phone", "position": "center", "offset": [-1, 0, -1], "facing": 20}],
   [path([-1.5, 6.0, 10], [7.6, 3.8, 0.2], [-1, 4.2, -1], CLOCK_XY, fov=50, fov_to=34)],
   effects=[{"type": "clock", "at": 0, "text": "11:59 PM"}],
   sfx=[{"name": "clock_tick", "at": 0.2, "volume": 0.6}, {"name": "clock_tick", "at": 1.4, "volume": 0.6}, {"name": "clock_tick", "at": 2.6, "volume": 0.6},
        {"name": "stinger", "on_word": "midnight", "volume": 0.7}],
   music="intro")
sc("alert", "Emergency alert! Everyone must be inside before twelve A.M.!", "main_street",
   [{"id": "townsfolk", "action": "walk", "count": 14}],
   [path([0, 10, 30], [0, 7, 20], [0, 3, -12], fov=52)],
   effects=[{"type": "alert_banner", "at": 0, "duration": 8, "title": "⚠ EMERGENCY ALERT ⚠", "text": "EVERYONE MUST BE INSIDE|BEFORE 12 AM"}],
   sfx=[{"name": "alarm", "at": 0, "volume": 0.7}, {"name": "static", "at": 0, "volume": 0.5}, {"name": "alarm", "on_word": "inside", "volume": 0.6}],
   voice=ANNOUNCER, music="tension")
# ---------- 2: Mitternacht ----------
sc("window", "Max looked outside. The streets were still full of people.", "main_street",
   [{"id": "townsfolk", "action": "walk", "count": 16}],
   [path([-11, 17, 26], [-10, 16, 22], [0, 1, -8], fov=50), path([-10, 16, 22], [-9, 14.5, 18], [0, 1, -10], fov=46)],
   effects=[{"type": "window_frame", "at": 0, "duration": 30}],
   sfx=[{"name": "clock_tick", "at": 0.3, "volume": 0.5}, {"name": "clock_tick", "at": 1.5, "volume": 0.5}, {"name": "clock_tick", "at": 2.7, "volume": 0.5}],
   music="tension")
sc("midnight", "Then the clock hit midnight.", "bedroom",
   [],
   [path([7.6, 3.8, 0.4], [8.4, 3.5, -0.8], CLOCK_XY, fov=34, fov_to=33)],
   effects=[{"type": "clock", "at": 0, "text": "11:59 PM"}, {"type": "clock", "on_word": "midnight", "text": "12:00 AM"},
            {"type": "flash", "on_word": "midnight", "color": "#ff2a2a", "duration": 0.45}, {"type": "shake", "on_word": "midnight"}],
   sfx=[{"name": "clock_tick", "at": 0.05, "volume": 0.8}, {"name": "clock_bell", "on_word": "midnight"}],
   music="silence")
sc("gone", "And everyone... vanished.", "main_street",
   [{"id": "townsfolk", "action": "walk", "count": 16}],
   [path([-9, 14.5, 18], [-8.5, 13.8, 16], [0, 1, -10], fov=46)],
   effects=[{"type": "window_frame", "at": 0, "duration": 30},
            {"type": "vanish_all", "on_word": "vanished"}, {"type": "empty_town", "on_word": "vanished"},
            {"type": "flash", "on_word": "vanished", "color": "#cfe9ff", "duration": 0.6},
            {"type": "flicker", "on_word": "vanished", "offset_s": 0.2, "duration": 8, "strength": 1}],
   sfx=[{"name": "teleport", "on_word": "vanished"}, {"name": "power_down", "on_word": "vanished", "offset_s": 0.2, "volume": 0.7}],
   music="break")
sc("what", "WHAT JUST HAPPENED?!", "bedroom",
   [{"id": "max", "action": "shocked", "position": "window", "facing": "camera"}],
   [{"camera": "close_up", "focus": "max"}],
   effects=[{"type": "flicker", "at": 0, "duration": 6, "strength": 0.7}, {"type": "shake", "on_word": "happened"}],
   sfx=[{"name": "impact", "at": 0.05, "volume": 0.7}],
   voice={**MAXV, "speed_factor": 1.05}, music="break")
# ---------- 3: leere Stadt ----------
sc("outside", "Max went outside. The whole city was empty.", "main_street",
   [{"id": "max", "action": "walk", "facing": "camera"}],
   [{"camera": "tracking", "focus": "max"}, path([14, 26, 30], [10, 30, 34], [0, 1, -8], fov=50)],
   effects=EMPTY,
   sfx=[{"name": "whoosh", "at": 0, "volume": 0.4}, {"name": "heartbeat", "on_word": "empty", "volume": 0.7}],
   music="break")
sc("abandoned", "Abandoned cars. Flickering lights. Open shops... with nobody inside.", "main_street",
   [],
   [path([6, 2.2, 10], [4, 2.6, 5], [0, 1.4, -8], fov=46),
    path([2.5, 2.5, 7], [3.5, 3.5, 5], [7.4, 6.3, 0], fov=40),
    path([-3, 3.6, 8], [-4, 3.4, 4], [-10.5, 3.2, -16], fov=50),
    path([4, 3.4, 4], [4.6, 3.3, 2], [10.5, 3.2, -16], fov=50)],
   props=[{"type": "car", "position": "center", "offset": [1.8, 0, -6], "rotation": 28, "color": "#457b9d"},
          {"type": "car", "position": "center", "offset": [-2.5, 0, -16], "rotation": -60, "color": "#e9c46a"}],
   effects=[*EMPTY[:1], {"type": "flicker", "at": 0, "duration": 30, "strength": 1}],
   sfx=[{"name": "static", "on_word": "flickering", "volume": 0.6}, {"name": "whoosh", "on_word": "shops", "volume": 0.35}],
   music="tension")
sc("phone", "Then he found a phone on the ground.", "main_street",
   [{"id": "max", "action": "kneel", "facing": "camera"}],
   [path([2.6, 4.5, 8], [1.4, 3.6, 5.5], [0, 0.6, 1.8], fov=48)],
   props=[{"type": "ground_phone", "position": "center", "offset": [0, 0, 2.2]}],
   effects=EMPTY,
   sfx=[{"name": "blip", "on_word": "phone", "volume": 0.8}],
   music="tension")
sc("message", "One new message: Don't trust the clock.", "main_street",
   [{"id": "max", "action": "phone", "holding": "phone", "facing": "camera"}],
   [{"camera": "close_up", "focus": "max"}],
   effects=[*EMPTY, {"type": "phone_screen", "at": 0.05, "mode": "message", "title": "UNKNOWN · now", "text": "DON'T TRUST THE CLOCK.", "duration": 3.4}],
   sfx=[{"name": "blip", "at": 0.05}, {"name": "stinger", "on_word": "clock", "volume": 0.6}],
   music="tension")
sc("ring", "Suddenly, it rang.", "main_street",
   [{"id": "max", "action": "shocked", "holding": "phone", "facing": "camera"}],
   [{"camera": "dutch", "focus": "max"}],
   effects=[*EMPTY, {"type": "phone_screen", "at": 0, "mode": "call", "title": "UNKNOWN", "text": "", "duration": 3.0},
            {"type": "shake", "on_word": "rang"}],
   sfx=[{"name": "ring", "at": 0}],
   music="silence")
sc("notgone", "They are not gone...", "main_street",
   [{"id": "max", "action": "scared", "holding": "phone", "facing": "camera"}],
   [{"camera": "punch_in", "focus": "max"}],
   effects=[*EMPTY, {"type": "phone_screen", "at": 0, "mode": "call", "title": "UNKNOWN", "text": "● 00:03", "duration": 2.4},
            {"type": "glitch", "on_word": "gone", "duration": 0.5}],
   sfx=[{"name": "static", "at": 0, "volume": 0.5}, {"name": "glitch", "on_word": "gone", "volume": 0.6}],
   voice=WHISPER, music="silence", pause=0.35)
sc("lookup", "Max looked up at the town hall.", "town_hall_plaza",
   [{"id": "max", "action": "scared", "position": "plaza", "facing": 180}],
   [path([1.6, 3.4, 19], [1.0, 2.0, 15], [0, 5, 0], [0, 38, -37], fov=50, fov_to=46)],
   effects=[{"type": "clock", "at": 0, "text": "12:01"}, {"type": "flicker", "at": 0, "duration": 30, "strength": 0.6}],
   sfx=[{"name": "rumble", "at": 0, "volume": 0.6}, {"name": "clock_bell", "on_word": "hall", "volume": 0.5}],
   music="break")
# ---------- 4: Rathaus und das Labor ----------
sc("secret", "Inside, behind the mayor's office... a secret door.", "mayor_office",
   [{"id": "max", "action": "scared", "holding": "phone", "position": "center", "offset": [-3, 0, 0], "facing": 165}],
   [path([-3, 6, 14], [-1, 5.5, 11], [0, 4.5, -4], fov=52), path([6.5, 5, 7.5], [6.2, 4.6, 5], [5, 3.6, -9], fov=50)],
   effects=[{"type": "secret_door", "on_word": "secret", "duration": 1.3}, {"type": "shake", "on_word": "door"}],
   sfx=[{"name": "rumble", "on_word": "secret", "volume": 0.8}, {"name": "stinger", "on_word": "door", "volume": 0.5}],
   music="tension")
sc("underground", "It led to a huge room, deep underground.", "secret_lab",
   [{"id": "max", "action": "scared", "position": "glass", "offset": [0, 0, 5], "facing": 180}],
   [path([16, 24, 26], [8, 15, 16], [0, 6, -14], fov=55, fov_to=52)],
   sfx=[{"name": "whoosh", "at": 0, "volume": 0.5}, {"name": "rumble", "on_word": "underground", "volume": 0.7}],
   music="reveal")
sc("glass", "Behind a giant glass wall... hundreds of frozen citizens.", "secret_lab",
   [{"id": "max", "action": "scared", "position": "glass", "facing": 180}],
   [path([-24, 6, -3], [-12, 6.5, -4], [-22, 6.5, -20], [-10, 6.5, -20], fov=50),
    path([-4, 3.5, 2], [-4, 6.5, 10], [-4, 6.5, -18], fov=52, fov_to=58)],
   sfx=[{"name": "stinger", "on_word": "frozen", "volume": 0.8}],
   music="reveal")
sc("allhere", "Oh my god... they're all here!", "secret_lab",
   [{"id": "max", "action": "scared", "position": "glass", "facing": "camera"}],
   [{"camera": "close_up", "focus": "max"}, {"camera": "punch_in", "focus": "max"}],
   sfx=[{"name": "heartbeat", "at": 0, "volume": 0.7}],
   voice={**MAXV, "speed_factor": 0.92}, music="break")
sc("eyes", "Then one of them... moved its eyes.", "secret_lab",
   [],
   [path([1.5, 5.6, -4], [1.5, 5.45, -9.5], [1.5, 5.3, -17.3], fov=34, fov_to=28),
    path([1.5, 5.45, -9.5], [1.5, 5.4, -12.6], [1.5, 5.32, -17.3], fov=24, fov_to=20)],
   effects=[{"type": "lab", "on_word": "eyes", "eyes": ["look_right", "look_left"], "interval": 0.55}],
   sfx=[{"name": "heartbeat", "at": 0, "volume": 0.6}, {"name": "stinger", "on_word": "eyes"}],
   music="silence")
# ---------- 5: die Maschine ----------
sc("machine", "A giant machine was wired to the clock tower.", "secret_lab",
   [{"id": "max", "action": "scared", "position": "machine", "facing": 200}],
   [path([12, 6, 16], [18, 10, 10], [36, 10, -18], [40, 18, -22], fov=56, fov_to=52)],
   effects=[{"type": "clock", "at": 0, "kind": "digital", "text": "12:00 AM"}],
   sfx=[{"name": "power_up", "at": 0.1, "volume": 0.6}, {"name": "rumble", "on_word": "tower", "volume": 0.6}],
   music="tension")
sc("froze", "Every midnight, it froze the whole town.", "secret_lab",
   [],
   [path([28, 9, 4], [28, 9, -2.5], [28, 9, -12], fov=50, fov_to=46)],
   effects=[{"type": "glitch", "on_word": "froze", "duration": 0.5}],
   sfx=[{"name": "glitch", "on_word": "froze", "volume": 0.6}],
   music="tension")
sc("lever", "So Max pulled the lever.", "secret_lab",
   [{"id": "max", "action": "idle", "position": "lever", "facing": 180}],
   [path([37, 4.5, -0.5], [35.5, 4.2, -2.5], [30, 4.6, -6.6], fov=48, fov_to=42)],
   effects=[{"type": "action", "target": "max", "on_word": "pulled", "action": "pull"},
            {"type": "lab", "on_word": "pulled", "offset_s": 0.3, "lever": True, "duration": 0.5},
            {"type": "shake", "on_word": "lever", "offset_s": 0.2}, {"type": "flash", "on_word": "lever", "offset_s": 0.25, "color": "#bfe9ff", "duration": 0.4}],
   sfx=[{"name": "lever", "on_word": "pulled", "offset_s": 0.15}, {"name": "power_down", "on_word": "lever", "offset_s": 0.3}],
   music="build")
sc("moving", "Everything started moving again.", "main_street",
   [{"id": "townsfolk", "action": "walk", "count": 16}],
   [path([0, 8, 26], [0, 6, 17], [0, 3, -12], fov=52)],
   sfx=[{"name": "whoosh", "at": 0}, {"name": "power_up", "at": 0, "volume": 0.5}],
   music="drop")
sc("glassempty", "And behind the glass... they were gone.", "secret_lab",
   [],
   [path([-4, 7, 6], [-4, 6.5, 2], [-4, 7, -18], fov=55), path([-4, 6.5, 2], [-4, 6.2, -1], [-4, 6, -18], fov=50)],
   effects=[{"type": "lab", "at": 0, "offline": True}, {"type": "lab", "on_word": "gone", "empty": True},
            {"type": "flash", "on_word": "gone", "color": "#cfe9ff", "duration": 0.5}],
   sfx=[{"name": "teleport", "on_word": "gone"}],
   music="break")
# ---------- 6: die Wendung ----------
MAXP = {"id": "max", "position": "center", "offset": [3.5, 0, 0]}   # Max bei (-0.5, 0, -4)
MAYP = {"id": "mayor", "position": "mayor", "look": {"face": "creepy"}}  # Bürgermeister bei (-4, 0, -10.2)
sc("awake", "You're not supposed to be awake.", "secret_lab",
   [{**MAXP, "action": "scared", "facing": "camera"}, {**MAYP, "action": "still", "facing": 20}],
   [path([0.5, 5.4, 7], [0.2, 5.2, 5], [-1.6, 4.4, -6], fov=40, fov_to=36)],
   effects=[*LAB_AFTER, {"type": "glow_eyes", "target": "mayor", "at": 0.3, "fade": 1.2}],
   sfx=[{"name": "heartbeat", "at": 0.2, "volume": 0.5}],
   voice=MAYORV, music="silence", pause=0.45)
sc("turn", "Max turned around. The mayor was right behind him... smiling.", "secret_lab",
   [{**MAXP, "action": "scared", "facing": "camera"}, {**MAYP, "action": "still", "facing": 20}],
   [path([0.8, 5.0, 4.5], [0.6, 5.0, 4.0], [-0.5, 4.4, -4], fov=40),
    path([-3.4, 2.2, -5.2], [-3.6, 2.6, -6.2], [-4, 5.2, -10.2], fov=50, fov_to=44),
    path([-3.6, 5.0, -4.4], [-3.75, 4.9, -5.2], [-4, 4.75, -10.2], fov=34, fov_to=30)],
   effects=[*LAB_AFTER, {"type": "turn", "target": "max", "on_word": "turned", "to_deg": -150, "duration": 0.7},
            {"type": "glow_eyes", "target": "mayor", "at": 0, "fade": 0.1},
            {"type": "shake", "on_word": "mayor"}],
   sfx=[{"name": "whoosh", "on_word": "turned", "volume": 0.5}, {"name": "stinger", "on_word": "mayor"}],
   music="reveal")
sc("why", "Why am I still awake?", "secret_lab",
   [{**MAXP, "action": "scared", "facing": -150}, {**MAYP, "action": "still", "facing": 20}],
   [path([-2.6, 5.3, -8.2], [-2.3, 5.0, -7.5], [-0.5, 4.5, -4], fov=40, fov_to=36)],
   effects=LAB_AFTER,
   voice={**MAXV, "speed_factor": 0.95}, music="break")
sc("because", "Because you're the only one who never disappears.", "secret_lab",
   [{**MAXP, "action": "scared", "facing": -150}, {**MAYP, "action": "still", "facing": 20}],
   [path([-3.5, 5.0, -4.0], [-3.75, 4.9, -5.4], [-4, 4.8, -10.2], fov=36, fov_to=30)],
   effects=[*LAB_AFTER, {"type": "glow_eyes", "target": "mayor", "at": 0, "fade": 0.05}, {"type": "shake", "on_word": "never"}],
   sfx=[{"name": "stinger", "on_word": "disappears", "volume": 0.8}],
   voice=MAYORV, music="tension", pause=0.3)
sc("backward", "Then the clock started ticking... backward.", "secret_lab",
   [{**MAXP, "action": "scared", "facing": -150}, {**MAYP, "action": "still", "facing": 20}],
   [path([-6, 19.5, 0.5], [-6, 20.4, -0.8], [-6, 21.6, -13.2], fov=52),
    path([-2.6, 5.3, -8.2], [-2.0, 5.0, -7.2], [-0.5, 4.5, -4], fov=40, fov_to=34)],
   effects=[*LAB_AFTER, {"type": "clock", "at": 0, "kind": "digital", "text": "12:04 AM"},
            {"type": "clock", "on_word": "ticking", "kind": "digital", "seq": ["12:03 AM", "12:02 AM", "12:01 AM", "12:00 AM", "11:59 PM"], "interval": 0.32},
            {"type": "glow_eyes", "target": "mayor", "at": 0, "fade": 0.05}],
   sfx=[{"name": "clock_tick", "on_word": "ticking"}, {"name": "clock_tick", "on_word": "ticking", "offset_s": 0.64},
        {"name": "clock_tick", "on_word": "ticking", "offset_s": 1.28}],
   music="reveal")
sc("again", "It's happening again.", "secret_lab",
   [],
   [path([-6, 19.5, 0.5], [-6, 19.6, 0], [-6, 21.6, -13.2], fov=52)],
   effects=[{"type": "blackout", "at": 0, "fade": 0.04, "text": "11:59 PM", "text_y": 300}],
   sfx=[{"name": "stinger", "at": 0, "volume": 0.5}],
   voice=WHISPER, music="silence", pause=0.9)

LONG = {"hook": 0.25, "gone": 0.4, "what": 0.3, "notgone": 0.35, "eyes": 0.35, "lever": 0.25, "glassempty": 0.3, "turn": 0.3, "backward": 0.35}
for d in S:
    d.setdefault("pause_after", LONG.get(d["id"], 0.12))
json.dump(ep, open(os.path.join(EP, "episode.json"), "w"), indent=2, ensure_ascii=False)
print(len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter")
