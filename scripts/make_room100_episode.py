"""Erzeugt episodes/never-enter-room-100/episode.json (eigenständige Mystery-Geschichte im Luxushotel)."""
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from pipeline.voice_presets import EPISODE_VOICE, NARRATOR, MAX as MAX_VOICE, MANAGER as MANAGER_VOICE

EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "never-enter-room-100")
os.makedirs(EP, exist_ok=True)

# Max: schwarze Streetwear – Oversize-Jacke, weißes Shirt, Silberkette, Uhr, Ohrstecker, Sneaker mit weißer Sohle
MAX = {"skin": "#eac086", "hair": "#2b1b10", "hair_style": "messy", "shirt": "#f1f1f1", "jacket": "#151515",
       "pants": "#1c1c1f", "shoes": "#111111", "sole": "#f4f4f4", "chain": "silver", "watch": "silver",
       "earring": "silver", "face": "neutral"}
MANAGER = {"skin": "#e0ac69", "hair": "#8a8a8a", "hair_style": "short", "shirt": "#7a1f2b", "pants": "#2a0d12",
           "tie": "#3a0d12", "badge": "gold", "shoes": "#111111", "accessory": "none", "face": "worried"}
SHADOW = {"skin": "#060608", "hair": "#060608", "hair_style": "messy", "shirt": "#060608", "pants": "#060608",
          "shoes": "#060608", "face": "shadow"}
CLONE = {**MAX, "face": "grin"}

NARR = NARRATOR
MAXV = MAX_VOICE
# Erzählhaltung je Szene (Tempo, Tonhöhe, Lautstärke, Pausen)
EMO = {"hook": "mysterious", "rule": "mysterious", "welcome": "warm", "why": "confused", "promise": "suspense",
       "night": "warm", "laugh": "mysterious", "hello": "scared", "open": "suspense", "empty": "mysterious",
       "tv": "surprised", "screen": "scared", "nope": "funny", "elevator": "mysterious", "numbers": "suspense",
       "notnormal": "confused", "closeopen": "surprised", "walk100": "suspense", "unlock": "suspense",
       "inside": "surprised", "weird": "mysterious", "photo1": "suspense", "photo2": "surprised", "wait": "scared",
       "ring": "surprised", "who": "scared", "change": "surprised", "shadow": "suspense", "run": "excited",
       "gone": "surprised", "badge": "mysterious", "noway": "scared", "opened": "suspense", "figure": "suspense"}
MGR = MANAGER_VOICE
PHONE = {"engine": "kokoro", "name": "am_onyx", "speed_factor": 0.9, "fx": "radio", "pitch": 0.92}
GHOST = {"engine": "kokoro", "name": "af_nicole", "speed_factor": 0.9, "fx": "ghost", "pitch": 0.94}

ep = {
  "id": "never-enter-room-100",
  "title": "In This Town, Never Enter Room 100",
  "premise": "Standalone mystery: Max starts as night receptionist in a luxury hotel and is told never to open Room 100. He opens it - and becomes the new manager.",
  "duration": {"min": 66, "max": 75},
  "voice": EPISODE_VOICE,
  "captions": {"max_words": 2},
  "music": {"track": "synth:horror", "volume": 0.45},
  "caption_keywords": ["rule", "room", "hotel", "promise", "laughter", "door", "empty", "tv", "screen", "elevator", "numbers",
                       "normal", "flickered", "unlocked", "copy", "lobby", "furniture", "clocks", "photos", "older", "pictures",
                       "phone", "photo", "badge", "golden", "shift"],
  "caption_keywords_red": ["never", "100", "smiling", "wrong", "backward", "leave", "manager", "red", "shadow", "gone", "another", "nope"],
  "cast": [
    {"id": "max", "name": "Max", "role": "hero", "look": MAX},
    {"id": "manager", "name": "Manager", "role": "manager", "look": MANAGER},
    {"id": "shadow", "role": "shadow", "look": SHADOW},
    {"id": "clone", "role": "clone", "look": CLONE},
  ],
  "scenes": [],
}
S = ep["scenes"]


