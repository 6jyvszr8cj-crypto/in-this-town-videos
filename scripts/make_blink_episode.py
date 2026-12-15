import json, os
LEO = {"skin": "#f1c27d", "shirt": "#ffc300", "pants": "#3d5a80", "hair": "#6b3e1f", "hair_style": "messy", "face": "neutral",
       "hoodie": True, "backpack": "#2f6fdb"}
EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "nobody-is-allowed-to-blink")
os.makedirs(EP, exist_ok=True)
ep = {
  "id": "nobody-is-allowed-to-blink",
  "title": "In This Town, Nobody Is Allowed to Blink",
  "premise": "Standalone loop: a town where nobody may blink after 6 PM. New kid Leo blinks, gravity reverses, and he discovers the town sits on the head of a sleeping monster - who is about to sneeze.",
  "duration": {"min": 52, "max": 59},
  "voice": {"name": "am_michael", "speed": 1.1, "lang": "en-us", "pace": "fast", "max_speed": 1.32},
  "music": {"track": "synth:dramatic", "volume": 0.42},
  "caption_keywords": ["town", "blink", "6", "pm", "5:59", "glasses", "teachers", "cats", "leo", "kid", "rules", "silent", "fly", "nose",
                        "resist", "gravity", "cars", "sky", "houses", "pizza", "underneath", "eye", "head", "monster", "deep", "breath", "sneeze"],
  "caption_keywords_red": ["terrifying", "three", "two", "one", "blinked", "reversed", "upside", "staring", "gigantic", "woke", "worse", "shaking", "achoooo"],
  "cast": [
    {"id": "leo", "name": "Leo", "role": "kid", "look": LEO},
    {"id": "neighbor", "name": "Neighbor", "role": "adult", "look": {"skin": "#c68642", "shirt": "#9b5de5", "pants": "#22223b", "hair_style": "curly", "hair": "#2b1b10", "accessory": "glasses", "face": "stare"}},
    {"id": "teacher", "name": "Teacher", "role": "teacher", "look": {"skin": "#eac086", "shirt": "#2a9d8f", "pants": "#3d405b", "hair_style": "ponytail", "hair": "#a33b20", "accessory": "glasses", "face": "stare", "tie": "#e63946"}},
    {"id": "grandpa", "name": "Grandpa", "role": "grandpa", "look": {"skin": "#ffdbac", "shirt": "#e76f51", "pants": "#495057", "hair_style": "bald", "beard": "#e9ecef", "face": "stare"}},
    {"id": "townsfolk", "role": "crowd", "look": {"accessory": "sunglasses", "face": "stare"}},
  ],
  "scenes": [],
}
S = ep["scenes"]
def sc(id, narration, setting, chars, shots, effects=None, sfx=None, voice=None, music=None, props=None, grade=None, tod="evening"):
    d = {"id": id, "narration": narration, "setting": setting, "time_of_day": tod, "characters": chars, "shots": shots}
    for k, v in (("voice", voice), ("effects", effects), ("sfx", sfx), ("music", music), ("props", props), ("grade", grade)):
        if v: d[k] = v
    S.append(d)

# Feste Kamera der Loop-Naht: Anfang (Szene 1) == Ende (letzte Szene)
LOOP_CAM = {"camera": "path", "from": [0, 10, 30], "to": [0, 8.5, 24], "look": [0, 7, -12], "fov": 55}
PIV = [0, 10, -12]
PZ = [-22, -46, 110]  # Pizza (Anker "pizza": [-22, -46, 110])
CROWD_STARE = {"id": "townsfolk", "action": "stare", "count": 14, "facing": "camera"}
def eye_cam(f, t, look=(-34, -52, 40), fov=40, ease="out"):
    return {"camera": "path", "from": list(f), "to": list(t), "look": list(look), "fov": fov, "ease": ease}

