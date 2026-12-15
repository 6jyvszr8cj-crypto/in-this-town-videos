"""Erzeugt episodes/my-toys-come-alive-at-3-am/episode.json (eigenständige Horror-Comedy: Spielzeug wird um 3 Uhr lebendig)."""
import json, os

EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "my-toys-come-alive-at-3-am")
os.makedirs(EP, exist_ok=True)

# Max: Streetwear – lila Hoodie, Goldkette, weiße Sneaker, Cap
MAX = {"skin": "#eac086", "hair": "#2b1b10", "hair_style": "messy", "hoodie": True, "shirt": "#7b2cbf",
       "pants": "#22223b", "shoes": "#f1f1f1", "chain": "gold", "face": "neutral"}
MAX_PLASTIC = {**MAX, "plastic": True}
NARR = {"name": "af_heart", "speed_factor": 1.0}
MAXV = {"name": "am_puck", "speed_factor": 1.0}
TEDDY = {"name": "am_fenrir", "speed_factor": 0.92, "fx": "deep", "pitch": 0.9}
WHISPER = {"name": "am_fenrir", "speed_factor": 0.85, "fx": "whisper", "pitch": 0.95}

ep = {
  "id": "my-toys-come-alive-at-3-am",
  "title": "In This Town, My Toys Come Alive at 3 AM",
  "premise": "Standalone horror-comedy: Max buys an old teddy at a flea market. At 3 AM his toys come alive, throw a party on camera, chase him through the house - and turn him into a limited-edition action figure.",
  "duration": {"min": 55, "max": 63},
  "voice": {"name": "af_heart", "speed": 1.05, "lang": "en-us", "pace": "fast", "max_speed": 1.3},
  "music": {"track": "synth:spooky", "volume": 0.45},
  "caption_keywords": ["toys", "alive", "five", "dollars", "steal", "security", "camera", "footage", "joyride", "pizza",
                       "danced", "table", "secret", "meeting", "box", "turned", "chased", "house", "blanket", "silent",
                       "plastic", "action", "figure", "limited", "edition"],
  "caption_keywords_red": ["three", "idea", "awake", "heck", "way", "why", "ten", "years", "tonight", "us", "nooooo", "nope"],
  "cast": [
    {"id": "max", "name": "Max", "role": "hero", "look": MAX},
    {"id": "shoppers", "role": "crowd", "look": {}},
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
    S.append(d)


def path(frm, to, look, look_to=None, fov=50, fov_to=None, ease="inout", roll=None):
    p = {"camera": "path", "from": frm, "to": to, "look": look, "fov": fov, "ease": ease}
    if look_to: p["look_to"] = look_to
    if fov_to: p["fov_to"] = fov_to
    if roll is not None: p["roll"] = roll
    return p


def toy(target, mode, at=0, **kw):
    return {"type": "toy", "target": target, "mode": mode, "at": at, **kw}


# Schlafzimmer: Bett (6,0,-7.4), Matratze ≈ 2.05, Kissen z ≈ -10; Uhr auf dem Nachttisch
CLOCK = [10.6, 3.0, -9.4]
BED = [6, 0.75, -3.6]          # Anker "bed"
MAX_BED = {"id": "max", "position": "bed", "offset": [0, -0.2, -3.5], "facing": 0}
TEDDY_BED = {"id": "teddy", "type": "teddy", "position": "bed", "offset": [1.9, 1.3, -5.6], "rotation": -70, "scale": 0.6}
ALIVE = {"type": "flicker", "at": 0, "duration": 30, "strength": 0.35}
NIGHT_CLOCK = {"type": "clock", "at": 0, "text": "3:00 AM"}

# ======================= 1: Flohmarkt (0–6 s) =======================
TABLE_TEDDY = {"id": "teddy", "type": "teddy", "position": "teddy_table", "offset": [0, 0, -0.2], "rotation": -90, "look": 55, "scale": 0.7}
sc("hook", "In this town, toys come alive at three A.M.", "flea_market",
   [{"id": "shoppers", "action": "walk", "count": 12}],
   [path([2.6, 4.2, 5.6], [3.4, 4.1, 5.0], [6.2, 3.7, 3.8], fov=44, fov_to=34)],
   props=[TABLE_TEDDY],
   effects=[toy("teddy", "look", 0.25, angle=0, look=55)],
   sfx=[{"name": "record_scratch", "at": 0.25, "volume": 0.6}, {"name": "stinger", "on_word": "alive", "volume": 0.6}],
   music="intro", grade="warm", tod="day", voice=NARR)
sc("steal", "Five dollars? That's actually a steal!", "flea_market",
   [{"id": "max", "action": "point", "position": "aisle", "offset": [2.4, 0, 2.2], "facing": 70, "look": {"face": "happy"}},
    {"id": "shoppers", "action": "walk", "count": 12}],
   [path([3.0, 4.8, 13.5], [3.4, 4.6, 12.5], [4.1, 3.6, 4.0], fov=58),
    path([5.0, 5.3, 6.6], [4.8, 5.2, 6.2], [2.4, 4.9, 4.2], fov=40, fov_to=34)],
   props=[TABLE_TEDDY],
   effects=[toy("teddy", "look", 0, angle=0, look=0)],
   sfx=[{"name": "cha_ching", "on_word": "steal", "volume": 0.6}],
   voice=MAXV, music="build", grade="warm", tod="day")
sc("bought", "But Max had NO idea what he just bought...", "flea_market",
   [{"id": "max", "action": "laugh", "position": "aisle", "offset": [2.4, 0, 2.2], "facing": 90}],
   [path([3.6, 4.0, 4.6], [4.1, 4.0, 4.3], [6.2, 3.8, 3.8], fov=38, fov_to=32)],
   props=[TABLE_TEDDY],
   effects=[toy("teddy", "blink", 0.4, angle=0)],
   sfx=[{"name": "vine_boom", "on_word": "idea", "volume": 0.7}],
   music="tension", grade="warm", tod="day", voice=NARR, pause=0.2)

# ======================= 2: 3 Uhr nachts (6–14 s) =======================
sc("night", "That night, the clock hit three A.M.", "bedroom",
   [{**MAX_BED, "action": "sleep"}],
   [path([2.0, 7.5, 6.0], [4.6, 6.4, 0.5], [6, 2.4, -8.5], fov=48),
    {**path([7.2, 5.0, -2.2], [7.9, 4.6, -3.5], CLOCK, fov=34, fov_to=30), "at": 1.0}],
   props=[{**TEDDY_BED, "offset": [-7.5, 2.9, 0.4], "rotation": 0}],
   effects=[{"type": "clock", "at": 0, "seq": ["2:59 AM", "3:00 AM"], "interval": 1.6}],
   sfx=[{"name": "clock_tick", "at": 0.3, "volume": 0.6}, {"name": "clock_tick", "at": 1.3, "volume": 0.6},
        {"name": "bell", "at": 1.6, "volume": 0.6}],
   music="silence", grade="horror")
sc("whisper", "Max...", "bedroom",
   [{**MAX_BED, "action": "sleep"}],
   [path([5.2, 6.0, -2.2], [5.6, 5.0, -4.6], [6, 2.4, -9.6], fov=44)],
   props=[TEDDY_BED],
   effects=[NIGHT_CLOCK, ALIVE],
   sfx=[{"name": "inhale", "at": 0, "volume": 0.4}],
   voice=WHISPER, music="silence", grade="horror", pause=0.15)
sc("awake", "Are you awake?", "bedroom",
   [{**MAX_BED, "action": "lie_awake"}],
   [path([2.4, 5.6, -5.0], [2.8, 5.4, -5.6], [6.8, 2.8, -9.2], fov=42, fov_to=34)],
   props=[TEDDY_BED],
   effects=[NIGHT_CLOCK, ALIVE, toy("teddy", "talk", 0)],
   sfx=[{"name": "heartbeat", "at": 0, "volume": 0.6}],
   voice=WHISPER, music="silence", grade="horror", pause=0.15)
sc("heck", "WHAT THE HECK?!", "bedroom",
   [{**MAX_BED, "action": "bed_scream"}],
   [path([6.0, 7.0, 3.0], [6.0, 6.2, 0.0], [5.4, 3.6, -8.8], fov=50)],
   props=[TEDDY_BED],
   effects=[NIGHT_CLOCK, {"type": "shake", "at": 0}, toy("teddy", "creepy", 0)],
   sfx=[{"name": "stinger", "at": 0, "volume": 0.8}, {"name": "boing", "on_word": "heck", "volume": 0.5}],
   voice={**MAXV, "speed_factor": 1.1}, music="drop", grade="horror", pause=0.1)

# ======================= 3: Überwachungskamera (14–23 s) =======================
SEC_CAM = {"id": "cam", "type": "security_cam", "position": "center", "offset": [-13.4, 9.0, -10.2], "rotation": 40}
DAY_CLOCK = {"type": "clock", "at": 0, "text": "8:00 AM"}
sc("camera", "The next morning, Max set up a security camera.", "bedroom_day",
   [{"id": "max", "action": "flex", "position": "center", "offset": [-6.5, 0, -4.0], "facing": 15, "look": {"face": "smug"}}],
   [path([1.0, 5.6, 9.0], [0.0, 5.8, 7.0], [-7.5, 5.6, -6.0], fov=50),
    {**path([-10.2, 8.4, -6.2], [-10.6, 8.5, -6.8], [-13.4, 8.8, -10.2], fov=40, fov_to=32), "at": 1.7}],
   props=[SEC_CAM], effects=[DAY_CLOCK],
   sfx=[{"name": "blip", "on_word": "camera", "volume": 0.6}],
   music="break", grade="warm", tod="day", voice=NARR)

CCTV_CAM = [-12.5, 10.0, -9.0]
PARTY_PROPS = [
    {"id": "car", "type": "robot_car", "position": "center", "offset": [-3, 0, 2]},
    {"id": "teddy", "type": "teddy", "position": "bed", "offset": [-1.4, 1.3, -2.0], "rotation": 0, "scale": 0.7, "mode": "eat"},
    {"id": "table", "type": "table", "position": "center", "offset": [-6.5, 0, -2.5]},
    {"id": "dino", "type": "dino", "position": "center", "offset": [-6.5, 2.43, -2.5], "scale": 0.8, "mode": "dance"},
    {"id": "board", "type": "meeting_board", "position": "center", "offset": [4.4, 0, 1.6], "rotation": -30},
    {"id": "soldier", "type": "toy_soldier", "position": "center", "offset": [2.4, 0, 3.0], "rotation": -50, "mode": "speech"},
    {"id": "aud", "type": "toy_audience", "position": "center", "offset": [0.8, 0, 5.2], "rotation": 140},
]
DRIVE_LOOP = [{"type": "drive", "target": "car", "at": 0, "duration": 2.4, "from": [-9, 0, 4], "to": [3, 0, -1]},
              {"type": "drive", "target": "car", "at": 2.4, "duration": 2.4, "from": [3, 0, -1], "to": [-6, 0, 5]}]
CCTV = {"type": "clock", "at": 0, "text": "3:00 AM"}
CCTV_ = {"type": "cctv", "at": 0, "duration": 30, "start_time": [3, 0, 4], "cam": "CAM 01 · BEDROOM"}
SLEEPER = [{**MAX_BED, "action": "sleep"}]
sc("joyride", "At three A.M., the robot went on a joyride.", "bedroom",
   SLEEPER,
   [path(CCTV_CAM, [-12.3, 9.9, -8.8], [1.0, 1.0, 0.0], fov=68, ease="linear")],
   props=PARTY_PROPS, effects=[CCTV, CCTV_, *DRIVE_LOOP], sfx=[{"name": "honk", "on_word": "joyride", "volume": 0.6}, {"name": "static", "at": 0, "volume": 0.35}],
   music="drop", grade="cctv", voice=NARR)
sc("pizza", "Teddy ate Max's leftover pizza.", "bedroom",
   SLEEPER,
   [path([4.0, 4.6, -1.4], [4.2, 4.3, -2.2], [4.6, 3.0, -5.6], fov=46)],
   props=PARTY_PROPS, effects=[CCTV, {**CCTV_, "cam": "CAM 01 · ZOOM x4"}],
   sfx=[{"name": "bloop", "on_word": "pizza", "volume": 0.6}],
   music="drop", grade="cctv", voice=NARR)
sc("dance", "The dinosaur danced on the table.", "bedroom",
   SLEEPER,
   [path([-2.2, 6.4, 5.0], [-2.8, 6.0, 3.6], [-6.5, 3.8, -2.5], fov=50)],
   props=PARTY_PROPS, effects=[CCTV, {**CCTV_, "cam": "CAM 01 · ZOOM x4"}, toy("dino", "dance", 0, hop=0.25)],
   sfx=[{"name": "airhorn", "on_word": "danced", "volume": 0.45}],
   music="drop", grade="cctv", voice=NARR)
sc("meeting", "And the soldier held a secret meeting.", "bedroom",
   SLEEPER,
   [path([-0.5, 4.6, 10.5], [-0.2, 4.5, 9.6], [3.4, 2.8, 2.2], fov=54)],
   props=PARTY_PROPS, effects=[CCTV, {**CCTV_, "cam": "CAM 01 · ZOOM x4"}],
   sfx=[{"name": "slide_whistle", "on_word": "secret", "volume": 0.45}],
   music="drop", grade="cctv", voice=NARR)

# ======================= 4: Max sieht die Aufnahmen (23–35 s) =======================
sc("noway", "THERE IS NO WAY!", "bedroom_day",
   [{"id": "max", "action": "shocked", "holding": "phone", "position": "center", "offset": [-1.0, 0, -1.0], "facing": 20}],
   [path([1.6, 5.6, 6.0], [0.4, 5.4, 3.8], [-1.0, 5.0, -1.0], fov=44, fov_to=34)],
   effects=[DAY_CLOCK], sfx=[{"name": "vine_boom", "at": 0, "volume": 0.7}],
   voice={**MAXV, "speed_factor": 1.05}, music="break", grade="warm", tod="day")
FLOOR_TEDDY = {"id": "teddy", "type": "teddy", "position": "center", "offset": [1.6, 0, -3.4], "rotation": -40, "scale": 0.9}
sc("why", "Why are you guys alive?!", "bedroom_day",
   [{"id": "max", "action": "angry", "position": "center", "offset": [-2.2, 0, 0.2], "facing": 140}],
   [path([5.5, 5.0, 9.0], [5.1, 4.8, 8.2], [-1.2, 3.2, -1.2], fov=52)],
   props=[FLOOR_TEDDY],
   effects=[DAY_CLOCK, toy("teddy", "still", 0, pose="stand")],
   voice={**MAXV, "speed_factor": 1.05}, music="break", grade="warm", tod="day")
sc("tenyears", "WE'VE BEEN ALIVE FOR TEN YEARS!", "bedroom_day",
   [{"id": "max", "action": "shocked", "position": "center", "offset": [-2.2, 0, 0.2], "facing": 140}],
   [path([1.4, 2.4, 0.6], [1.2, 2.6, -0.4], [1.6, 2.2, -3.4], fov=44, fov_to=34)],
   props=[FLOOR_TEDDY],
   effects=[DAY_CLOCK, toy("teddy", "talk", 0, pose="stand", red=False), {"type": "shake", "on_word": "ten"}],
   sfx=[{"name": "bass_drop", "on_word": "ten", "volume": 0.6}],
   voice=TEDDY, music="tension", grade="warm", tod="day")

# ======================= 5: Die Rache der Spielzeuge (35–47 s) =======================
GANG = [
    {"id": "teddy", "type": "teddy", "position": "center", "offset": [1.6, 0, -3.4], "rotation": -40, "scale": 0.9, "pose": "stand"},
    {"id": "robot", "type": "robot", "position": "center", "offset": [3.4, 0, -1.6], "rotation": -70},
    {"id": "dino", "type": "dino", "position": "center", "offset": [0.0, 0, -5.4], "rotation": -20, "scale": 0.9},
    {"id": "soldier", "type": "toy_soldier", "position": "center", "offset": [3.8, 0, -4.6], "rotation": -60},
    {"id": "box", "type": "toy_box", "position": "center", "offset": [5.6, 0, -7.6], "rotation": -30},
]
MAX_FACING = {"id": "max", "action": "scared", "position": "center", "offset": [-2.6, 0, 1.2], "facing": 120}
sc("box", "You left us in a box for TEN YEARS, Max.", "bedroom",
   [MAX_FACING],
   [path([-0.6, 3.0, -0.2], [-0.2, 2.8, -0.8], [1.6, 2.0, -3.4], fov=50, fov_to=42),
    {**path([2.0, 6.0, 14.0], [1.8, 5.6, 12.8], [-0.1, 2.5, -0.9], fov=58), "at": 1.6}],
   props=GANG,
   effects=[NIGHT_CLOCK, toy("teddy", "talk", 0, pose="stand", red=True), toy("robot", "still", 0), toy("dino", "still", 0), toy("soldier", "still", 0)],
   sfx=[{"name": "rumble", "at": 0, "volume": 0.5}],
   voice=TEDDY, music="tension", grade="horror")
sc("turn", "Then every toy turned toward Max.", "bedroom",
   [MAX_FACING],
   [path([-0.5, 4.6, 4.6], [-0.9, 4.8, 5.6], [2.2, 1.8, -4.0], fov=52)],
   props=[{**g, "rotation": (g["rotation"] or 0) + 120} for g in GANG],
   effects=[NIGHT_CLOCK, toy("teddy", "still", 0, pose="stand", turn_to=-40, turn_dur=0.25),
            toy("robot", "still", 0.5, turn_to=-70, turn_dur=0.25),
            toy("dino", "still", 0.9, turn_to=-20, turn_dur=0.25),
            toy("soldier", "still", 1.3, turn_to=-60, turn_dur=0.25)],
   sfx=[{"name": "whoosh", "at": 0.1, "volume": 0.5}, {"name": "whoosh", "at": 0.6, "volume": 0.5},
        {"name": "whoosh", "at": 1.0, "volume": 0.5}, {"name": "drone_hit", "at": 1.4, "volume": 0.6}],
   music="silence", grade="horror", voice=NARR)
sc("oneofus", "Tonight... you're one of us.", "bedroom",
   [MAX_FACING],
   [path([-0.6, 3.0, 0.6], [-0.2, 2.9, 0.2], [3.4, 1.8, -1.6], fov=50, fov_to=40),
    path([0.6, 2.8, 1.6], [0.8, 2.7, 0.8], [1.6, 2.1, -3.4], fov=44, fov_to=34)],
   props=GANG,
   effects=[NIGHT_CLOCK, toy("robot", "point", 0, red=True), toy("teddy", "creepy", 0, pose="stand"),
            toy("dino", "roar", 0), toy("soldier", "point", 0)],
   sfx=[{"name": "stinger", "on_word": "us", "volume": 0.8}],
   voice=TEDDY, music="tension", grade="horror")

# Verfolgungsjagd durchs Haus
RUNNERS = [
    {"id": "teddy", "type": "teddy", "position": "center", "pose": "stand", "mode": "run", "scale": 0.9},
    {"id": "robot", "type": "robot", "position": "center", "mode": "run"},
    {"id": "dino", "type": "dino", "position": "center", "mode": "run", "scale": 0.9},
    {"id": "soldier", "type": "toy_soldier", "position": "center", "mode": "run"},
]


def chase_fx(dur, axis="z", a0=-6, a1=9, lane=(-1.6, 1.6, -0.4, 0.9), gap=1.8, lane0=0):
    out = []
    for i, r in enumerate(RUNNERS):
        p0, p1 = a0 - gap * i, a1 - gap * i
        frm, to = ([lane[i], 0, p0], [lane[i], 0, p1]) if axis == "z" else ([p0, 0, lane0 + lane[i]], [p1, 0, lane0 + lane[i]])
        out.append({"type": "drive", "target": r["id"], "at": 0, "duration": dur, "face": "z", "bounce": 0.12, "from": frm, "to": to})
    return out


sc("nope", "Nope! Nope! Nope!", "house_interior",
   [{"id": "max", "action": "run", "position": "center", "move": [[0, -2], [0, 12]], "look": {"face": "shocked"}}],
   [path([1.6, 4.2, 16.0], [1.4, 4.0, 17.0], [0, 3.0, 3.0], fov=56),
    path([-7.0, 3.2, 3.0], [-7.0, 3.2, 8.0], [0, 2.4, 3.0], look_to=[0, 2.4, 8.0], fov=62, ease="linear"),
    path([0.8, 5.0, 16.0], [0.8, 5.0, 16.5], [0, 4.6, 9.5], fov=30)],
   props=RUNNERS, effects=chase_fx(1.9),
   sfx=[{"name": "slide_whistle", "at": 0, "volume": 0.5}, {"name": "boing", "at": 0.9, "volume": 0.5},
        {"name": "boing", "at": 1.7, "volume": 0.5}],
   voice={**MAXV, "speed_factor": 1.15}, music="drop", grade="horror", pause=0.1)
sc("chase", "The toys chased him through the whole house.", "house_interior",
   [{"id": "max", "action": "run", "position": "center", "move": [[2, -8], [-2, 10]], "look": {"face": "shocked"}}],
   [path([0, 14.0, 16.0], [0, 12.0, 18.0], [0, 0, -1.0], fov=56),
    {**path([0.5, 1.4, 12.0], [0.5, 1.6, 13.0], [0, 2.0, 4.0], fov=58), "at": 1.3}],
   props=RUNNERS, effects=chase_fx(2.6, a0=-9, a1=7, lane=(-2.0, 2.0, -0.6, 1.0), gap=2.0),
   sfx=[{"name": "honk", "at": 0.6, "volume": 0.4}, {"name": "crash", "at": 2.2, "volume": 0.5}],
   music="drop", grade="horror", voice=NARR)

# ======================= 6: Verwandlung (47–60 s) =======================
sc("hide", "Max hid under his blanket...", "bedroom",
   [],
   [path([0.5, 6.5, 3.5], [1.2, 6.2, 2.4], [6, 2.4, -7.5], fov=44)],
   props=[{"id": "lump", "type": "blanket_lump", "position": "bed", "offset": [0, 1.3, -3.6]}], effects=[NIGHT_CLOCK],
   sfx=[{"name": "heartbeat", "at": 0, "volume": 0.7}],
   music="tension", grade="horror", voice=NARR, pause=0.2)
sc("silent", "and everything went silent.", "bedroom",
   [],
   [path([6.0, 7.5, 6.0], [6.0, 5.5, 0.0], [6, 2.6, -7.5], fov=46, fov_to=36, ease="inout")],
   props=[{"id": "lump", "type": "blanket_lump", "position": "bed", "offset": [0, 1.3, -3.6], "mode": "still"}],
   effects=[NIGHT_CLOCK, {"type": "blackout", "at": 2.2, "duration": 0.6}],
   music="silence", grade="horror", voice=NARR, pause=0.4)
sc("hands", "The next morning, Max looked down. His hands were PLASTIC.", "bedroom_day",
   [{"id": "max", "action": "hands", "position": "center", "offset": [0, 0, -2.0], "facing": 0, "look": MAX_PLASTIC}],
   [path([0.5, 3.0, 2.8], [0.4, 3.1, 2.2], [0, 4.0, -1.0], fov=52, fov_to=44),
    path([0.8, 4.3, 3.0], [0.6, 4.3, 2.4], [0, 4.9, -2.0], fov=38, fov_to=30)],
   effects=[DAY_CLOCK], sfx=[{"name": "record_scratch", "on_word": "plastic", "volume": 0.6}],
   music="reveal", grade="warm", tod="day", voice=NARR)
PACK = [{"id": "pack", "type": "toy_package", "position": "center", "offset": [0, 0, -2.0], "title": "MAX", "subtitle": "LIMITED EDITION"},
        {"id": "giant", "type": "teddy", "position": "center", "offset": [4.8, 0, -5.6], "rotation": -35, "scale": 2.6, "pose": "stand", "mode": "creepy"}]
sc("figure", "He was now a tiny action figure. Limited edition.", "bedroom_day",
   [{"id": "max", "action": "shocked", "position": "center", "offset": [0, 0.6, -2.0], "facing": 0, "look": MAX_PLASTIC}],
   [path([0.6, 7.0, 14.0], [0.6, 6.4, 11.0], [0.8, 6.0, -2.0], fov=58),
    path([-6.0, 1.2, 9.0], [-5.0, 1.6, 7.0], [2.4, 7.0, -3.0], fov=56)],
   props=PACK, effects=[DAY_CLOCK],
   sfx=[{"name": "bling", "on_word": "limited", "volume": 0.6}],
   music="reveal", grade="warm", tod="day", voice=NARR)
sc("nooo", "NOOOOO!", "bedroom_day",
   [{"id": "max", "action": "shocked", "position": "center", "offset": [0, 0.6, -2.0], "facing": 0, "look": {**MAX_PLASTIC, "face": "cry"}}],
   [path([0, 5.4, 5.0], [0, 5.3, 3.4], [0, 5.0, -2.0], fov=40, fov_to=26, ease="out")],
   props=PACK,
   effects=[DAY_CLOCK, {"type": "shake", "at": 0}, {"type": "freeze", "at": 1.3}, {"type": "flash", "at": 1.3}],
   sfx=[{"name": "final_hit", "at": 0, "volume": 0.8}, {"name": "sad_trombone", "at": 1.3, "volume": 0.6}],
   voice={**MAXV, "speed_factor": 0.9, "phonemes": "nˈoʊoʊoʊoʊ!"}, music="reveal", grade="warm", tod="day", pause=1.2)

with open(os.path.join(EP, "episode.json"), "w") as f:
    json.dump(ep, f, indent=1, ensure_ascii=False)
print("ok", len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter")