def sc(id, narration, setting, chars, shots, effects=None, sfx=None, voice=None, music=None, props=None, grade="night",
       tod="night", pause=None):
    d = {"id": id, "narration": narration, "setting": setting, "time_of_day": tod, "characters": chars, "shots": shots}
    for k, v in (("voice", voice), ("effects", effects), ("sfx", sfx), ("music", music), ("props", props), ("grade", grade)):
        if v:
            d[k] = v
    if pause is not None:
        d["pause_after"] = pause
    if EMO.get(id):
        d["emotion"] = EMO[id]
    S.append(d)


def path(frm, to, look, look_to=None, fov=50, fov_to=None, ease="inout", at=None):
    p = {"camera": "path", "from": frm, "to": to, "look": look, "fov": fov, "ease": ease}
    if look_to: p["look_to"] = look_to
    if fov_to: p["fov_to"] = fov_to
    if at is not None: p["at"] = at
    return p


def still(frm, look, fov=40, drift=(0, 0, -0.4), fov_to=None, at=None):
    """Fast ruhige Einstellung mit leichtem Schub (nie ganz statisch)."""
    to = [frm[0] + drift[0], frm[1] + drift[1], frm[2] + drift[2]]
    return path(frm, to, look, fov=fov, fov_to=fov_to, at=at)


def M(action="idle", position="lobby", offset=None, facing=None, **kw):
    d = {"id": "max", "action": action, "position": position}
    if offset: d["offset"] = offset
    if facing is not None: d["facing"] = facing
    d.update(kw)
    return d


def fx(type, **kw):
    e = {"type": type, **kw}
    if "at" not in e and "on_word" not in e: e["at"] = 0
    return e


# Positionen in der Lobby: Max beim Gespräch, Manager davor
MAX_TALK = M("idle", "lobby", [1.2, 0, 1.2], -139)
MGR_TALK = {"id": "manager", "action": "talk", "position": "lobby", "offset": [-2.4, 0, -3.0], "facing": 40}
DESK_MAX = M("idle", "behind_desk", None, 0)
FLICKER = fx("flicker", duration=30, strength=0.55)
ELEV_OPEN = fx("elevator", **{"from": 1, "to": 1, "duration": 0.1})

# ======================= 1: Die Warnung =======================
sc("hook", "This hotel has one rule.", "hotel_exterior",
   [M("walk", "carpet", move=[[0, 8], [0, 0]])],
   [path([0, 150, 200], [0, 60, 95], [0, 60, -26], look_to=[0, 30, -20], fov=50, fov_to=46)],
   sfx=[{"name": "whoosh", "at": 0, "volume": 0.6}, {"name": "riser", "at": 0.2, "volume": 0.4}],
   voice=NARR, music="intro", grade="night")
sc("rule", "NEVER enter Room 100.", "hotel_exterior",
   [M("walk", "carpet", move=[[0, 2], [0, -6]])],
   [path([4, 14, 34], [2, 6.5, 20], [0, 12, -12], look_to=[0, 4.5, 0], fov=50, fov_to=42)],
   sfx=[{"name": "footsteps", "at": 0.1, "volume": 0.5}, {"name": "vine_boom", "on_word": "never", "volume": 0.7}],
   voice=NARR, music="intro", grade="night")
sc("welcome", "Welcome. You can enter every room... except Room 100.", "hotel_lobby",
   [M("walk", "lobby", move=[[1.2, 10], [1.2, 1.2]]),
    {"id": "manager", "action": "walk", "position": "lobby", "move": [[-4.0, -6.5], [-2.4, -3.0]]}],
   [path([14, 9, 22], [11, 8, 18], [-1, 4, 2], fov=52),
    still([2.0, 6.0, 6.8], [-2.4, 5.0, 1.0], fov=40),
    still([0.2, 5.6, 4.6], [-2.4, 5.3, 1.0], fov=34, drift=(0, 0, -0.3))],
   sfx=[{"name": "ding", "at": 0.2, "volume": 0.35}, {"name": "footsteps", "at": 0, "volume": 0.4}],
   voice=MGR, music="build", grade="warm")
sc("why", "Why? What's in there?", "hotel_lobby",
   [{**MAX_TALK, "action": "talk", "look": {**MAX, "face": "worried"}}, {**MGR_TALK, "action": "idle"}],
   [still([-0.9, 5.7, 2.6], [1.2, 5.2, 5.2], fov=38),
    still([8, 6, 6], [-0.2, 4.5, 3.4], fov=44)],
   voice=MAXV, music="build", grade="warm")