# 1 HOOK – die Stadt dreht sich (setzt die Drehung vom Videoende fort → nahtlose Schleife)
sc("hook", "In this town, nobody is allowed to blink after 6 PM.", "main_street",
   [CROWD_STARE, {"id": "leo", "action": "float", "position": "front", "look": {}}],
   [LOOP_CAM],
   effects=[{"type": "world_flip", "at": 0, "from_deg": 60, "to_deg": 360, "duration": 1.5, "pivot": PIV, "ease": "out"},
            {"type": "action", "target": "leo", "action": "shocked", "at": 1.5},
            {"type": "comic_text", "text": "NO BLINKING AFTER 6 PM", "screen": [0, 0.62], "on_word": "blink", "color": "#ff3b3b", "size": 9, "tilt": -4, "duration": 1.8}],
   sfx=[{"name": "whoosh", "at": 0}, {"name": "rumble", "at": 0, "volume": 0.6}, {"name": "vine_boom", "on_word": "blink"}], music="drop")
sc("terror", "And what happens if you do... is absolutely terrifying.", "under_town",
   [], [eye_cam((-20, -50, 200), (-30, -52, 150), fov=40)],
   effects=[{"type": "monster", "at": 0, "eye": [0, 0], "eye_to": [0.3, 0], "duration": 2.5, "look": "camera"}],
   sfx=[{"name": "rumble", "at": 0, "volume": 0.7}, {"name": "heartbeat", "on_word": "terrifying"}], music="tension", grade="drama")
# 2 DIE REGELN
sc("clock", "Every evening at exactly 5:59, everyone stops what they're doing.", "main_street",
   [{"id": "townsfolk", "action": "walk", "count": 14}, {"id": "neighbor", "action": "walk", "position": "center"}],
   [{"camera": "wide"}],
   effects=[{"type": "comic_text", "text": "5:59 PM", "screen": [0, 0.6], "on_word": "exactly", "color": "#ffd60a", "size": 6, "tilt": 0, "duration": 2.0},
            {"type": "action", "target": "townsfolk", "action": "stare", "on_word": "stops"},
            {"type": "action", "target": "neighbor", "action": "stare", "on_word": "stops"}],
   sfx=[{"name": "tick", "on_word": "exactly"}, {"name": "record_scratch", "on_word": "stops", "volume": 0.6}], music="build")
sc("glasses", "People pull out special glasses.", "main_street",
   [{"id": "neighbor", "action": "glasses_on", "facing": "camera"}, {"id": "townsfolk", "action": "glasses_on", "count": 10, "facing": "camera"}],
   [{"camera": "close_up", "focus": "neighbor"}],
   effects=[{"type": "comic_text", "text": "BLINK-PROOF", "screen": [0, 0.55], "on_word": "glasses", "color": "#4cc9f0", "size": 6, "duration": 1.2}],
   sfx=[{"name": "bling", "on_word": "glasses"}])
sc("teacher", "Teachers lock their classrooms.", "classroom",
   [{"id": "teacher", "action": "point", "facing": "camera"}],
   [{"camera": "medium", "focus": "teacher"}],
   effects=[{"type": "comic_text", "text": "LOCKED!", "screen": [0, 0.5], "on_word": "lock", "star": True, "color": "#ff3b3b", "size": 7, "duration": 1.2}],
   sfx=[{"name": "lock", "on_word": "lock"}], tod="day")
sc("cats", "Even the cats refuse to blink.", "main_street",
   [], [{"camera": "path", "from": [8, 3.2, 14], "to": [8, 2.9, 11], "look": [8, 2.2, 2], "fov": 50}],
   props=[{"type": "cat", "position": "sidewalk_right", "offset": [-2.2, 0, 0], "rotation": 12},
          {"type": "cat", "position": "sidewalk_right", "offset": [0, 0, -0.4], "color": "#555555", "stripes": "#333333"},
          {"type": "cat", "position": "sidewalk_right", "offset": [2.2, 0, 0], "rotation": -12, "color": "#f1f1f1", "stripes": "#d9d9d9"}],
   effects=[{"type": "comic_text", "text": "0 BLINKS", "screen": [0, 0.55], "on_word": "refuse", "color": "#ffd60a", "size": 5, "duration": 1.2}],
   sfx=[{"name": "boing", "on_word": "cats", "volume": 0.6}])