sc("promise", "Promise me you won't open it.", "hotel_lobby",
   [MAX_TALK, {**MGR_TALK, "action": "scared"}],
   [path([0.4, 5.7, 5.2], [0.0, 5.6, 4.6], [-2.4, 5.25, 1.0], fov=38, fov_to=32)],
   sfx=[{"name": "heartbeat", "at": 0, "volume": 0.5}],
   voice={**MGR, "speed_factor": 0.88}, music="tension", grade="warm", pause=0.3)

# ======================= 2: Zimmer 23 =======================
sc("night", "That night, Max checked Room 23.", "hotel_hallway",
   [M("walk", "hall", move=[[0, 4], [-2.0, -10.5]])],
   [path([1.5, 6.5, 16], [0.6, 6.2, 4], [0, 4.5, 4], look_to=[-2.5, 4.5, -8], fov=50)],
   sfx=[{"name": "footsteps", "at": 0, "volume": 0.5}],
   voice=NARR, music="tension")
sc("laugh", "Hehehe...", "hotel_hallway",
   [M("scared", "door23", None, -90)],
   [path([2.5, 5.2, -1.5], [1.5, 5.0, -3.0], [-4.5, 4.5, -7.5], fov=46)],
   effects=[fx("flicker", duration=3, strength=0.4)],
   voice=GHOST, music="silence")
sc("hello", "Hello? Anybody there?", "hotel_hallway",
   [M("talk", "door23", None, -60, look={**MAX, "face": "worried"})],
   [still([-5.0, 5.4, -3.6], [-3.2, 5.1, -7.0], fov=40)],
   voice=MAXV, music="silence")
sc("open", "He opened the door.", "hotel_hallway",
   [M("touch", "door23", [0.6, 0, 0], -90)],
   [path([2.0, 5.6, -2.6], [1.2, 5.4, -3.6], [-5.5, 4.2, -7.0], fov=48)],
   effects=[fx("hotel_door", door=23, **{"from": 0, "to": 1}, duration=1.8, at=0.2)],
   sfx=[{"name": "creak", "at": 0.2, "volume": 0.6}],
   voice=NARR, music="silence")
sc("empty", "Completely empty.", "hotel_room",
   [M("scared", "doorway", None, 180)],
   [path([3, 8, -8], [2.4, 7.6, -6], [0, 4.5, 6], fov=56)],
   sfx=[{"name": "rumble", "at": 0, "volume": 0.3}],
   voice=NARR, music="silence")
MAX_ROOM = M("idle", "room_center", [0, 0, 4], 142)
sc("tv", "Then the TV turned on.", "hotel_room",
   [MAX_ROOM],
   [path([-3.5, 8.0, 10.0], [-3.0, 7.8, 9.0], [7.8, 4.4, -5.9], fov=44)],
   effects=[fx("tv", mode="static", on_word="turned")],
   sfx=[{"name": "static", "on_word": "turned", "volume": 0.6}],
   voice=NARR, music="tension")
TV_CLOSE = path([1.25, 4.7, -3.6], [2.6, 4.7, -4.1], [7.84, 4.6, -5.94], fov=40, fov_to=36)
sc("screen", "It showed Max... and he was smiling.", "hotel_room",
   [{**MAX_ROOM, "action": "shocked"}],
   [TV_CLOSE,
    still([2.5, 5.3, 0.9], [0, 5.2, 4.0], fov=36, drift=(-0.3, 0, 0.3)),
    {**path([2.4, 4.7, -4.2], [3.6, 4.7, -4.7], [7.84, 4.6, -5.94], fov=36, fov_to=30), "at": 3.0}],
   effects=[fx("tv", mode="max")],
   sfx=[{"name": "static", "at": 0, "volume": 0.3}, {"name": "stinger", "on_word": "smiling", "volume": 0.7}],
   voice=NARR, music="tension", pause=0.25)