# 3 LEO
sc("onekid", "But there was one kid who didn't know the rules.", "main_street",
   [{"id": "leo", "action": "walk", "position": "center"}, CROWD_STARE],
   [{"camera": "tracking", "focus": "leo"}],
   effects=[{"type": "comic_text", "text": "???", "target": "leo", "on_word": "rules", "color": "#ffd60a", "size": 3.5, "duration": 1.2}],
   sfx=[{"name": "blip", "on_word": "kid"}])
sc("name", "His name was Leo.", "main_street",
   [{"id": "leo", "action": "wave", "facing": "camera"}],
   [{"camera": "close_up", "focus": "leo"}],
   effects=[{"type": "comic_text", "text": "LEO", "screen": [0, 0.58], "on_word": "leo", "color": "#ffc300", "size": 5, "duration": 1.2}],
   sfx=[{"name": "pop", "on_word": "leo"}])
sc("moved", "And he had just moved into town.", "main_street",
   [{"id": "leo", "action": "cheer", "position": "left", "facing": "camera"}],
   [{"camera": "wide"}],
   props=[{"type": "moving_truck", "position": "back", "offset": [2, 0, 2]}, {"type": "boxes", "position": "near_right"}],
   effects=[{"type": "comic_text", "text": "NEW KID", "target": "leo", "on_word": "moved", "star": True, "color": "#ffd60a", "size": 4, "duration": 1.3}],
   sfx=[{"name": "car_horn", "at": 0.1, "volume": 0.5}, {"name": "pop", "on_word": "moved"}])
# 4 6 PM
sc("six", "At exactly 6 PM, everything went silent.", "main_street",
   [{"id": "leo", "action": "idle", "position": "front", "facing": "camera"}, CROWD_STARE],
   [{"camera": "dolly_in", "focus": "leo"}],
   effects=[{"type": "comic_text", "text": "6:00 PM", "screen": [0, 0.6], "on_word": "6", "color": "#ff3b3b", "size": 6, "tilt": 0, "duration": 1.8},
            {"type": "action", "target": "leo", "action": "shocked", "on_word": "silent"}],
   sfx=[{"name": "tick", "on_word": "6"}], music="silence", grade="cool")
sc("stared", "Everyone stared straight ahead.", "main_street",
   [{"id": "townsfolk", "action": "stare", "count": 18, "facing": "camera"}, {"id": "grandpa", "action": "stare", "position": "front_right", "facing": "camera"}],
   [{"camera": "path", "from": [-6, 4.5, 8], "to": [5, 4.5, 6], "look": [2, 4, -6], "fov": 48, "ease": "inout"}],
   sfx=[{"name": "heartbeat", "at": 0.2, "volume": 0.6}], grade="cool")
sc("fly", "Until a tiny fly landed on Leo's nose.", "main_street",
   [{"id": "leo", "action": "stare", "facing": "camera"}],
   [{"camera": "close_up", "focus": "leo"}],
   effects=[{"type": "fly", "target": "leo", "at": 0, "duration": 1.9},
            {"type": "comic_text", "text": "BZZZ", "screen": [0.45, 0.55], "on_word": "tiny", "color": "#ffffff", "size": 3, "duration": 1.0}],
   sfx=[{"name": "buzz", "at": 0}], music="tension")
sc("resist", "He tried to resist.", "main_street",
   [{"id": "leo", "action": "resist", "facing": "camera"}],
   [{"camera": "punch_in", "focus": "leo"}],
   effects=[{"type": "fly", "target": "leo", "at": 0, "duration": 0.1}],
   sfx=[{"name": "buzz", "at": 0.1, "volume": 0.5}])
for n, w, cam in (("three", "Three...", "close_up"), ("two", "Two...", "punch_in"), ("one", "One...", "close_up")):
    sc(n, w, "main_street", [{"id": "leo", "action": "resist", "facing": "camera"}], [{"camera": cam, "focus": "leo"}],
       effects=[{"type": "fly", "target": "leo", "at": 0, "duration": 0.1},
                {"type": "comic_text", "text": {"three": "3", "two": "2", "one": "1"}[n], "screen": [0, 0.76], "at": 0, "color": "#ff3b3b", "size": 9, "tilt": 0, "duration": 1.0}],
       sfx=[{"name": "heartbeat", "at": 0, "volume": 0.8}])