sc("nope", "Nope!", "hotel_hallway",
   [M("shocked", "door23", [1.6, 0, 0.6], 70)],
   [still([4.0, 5.4, -2.6], [-2.5, 4.6, -7.0], fov=50)],
   effects=[fx("hotel_door", door=23, **{"from": 1, "to": 0}, duration=0.25, at=0.1), {"type": "shake", "at": 0.35}],
   sfx=[{"name": "wood_hit", "at": 0.35, "volume": 0.8}],
   voice={**MAXV, "speed_factor": 1.1}, music="break", pause=0.2)

# ======================= 3: Der Aufzug =======================
ELEV_FRONT = [10, 5.2, -4]
sc("elevator", "Then the elevator opened... by itself.", "hotel_lobby",
   [DESK_MAX],
   [path([2, 7, 14], [2, 6.6, 12], [2, 5, -10], fov=52),
    still([10, 5.2, -4], [10, 4.6, -16], fov=46)],
   effects=[fx("elevator", **{"from": 0, "to": 1}, duration=1.6, on_word="opened")],
   sfx=[{"name": "ding", "on_word": "opened", "volume": 0.6}],
   voice=NARR, music="tension")
sc("numbers", "Empty. Then the numbers changed.", "hotel_lobby",
   [DESK_MAX],
   [still([10, 5, -7], [10, 4, -20], fov=44),
    still([10, 9.6, -5.6], [10, 10.4, -14.4], fov=40, drift=(0, 0, -0.6))],
   effects=[ELEV_OPEN, fx("clock", kind="elevator", seq=["23", "45", "67", "99", "100"], interval=0.55, on_word="changed")],
   sfx=[{"name": "blip", "on_word": "changed", "volume": 0.4}, {"name": "blip", "on_word": "changed", "offset_s": 0.55, "volume": 0.4},
        {"name": "blip", "on_word": "changed", "offset_s": 1.1, "volume": 0.4}, {"name": "blip", "on_word": "changed", "offset_s": 1.65, "volume": 0.4},
        {"name": "vine_boom", "on_word": "changed", "offset_s": 2.2, "volume": 0.6}],
   voice=NARR, music="tension", pause=0.3)
sc("notnormal", "Okay... that's not normal.", "hotel_lobby",
   [M("scared", "elevator", None, 0, look={**MAX, "face": "worried"})],
   [still([10, 6, -3.5], [10, 5.2, -11.5], fov=40),
    still([4.5, 5.6, -6.0], [9.6, 5.2, -11.6], fov=34)],
   effects=[ELEV_OPEN, fx("clock", kind="elevator", text="100")],
   sfx=[{"name": "rumble", "at": 0, "volume": 0.4}],
   voice=MAXV, music="tension")
sc("closeopen", "The doors slowly closed... and then they opened again.", "hotel_lobby",
   [M("idle", "elevator", [3.0, 0, 2.0], -150)],
   [still([9.5, 5.5, -2.5], [10, 4.8, -15], fov=46),
    still([9.5, 8.0, -4.0], [10, 8.6, -15], fov=50, drift=(0, 0, -0.8))],
   effects=[fx("elevator", **{"from": 1, "to": 0}, duration=1.2, at=0),
            fx("elevator", **{"from": 0, "to": 1}, duration=0.5, on_word="opened"),
            fx("clock", kind="elevator", text="100"), fx("clock", kind="elevator", text="ROOM 100", on_word="opened")],
   sfx=[{"name": "ding", "on_word": "opened", "volume": 0.6}, {"name": "stinger", "on_word": "again", "volume": 0.7}],
   voice=NARR, music="tension", pause=0.3)

# ======================= 4: Das verbotene Zimmer =======================
sc("walk100", "Max walked to Room 100.", "hotel_hallway_dark",
   [M("walk", "room100", move=[[0, 24], [0, 4]])],
   [path([1.2, 7, -63], [1.0, 6.6, -84], [0, 4.5, -80], look_to=[0, 4.2, -106], fov=50, ease="linear")],
   effects=[FLICKER],
   sfx=[{"name": "footsteps", "at": 0, "volume": 0.55}, {"name": "heartbeat", "at": 0.5, "volume": 0.5}],
   voice=NARR, music="tension", grade="horror")