sc("blinked", "He blinked.", "main_street",
   [{"id": "leo", "action": "resist", "facing": "camera"}],
   [{"camera": "close_up", "focus": "leo"}],
   effects=[{"type": "fly", "target": "leo", "at": 0, "duration": 0.1},
            {"type": "action", "target": "leo", "action": "blink", "on_word": "blinked"},
            {"type": "comic_text", "text": "*BLINK*", "screen": [0, 0.8], "on_word": "blinked", "star": True, "color": "#ffd60a", "size": 6, "duration": 1.0}],
   sfx=[{"name": "bloop", "on_word": "blinked"}, {"name": "bass_drop", "on_word": "blinked", "offset_s": 0.2}], music="silence")
# 5 CHAOS
sc("gravity", "Suddenly, gravity reversed.", "main_street",
   [{"id": "leo", "action": "float", "position": "front", "facing": "camera"}, {"id": "townsfolk", "action": "float", "count": 12}],
   [{"camera": "low_angle", "focus": "leo"}],
   effects=[{"type": "antigravity", "at": 0, "cars": 4}],
   sfx=[{"name": "slide_up", "on_word": "gravity"}, {"name": "whoosh", "on_word": "reversed"}], music="drop")
sc("cars", "Cars flew into the sky.", "main_street",
   [], [{"camera": "path", "from": [0, 2.5, 16], "to": [0, 3, 12], "look": [0, 9, -14], "look_to": [0, 16, -14], "fov": 58}],
   effects=[{"type": "antigravity", "at": 0, "cars": 9, "people": False}],
   sfx=[{"name": "car_horn", "at": 0.2}, {"name": "whoosh", "on_word": "sky"}])
sc("houses", "Houses flipped upside down.", "main_street",
   [], [{"camera": "path", "from": [0, 12, 40], "to": [0, 10, 34], "look": [0, 8, -12], "fov": 55}],
   effects=[{"type": "world_flip", "at": 0.1, "from_deg": 0, "to_deg": 180, "duration": 1.5, "pivot": PIV}],
   sfx=[{"name": "rumble", "at": 0}, {"name": "whoosh", "on_word": "flipped"}])
sc("pizza", "And Leo somehow landed on a giant floating pizza.", "under_town",
   [{"id": "leo", "action": "shocked", "position": "pizza", "offset": [0, 0.9, 0], "facing": "camera"}],
   [{"camera": "path", "from": [-14, -36, 132], "to": [-16, -38, 128], "look": [-22, -43, 110], "fov": 50}],
   props=[{"type": "pizza", "position": "pizza"}],
   effects=[{"type": "fall_in", "target": "leo", "on_word": "landed", "offset_s": -0.6, "duration": 0.6, "height": 16},
            {"type": "monster", "at": 0, "eye": [0, 0]},
            {"type": "comic_text", "text": "PIZZA?!", "screen": [0, 0.55], "on_word": "pizza", "star": True, "color": "#ffd60a", "size": 6, "duration": 1.2}],
   sfx=[{"name": "slide_down", "at": 0.2}, {"name": "boing", "on_word": "landed"}], music="build")
# 6 DAS GEHEIMNIS
sc("underneath", "But then he saw something underneath the town.", "under_town",
   [{"id": "leo", "action": "shocked", "position": "pizza", "offset": [0, 0.9, 0], "facing": 180}],
   [{"camera": "path", "from": [-12, -38, 185], "to": [-14, -40, 170], "look": [-26, -56, 40], "fov": 52}],
   props=[{"type": "pizza", "position": "pizza"}],
   effects=[{"type": "monster", "at": 0, "eye": [0, 0]}],
   sfx=[{"name": "riser", "on_word": "underneath"}], music="silence", grade="drama")