sc("unlock", "Lights flickered. He unlocked the door.", "hotel_hallway_dark",
   [M("touch", "room100", [0.8, 0, 3.2], 180)],
   [still([3.5, 4.0, -89], [0, 4.0, -107], fov=46),
    still([-2.6, 5.0, -98.6], [0.4, 4.2, -107.5], fov=46)],
   effects=[fx("flicker", duration=30, strength=0.9), fx("hotel_door", door=100, **{"from": 0, "to": 1}, duration=2.2, on_word="unlocked", offset_s=0.4)],
   sfx=[{"name": "lock", "on_word": "unlocked", "volume": 0.7}, {"name": "creak", "on_word": "unlocked", "offset_s": 0.4, "volume": 0.6}],
   voice=NARR, music="tension", grade="horror", pause=0.25)
R100_IN = M("idle", "entrance", [0, 0, 0], 180)
sc("inside", "Inside was a copy of the lobby... but wrong.", "room_100",
   [R100_IN],
   [path([2.6, 7.2, 21], [2.0, 7.0, 18.5], [0, 6, 0], fov=56),
    path([8, 7, 17], [6.5, 7.2, 16], [-4, 10, 2], fov=58)],
   sfx=[{"name": "rumble", "at": 0, "volume": 0.4}, {"name": "glitch", "on_word": "wrong", "volume": 0.5}],
   voice=NARR, music="reveal", grade="horror")
sc("weird", "Furniture floating upside down. Clocks running backward. Hundreds of photos.", "room_100",
   [R100_IN],
   [path([-2.0, 8.5, 16.5], [-3.0, 8.8, 15.5], [-9, 11.5, 10], fov=46),
    still([-4, 11.6, -5.0], [-4, 12.4, -14.4], fov=40, drift=(0, 0, -1.0)),
    path([8, 8, 12], [8, 8, -4], [22, 8.5, 12], look_to=[22, 8.5, -4], fov=52, ease="linear")],
   sfx=[{"name": "tick", "on_word": "Clocks", "volume": 0.5}, {"name": "whoosh", "on_word": "photos", "volume": 0.4}],
   voice=NARR, music="reveal", grade="horror")
MAX_PHOTO = M("idle", "lobby", [-17.2, 0, -3.3], -90)
sc("photo1", "One photo showed Max... older.", "room_100",
   [M("walk", "lobby", move=[[-11, -3.3], [-17.2, -3.3]])],
   [path([-8, 6.2, 5.5], [-9.5, 6.0, 4.5], [-19, 5.2, 0.7], fov=50),
    still([-15.2, 6.0, 1.6], [-21.5, 6.0, 4.0], fov=48, drift=(-0.5, 0, 0.2)),
    still([-20.4, 5.4, 0.4], [-17.2, 5.2, 0.7], fov=38)],
   sfx=[{"name": "stinger", "on_word": "older", "volume": 0.55}],
   voice=NARR, music="reveal", grade="horror", pause=0.3)
sc("photo2", "The next... even older.", "room_100",
   [M("shocked", "lobby", [-17.2, 0, -3.3], 90)],
   [still([-15.4, 6.0, -4.6], [-21.5, 6.0, -2.6], fov=48, drift=(-0.6, 0, 0.2)),
    still([-20.6, 5.4, -1.4], [-17.2, 5.0, 0.7], fov=50)],
   sfx=[{"name": "vine_boom", "on_word": "older", "volume": 0.6}],
   voice=NARR, music="reveal", grade="horror", pause=0.25)
sc("wait", "Wait... why am I in these pictures?!", "room_100",
   [M("shocked", "lobby", [-17.2, 0, -3.3], 90)],
   [path([-21.0, 5.4, -1.0], [-20.6, 5.3, -0.6], [-17.2, 5.0, 0.7], fov=54, fov_to=42),
    path([-4, 7, 12], [-5, 7, 10.5], [-19, 6, 0], fov=52)],
   voice={**MAXV, "speed_factor": 1.05}, music="reveal", grade="horror", pause=0.3)