sc("eye", "A massive eye.", "under_town",
   [], [eye_cam((-34, -50, 115), (-34, -51, 100), fov=44)],
   effects=[{"type": "monster", "on_word": "massive", "eye": [0, 0], "eye_to": [1, 0], "duration": 0.7, "look": "camera"},
            {"type": "shake", "on_word": "eye"}],
   sfx=[{"name": "vine_boom", "on_word": "eye"}], music="reveal", grade="drama")
sc("staring", "And it was staring directly at him.", "under_town",
   [{"id": "leo", "action": "shocked", "position": "pizza", "offset": [0, 0.9, 0], "facing": "camera"}],
   [{"camera": "close_up", "focus": "leo"}],
   props=[{"type": "pizza", "position": "pizza"}],
   effects=[{"type": "monster", "at": 0, "eye": [1, 0], "look": "leo"}],
   sfx=[{"name": "heartbeat", "at": 0.1}], grade="drama")
sc("realized", "That's when Leo realized...", "under_town",
   [{"id": "leo", "action": "sad", "position": "pizza", "offset": [0, 0.9, 0], "facing": "camera"}],
   [{"camera": "punch_in", "focus": "leo"}],
   props=[{"type": "pizza", "position": "pizza"}],
   effects=[{"type": "monster", "at": 0, "eye": [1, 0], "eye_to": [0, 0], "duration": 1.2, "look": "leo"}],
   music="silence", grade="drama")
sc("reveal", "The entire town was built on the head of a gigantic sleeping monster.", "under_town",
   [], [{"camera": "path", "from": [60, -30, 260], "to": [200, 30, 420], "look": [0, -50, -40], "look_to": [0, -55, -50], "fov": 50, "ease": "inout"}],
   props=[{"type": "pizza", "position": "pizza"}],
   effects=[{"type": "monster", "at": 0, "eye": [0, 0]},
            {"type": "comic_text", "text": "ZZZ", "pos": [40, 20, 40], "on_word": "sleeping", "color": "#ffffff", "size": 40, "duration": 2.0}],
   sfx=[{"name": "riser", "at": 0, "volume": 0.6}, {"name": "vine_boom", "on_word": "monster"}], music="drop")
sc("everytime", "And every time someone blinked...", "main_street",
   [{"id": "grandpa", "action": "stare", "facing": "camera"}],
   [{"camera": "close_up", "focus": "grandpa"}],
   effects=[{"type": "action", "target": "grandpa", "action": "blink", "on_word": "blinked"}],
   sfx=[{"name": "bloop", "on_word": "blinked"}], music="tension")
sc("wokeup", "IT WOKE UP.", "under_town",
   [], [{"camera": "path", "from": [0, -50, 235], "to": [0, -52, 205], "look": [0, -62, 40], "fov": 46}],
   voice={"phonemes": "ˈɪt wˈoʊk ˈʌp!", "speed_factor": 0.9},
   effects=[{"type": "monster", "at": 0, "eye": [0, 0], "eye_to": [1, 1], "duration": 0.35, "look": "camera"},
            {"type": "shake", "at": 0.05}],
   sfx=[{"name": "bass_drop", "at": 0}, {"name": "rumble", "at": 0}], music="reveal", grade="drama")
# 7 NIESEN
sc("worse", "But there was something even worse.", "under_town",
   [{"id": "leo", "action": "shocked", "position": "pizza", "offset": [0, 0.9, 0], "facing": "camera"}],
   [{"camera": "close_up", "focus": "leo"}],
   props=[{"type": "pizza", "position": "pizza"}],
   effects=[{"type": "monster", "at": 0, "eye": [1, 1], "look": "leo"}],
   music="silence", grade="drama")
sc("breath", "The monster took a deep breath.", "under_town",
   [{"id": "leo", "action": "float", "position": "pizza", "offset": [0, 0.9, 0], "facing": 180}],
   [{"camera": "path", "from": [10, -50, 170], "to": [6, -54, 158], "look": [-14, -62, 40], "fov": 52}],
   props=[{"type": "pizza", "position": "pizza"}],
   effects=[{"type": "monster", "at": 0, "eye": [1, 1], "look": "leo", "inhale": True, "inhale_dur": 2.0}],
   sfx=[{"name": "inhale", "at": 0.1}], music="tension", grade="drama")