# ======================= 5: Das Geheimnis =======================
PHONE_PROP = {"id": "phone", "type": "telephone", "position": "phone_table", "rotation": 30}
MAX_CALL = M("call", "lobby", [4.6, 0, 0.2], -90, holding="handset")
sc("ring", "Then an old phone rang.", "room_100",
   [M("shocked", "lobby", [-17.2, 0, -3.3], 70)],
   [still([4.5, 4.2, 7.5], [2, 2.8, 4], fov=36, drift=(-0.3, 0, -0.3)),
    still([-12, 6.0, 1.5], [-17.2, 5.2, -3.3], fov=40)],
   props=[PHONE_PROP],
   effects=[fx("toy", target="phone", mode="ring")],
   sfx=[{"name": "old_phone", "at": 0, "volume": 0.7}],
   voice=NARR, music="silence", grade="horror")
CALL_CAM = still([1.2, 5.8, 6.6], [4.6, 5.2, 4.2], fov=38)
sc("leave", "Max... you need to leave.", "room_100",
   [MAX_CALL], [CALL_CAM, still([1.0, 5.5, 5.8], [4.6, 5.2, 4.2], fov=38)],
   props=[{**PHONE_PROP, "mode": "lifted"}],
   sfx=[{"name": "static", "at": 0, "volume": 0.3}],
   voice=PHONE, music="silence", grade="horror")
sc("who", "Who is this?", "room_100",
   [{**MAX_CALL, "look": {**MAX, "face": "worried"}}], [still([0.6, 5.6, 2.4], [4.6, 5.2, 4.2], fov=44)],
   props=[{**PHONE_PROP, "mode": "lifted"}],
   voice=MAXV, music="silence", grade="horror", pause=0.25)
sc("now", "You're the manager now.", "room_100",
   [MAX_CALL],
   [path([0.6, 5.5, 6.6], [1.6, 5.4, 5.8], [4.6, 5.2, 4.2], fov=42, fov_to=34)],
   props=[{**PHONE_PROP, "mode": "lifted"}],
   sfx=[{"name": "static", "at": 0, "volume": 0.3}, {"name": "stinger", "at": 1.2, "volume": 0.7}],
   voice={**PHONE, "speed_factor": 0.82}, music="silence", grade="horror", pause=0.3)
sc("change", "Every photo changed... and the lights turned red.", "room_100",
   [{**MAX_CALL, "action": "shocked", "holding": "none"}],
   [still([-12, 6.4, 7.5], [-21.5, 6, 0.7], fov=54, drift=(0, 0, -0.6)),
    still([10, 9, 16], [-5, 5, 0], fov=56)],
   props=[{**PHONE_PROP, "mode": "lifted"}],
   effects=[fx("photos"), {"type": "flash", "at": 0.05, "duration": 0.4}, {"type": "glitch", "at": 0.05},
            {"type": "flash", "on_word": "red", "duration": 1.2, "color": "#ff1a1a"}, fx("flicker", duration=30, strength=0.8, on_word="red")],
   sfx=[{"name": "glitch", "at": 0, "volume": 0.6}, {"name": "alarm", "on_word": "red", "volume": 0.4}],
   voice=NARR, music="drop", grade="horror")
sc("shadow", "Then a shadow appeared behind him.", "room_100",
   [M("shocked", "lobby", [4.6, 0, 0.2], 20),
    {"id": "shadow", "action": "still", "position": "lobby", "offset": [6.0, 0, -2.6], "facing": 10}],
   [still([5.4, 5.4, 8.6], [4.6, 5.0, 4.2], fov=36),
    {**still([5.0, 6.0, 15.5], [5.4, 5.0, 1.5], fov=44, drift=(0, 0, -0.8)), "at": 1.0}],
   props=[{**PHONE_PROP, "mode": "lifted"}],
   effects=[fx("photos"), {"type": "appear", "target": "shadow", "on_word": "shadow"}, fx("flicker", duration=30, strength=0.7)],
   sfx=[{"name": "metal_drop", "at": 0.2, "volume": 0.6}, {"name": "stinger", "on_word": "shadow", "volume": 0.8}],
   voice=NARR, music="drop", grade="horror")

# ======================= 6: Die Wendung =======================
sc("run", "I'm out!", "hotel_hallway_dark",
   [M("run", "room100", move=[[0, -4], [0, 14]], look={**MAX, "face": "shocked"})],
   [path([1.5, 4.0, -80], [1.3, 4.0, -78], [0, 3.6, -96], fov=52)],
   effects=[FLICKER],
   sfx=[{"name": "footsteps", "at": 0, "volume": 0.6}, {"name": "whoosh", "at": 0.3, "volume": 0.5}],
   voice={**MAXV, "speed_factor": 1.15}, music="drop", grade="horror")
sc("gone", "The old manager was gone.", "hotel_lobby",
   [M("walk", "lobby", move=[[12, 2], [2, -1]])],
   [path([-10, 9, 16], [-8, 8.5, 14], [2, 4, -4], fov=54)],
   sfx=[{"name": "footsteps", "at": 0, "volume": 0.4}],
   voice=NARR, music="silence")
sc("badge", "On the desk: a golden badge.", "hotel_lobby",
   [],
   [path([-4, 7.6, -0.2], [-4, 5.4, -3.2], [-4, 3.5, -5.7], fov=40, fov_to=30)],
   props=[{"id": "badge", "type": "name_badge", "position": "desk_top", "rotation": 0}],
   sfx=[{"name": "bling", "on_word": "golden", "volume": 0.6}],
   voice=NARR, music="silence", pause=0.6)
sc("noway", "No... no way.", "hotel_lobby",
   [M("hands", "behind_desk", None, 0, look={**MAX, "face": "worried"})],
   [still([-4, 6.4, -1.5], [-4, 5.0, -8.5], fov=36),
    still([-3.4, 5.2, -3.8], [-4, 5.2, -8.6], fov=44)],
   props=[{"id": "badge", "type": "name_badge", "position": "behind_desk", "offset": [0, 3.75, 1.7]}],
   voice={**MAXV, "speed_factor": 0.9}, music="silence", pause=0.3)
END_PROPS = [{"id": "badge", "type": "name_badge", "position": "behind_desk", "offset": [0, 3.75, 1.7]}]
CLONE_IN = {"id": "clone", "action": "still", "position": "elevator_inside", "facing": 0}
sc("opened", "Behind him, the elevator opened.", "hotel_lobby",
   [M("hands", "behind_desk", None, 0), CLONE_IN],
   [still([-2.5, 6.5, 20], [1.8, 5, -12], fov=50, drift=(0, 0, -1.2))],
   props=END_PROPS,
   effects=[fx("elevator", **{"from": 0, "to": 1}, duration=1.8, on_word="opened", light=6), fx("clock", kind="elevator", text="ROOM 100")],
   sfx=[{"name": "ding", "on_word": "opened", "volume": 0.7}],
   voice=NARR, music="silence")
sc("shift", "Your shift starts now.", "hotel_lobby",
   [M("shocked", "behind_desk", None, 0), CLONE_IN],
   [still([-4, 6.0, -3.2], [-4, 5.2, -9], fov=34, drift=(0, 0, -0.5))],
   props=END_PROPS,
   effects=[ELEV_OPEN, fx("elevator", **{"from": 1, "to": 1}, duration=0.1, light=6), fx("turn", target="max", to_deg=160, at=1.3, duration=0.7)],
   sfx=[{"name": "inhale", "at": 0, "volume": 0.4}],
   voice=GHOST, music="silence", pause=0.2)
sc("figure", "Inside stood... another Max.", "hotel_lobby",
   [M("shocked", "behind_desk", None, 160), CLONE_IN],
   [still([3.5, 6.6, -5.0], [10, 5, -18.6], fov=34),
    path([10, 5.6, -11.5], [10, 5.5, -13.5], [10, 5.3, -18.6], fov=34, fov_to=24)],
   props=END_PROPS,
   effects=[ELEV_OPEN, fx("elevator", **{"from": 1, "to": 1}, duration=0.1, light=9), fx("clock", kind="elevator", text="ROOM 100"),
            {"type": "blackout", "on_word": "Max", "offset_s": 1.3}],
   sfx=[{"name": "stinger", "on_word": "another", "volume": 0.7}, {"name": "final_hit", "on_word": "Max", "offset_s": 1.3, "volume": 0.9}],
   voice=NARR, music="reveal", pause=1.6)

with open(os.path.join(EP, "episode.json"), "w") as f:
    json.dump(ep, f, indent=1, ensure_ascii=False)
print("ok", len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter")