sc("nose", "Its nose started shaking.", "under_town",
   [], [{"camera": "path", "from": [0, -82, 112], "to": [0, -84, 96], "look": [0, -88, 44], "fov": 46}],
   effects=[{"type": "monster", "at": 0, "eye": [1, 1], "look": "camera", "inhale": True, "inhale_dur": 0.01, "shake": 1}],
   sfx=[{"name": "rumble", "at": 0}], grade="drama")
sc("whispered", "And Leo whispered...", "under_town",
   [{"id": "leo", "action": "whisper", "position": "pizza", "offset": [0, 0.9, 0], "facing": "camera"}],
   [{"camera": "close_up", "focus": "leo"}],
   props=[{"type": "pizza", "position": "pizza"}],
   effects=[{"type": "monster", "at": 0, "eye": [1, 1], "look": "leo", "inhale": True, "inhale_dur": 0.01, "shake": 0.6}],
   music="silence", grade="drama")
sc("please", "\"Please don't sneeze.\"", "under_town",
   [{"id": "leo", "action": "whisper", "position": "pizza", "offset": [0, 0.9, 0], "facing": "camera"}],
   [{"camera": "punch_in", "focus": "leo"}],
   props=[{"type": "pizza", "position": "pizza"}],
   voice={"speed_factor": 0.85},
   effects=[{"type": "monster", "at": 0, "eye": [1, 1], "look": "leo", "inhale": True, "inhale_dur": 0.01, "shake": 1}],
   grade="drama")
sc("achoo", "ACHOOOO!", "under_town",
   [{"id": "leo", "action": "float", "position": "pizza", "offset": [0, 0.9, 0], "facing": "camera"}],
   [{"camera": "path", "from": [-4, -55, 230], "to": [-4, -55, 240], "look": [-8, -65, 60], "fov": 58}],
   props=[{"type": "pizza", "id": "pz", "position": "pizza"}],
   voice={"speed_factor": 0.9},
   effects=[{"type": "monster", "at": 0, "eye": [1, 1], "eye_to": [0, 0], "duration": 0.25, "look": "leo", "inhale": True, "inhale_dur": 0.01, "shake": 1, "sneeze_at": 0.25},
            {"type": "blow_away", "target": "leo", "prop": "pz", "at": 0.35, "dir": [0, 10, 45], "spin": 5},
            {"type": "shake", "at": 0.3}],
   sfx=[{"name": "sneeze_blast", "at": 0.25}], music="drop", grade="drama")
sc("why", "And that's exactly why...", "main_street",
   [CROWD_STARE, {"id": "leo", "action": "float", "position": "front", "look": {}}],
   [{"camera": "path", "from": [0, 12, 40], "to": [0, 10, 30], "look": [0, 7, -12], "fov": 55, "ease": "linear"}],
   effects=[{"type": "world_flip", "at": 0, "from_deg": 0, "to_deg": 60, "duration": 1.6, "pivot": PIV, "ease": "linear"}],
   sfx=[{"name": "whoosh", "at": 0.1}, {"name": "riser", "at": 0, "volume": 0.6}])

LONG = {"terror": 0.3, "underneath": 0.45, "realized": 0.35, "everytime": 0.35, "please": 0.45, "one": 0.2, "blinked": 0.3}
for d in S:
    d["pause_after"] = LONG.get(d["id"], 0.06)
try:  # Loop-Naht: Drehung der letzten Szene genau bis zum Videoende
    T = json.load(open(f"{EP}/build/timings.json"))
    last = T["scenes"][-1]
    dur = T["duration"] - last["start"] + 0.04
    S[-1]["effects"][0]["duration"] = round(dur, 3)
    S[-1]["shots"][0]["ease"] = "linear"
    print("why-Dauer", dur)
except FileNotFoundError:
    pass
json.dump(ep, open(f"{EP}/episode.json", "w"), indent=2, ensure_ascii=False)
print(len(S), sum(len(s["narration"].split()) for s in S))
