"""Erzeugt episodes/the-hidden-treasure/episode.json (eigenständige Abenteuer-Geschichte für Jung und Alt).

Idee: In dieser Stadt ist seit 100 Jahren ein Schatz versteckt. Max findet auf Opas Dachboden die Karte,
folgt den Hinweisen (Uhrturm → Statue im Park), wird von einem Fremden mit Kapuze verfolgt, findet die Truhe –
und der Fremde war Opa, der testen wollte, ob Max mutig genug ist.
"""
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from pipeline.voice_presets import H_EPISODE_VOICE, H_NARRATOR, H_MAX, H_MANAGER, KOKORO_ONLY

QUICK = os.environ.get("QUICK") == "1"
V = KOKORO_ONLY if QUICK else (lambda p: p)
EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "the-hidden-treasure")
os.makedirs(EP, exist_ok=True)

MAXL = {"skin": "#eac086", "hair": "#4a2c17", "hair_style": "messy", "shirt": "#ff7b00", "jacket": "#2b2d42", "pants": "#3d405b",
        "shoes": "#ffffff", "sole": "#4cc9f0", "accessory": "none", "face": "neutral", "backpack": "#e63946"}
GRANDPA = {"skin": "#f1c27d", "hair": "#e8e8e8", "hair_style": "short", "beard": "#e8e8e8", "shirt": "#f1faee", "jacket": "#8d6e63",
           "pants": "#5c4d3c", "shoes": "#4a3426", "accessory": "glasses", "face": "happy"}
COAT = {**GRANDPA, "jacket": "#1f1f24", "shirt": "#2e2e35", "pants": "#1f1f24", "shoes": "#111111"}
STRANGER = {**COAT, "accessory": "hood", "hood_color": "#141418", "beard": None, "face": "grumpy"}
STRANGER = {k: v for k, v in STRANGER.items() if v is not None}

NARR, MAXV, GPV, EPV = V(H_NARRATOR), V(H_MAX), V(H_MANAGER), V(H_EPISODE_VOICE)
STRV = {**GPV, "fx": "deep"}

EMO = {"hook": "mysterious", "attic": "suspense", "mapq": "surprised", "grandpa": "warm", "clue1": "mysterious", "idea": "excited",
       "key": "excited", "watch": "suspense", "run": "scared", "clue2": "suspense", "keyhole": "suspense", "rise": "surprised",
       "stop": "frustrated", "who": "scared", "hood": "suspense", "reveal": "surprised", "brave": "warm", "open": "suspense",
       "gold": "excited", "note": "warm", "final": "funny"}

ep = {
  "id": "the-hidden-treasure",
  "title": "In This Town, A Treasure Has Been Hidden For 100 Years",
  "premise": "Standalone adventure for all ages: Max finds his grandpa's old treasure map, follows the clues through town, is chased by a hooded stranger, finds the chest - and the stranger was Grandpa, testing if he was brave enough.",
  "duration": {"min": 65, "max": 82},
  "voice": EPV,
  "captions": {"max_words": 2},
  "music": {"track": "synth:fun", "volume": 0.38},
  "caption_keywords": ["treasure", "map", "grandpa", "clock", "tower", "golden", "key", "statue", "chest", "gold", "brave", "adventure", "hundred"],
  "caption_keywords_red": ["nobody", "watching", "shadows", "stop", "mine", "hood", "ran"],
  "cast": [
    {"id": "max", "name": "Max", "role": "hero", "look": MAXL},
    {"id": "grandpa", "name": "Grandpa", "role": "grandpa", "look": GRANDPA},
    {"id": "stranger", "name": "Stranger", "role": "mystery", "look": STRANGER},
    {"id": "townsfolk", "role": "crowd", "look": {}},
  ],
  "scenes": [],
}
S = ep["scenes"]


def sc(id, narration, setting, chars, shots, effects=None, sfx=None, voice=None, music=None, props=None, grade="pop",
       tod="day", hud=None, pause=None):
    d = {"id": id, "narration": narration, "setting": setting, "time_of_day": tod, "characters": chars, "shots": shots}
    eff = list(effects or [])
    if hud is not None:
        eff.insert(0, {"type": "hud", "at": 0, "money": hud, "only": "money"})
    for k, v in (("voice", voice), ("effects", eff), ("sfx", sfx), ("music", music), ("props", props), ("grade", grade)):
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


def cam(kind, focus=None, at=None, **kw):
    d = {"camera": kind, **kw}
    if focus: d["focus"] = focus
    if at is not None: d["at"] = at
    return d


def A(id, action="idle", position=None, offset=None, facing=None, **kw):
    d = {"id": id, "action": action}
    if position: d["position"] = position
    if offset: d["offset"] = offset
    if facing is not None: d["facing"] = facing
    d.update(kw)
    return d


def fx(type, word=None, at=None, offset=0, **kw):
    e = {"type": type, **kw}
    if word: e["on_word"] = word
    else: e["at"] = at or 0
    if offset: e["offset_s"] = offset
    return e


def ct(text, word=None, at=None, y=0.0, color="#ffd60a", size=6, star=False, dur=1.2, offset=0, **kw):
    e = {"type": "comic_text", "text": text, "screen": [kw.pop("x", 0), y], "color": color, "size": size, "duration": dur, **kw}
    if star: e["star"] = True
    if word: e["on_word"] = word
    else: e["at"] = at or 0
    if offset: e["offset_s"] = offset
    return e


def snd(name, word=None, at=None, volume=None, offset=None):
    d = {"name": name}
    if word: d["on_word"] = word
    else: d["at"] = at or 0
    if volume is not None: d["volume"] = volume
    if offset: d["offset_s"] = offset
    return d


def money_to(n, word=None, at=None, dur=0.9, offset=0):
    return fx("hud", word, at, offset, money_to=n, duration=dur, only="money")



ACT = lambda t, a, word=None, at=None, offset=0: ({"type": "action", "target": t, "action": a, "on_word": word, **({"offset_s": offset} if offset else {})}
                                                    if word else {"type": "action", "target": t, "action": a, "at": at or 0})
MAP = {"type": "treasure_map", "id": "map", "position": "center", "offset": [1.3, 0, 2.0], "rotation": 20, "scale": 1.5}
KEY = {"type": "golden_key", "id": "key", "position": "center", "offset": [1.5, 1.6, 1.4]}
STATUE = {"type": "statue", "id": "statue", "position": "center", "offset": [0, 0, -4.5]}
CHEST = {"type": "chest", "id": "chest", "position": "center", "offset": [0, 0, -1.2]}

# ======================= 1: DIE LEGENDE =======================
sc("hook", "In this town, a treasure has been hidden for one hundred years... and nobody has ever found it.", "town_hall_plaza",
   [A("max", "idle", "center", facing=180), A("townsfolk", "walk", count=6)],
   [path([0, 3, 16], [0, 9, 9], [0, 6, -10], look_to=[0, 22, -32], fov=55, ease="inout")],
   effects=[ct("100 YEARS", word="hundred", color="#ffd60a", size=6, star=True, y=0.38)],
   sfx=[snd("rumble", at=0.2, volume=0.4), snd("vine_boom", word="nobody", volume=0.5)], voice=NARR, music="intro", tod="day")
sc("attic", "One rainy day, in his grandpa's dusty attic, Max found an old map.", "house_interior",
   [A("max", "kneel", "center", facing=30)],
   [path([6.5, 8.5, 12.5], [5.6, 7.6, 11], [0.8, 1.2, 1.2], fov=50), cam("medium", "max", at=2.6)],
   props=[MAP],
   effects=[fx("sparkle", "map.", prop="map", duration=2.5, radius=1.3, height=0.4)],
   sfx=[snd("rumble", at=0.1, volume=0.6), snd("bling", word="map.", volume=0.5)], music="tension")
sc("mapq", "Grandpa... is this a real treasure map?!", "house_interior",
   [A("max", "shocked", "center", facing="camera")],
   [cam("close_up", "max")],
   props=[MAP],
   effects=[fx("map_card", "treasure", offset=-0.3, duration=2.6, **{"from": 0.0, "to": 1.0})],
   sfx=[snd("whoosh", word="treasure", offset=-0.3, volume=0.5), snd("ding", word="map?!", volume=0.5)], voice=MAXV, tod="night")
sc("grandpa", "It is. I searched for it my whole life. Now, it's your turn.", "house_interior",
   [A("grandpa", "talk", "center", offset=[-1.2, 0, 0.4], facing=35), A("max", "idle", "center", offset=[1.6, 0, 0.8], facing=-45)],
   [path([1.2, 5.4, 6.5], [0.6, 5.2, 5.6], [-1.2, 4.6, 0.4], fov=46), cam("close_up", "grandpa", at=2.6)],
   props=[MAP], voice=GPV, tod="night")
sc("clue1", "The first clue said: look where time stands still.", "house_interior",
   [A("max", "idle", "center", facing="camera")],
   [cam("medium", "max")],
   effects=[ct("WHERE TIME STANDS STILL", word="time", color="#ffd60a", size=5, y=0.4, dur=2.0)],
   sfx=[snd("blip", word="time", volume=0.5)], tod="night")
sc("idea", "The old clock tower! Let's go!", "house_interior",
   [A("max", "jump", "center", facing="camera")],
   [cam("low_angle", "max")],
   sfx=[snd("ding", word="clock", volume=0.6)], voice=MAXV, tod="night", music="build")

# ======================= 2: UHRTURM & VERFOLGER =======================
sc("key", "Behind a loose stone at the bottom of the tower, he found a golden key!", "town_hall_plaza",
   [A("max", "kneel", "center", facing=40)],
   [path([5, 4.5, 10], [4.2, 4, 8.6], [1.2, 2, 1.2], fov=50)],
   props=[KEY],
   effects=[fx("sparkle", "golden", prop="key", duration=3, radius=1.0, height=0.5)],
   sfx=[snd("bling", word="golden"), snd("level_up", word="key!", volume=0.5)], tod="day")
sc("watch", "But someone was watching him from the shadows...", "town_hall_plaza",
   [A("stranger", "stare", "center", offset=[-7, 0, -6], facing=40), A("max", "kneel", "center", offset=[3, 0, 2], facing=40)],
   [path([-2, 5.2, 4], [-3.2, 5.2, 1], [-7, 4.6, -6], fov=40)],
   sfx=[snd("vine_boom", word="watching", volume=0.6)], tod="day", music="tension")
sc("run", "Max grabbed the key and ran as fast as he could!", "main_street",
   [{"id": "max", "action": "run", "position": "center", "move": [[0, -10], [0, 6]], "look": {"face": "shocked"}},
    {"id": "stranger", "action": "run", "position": "center", "move": [[1.5, -20], [1.5, -4]]}],
   [path([0, 4.5, 16], [0, 4.2, 13], [0, 3.2, -2], fov=50)],
   sfx=[snd("whoosh", word="ran", volume=0.6)], music="drop")

# ======================= 3: DIE STATUE =======================
sc("clue2", "The map led him to the old statue in the park.", "park",
   [{"id": "max", "action": "walk", "position": "center", "move": [[3, 4], [1.6, 0]], "facing": 200}],
   [path([6, 6, 12], [5, 5.5, 10], [0, 4, -3], fov=52)],
   props=[STATUE],
   effects=[fx("map_card", "led", offset=-0.2, duration=2.2, **{"from": 0.55, "to": 1.0})])
sc("keyhole", "He put the key into a tiny keyhole, and the ground began to shake!", "park",
   [A("max", "touch", "center", offset=[0, 0, -2.4], facing=180)],
   [path([9, 5.5, 6], [8, 5, 5], [0, 3.2, -3.2], fov=48)],
   props=[STATUE],
   effects=[{"type": "shake", "on_word": "shake!"}, {"type": "shake", "on_word": "ground"}, fx("sparkle", "keyhole", prop="statue", duration=1.6, radius=1.2, height=2.5)],
   sfx=[snd("pop", word="keyhole", volume=0.7), snd("rumble", word="ground", volume=0.9)], music="tension")
sc("rise", "Out of the earth rose an ancient treasure chest!", "park",
   [A("max", "shocked", "center", offset=[2.6, 0, 1.4], facing=-120)],
   [path([-1, 4, 9], [-0.6, 3.6, 7.5], [0, 1.6, -1.2], fov=50)],
   props=[STATUE, CHEST],
   effects=[fx("prop_rise", at=0.1, prop="chest", duration=1.8, depth=2.8), {"type": "shake", "at": 0.1}, fx("sparkle", "chest!", prop="chest", duration=2, radius=1.8, height=1.2)],
   sfx=[snd("rumble", at=0.1, volume=0.8), snd("bling", word="chest!")])

# ======================= 4: DER FREMDE =======================
sc("stop", "Stop right there, kid! That treasure is mine!", "park",
   [A("stranger", "point", "center", offset=[-3, 0, 1.6], facing=60), A("max", "scared", "center", offset=[2.4, 0, 1.4], facing=-100)],
   [cam("low_angle", "stranger")],
   props=[STATUE, CHEST],
   sfx=[snd("vine_boom", word="Stop", volume=0.7)], voice=STRV, music="tension")
sc("who", "No way! Who are you, and what do you want?!", "park",
   [A("max", "angry", "center", offset=[2.4, 0, 1.4], facing="camera")],
   [cam("medium", "max")],
   props=[STATUE, CHEST], voice=MAXV)
sc("hood", "The stranger slowly reached for his hood... and pulled it down.", "park",
   [A("stranger", "idle", "center", offset=[-3, 0, 1.6], facing=60)],
   [path([-1.2, 5.2, 7], [-1.8, 5.1, 5.6], [-3, 4.9, 1.6], fov=42), {"camera": "path", "from": [3.5, 5.2, 9.5], "to": [3.2, 5.0, 8.6], "look": [-3, 4.2, 1.6], "fov": 44, "ease": "inout"}],
   props=[STATUE, CHEST],
   effects=[{"type": "swap", "on_word": "and", "offset_s": -0.12, "from": "stranger", "to": "grandpa", "quiet": True}],
   sfx=[snd("whoosh", word="and", offset=-0.1, volume=0.5), snd("record_scratch", word="down.", volume=0.5)])
# Opa trägt nach der Enthüllung den dunklen Mantel des Fremden
for d in S[-1:]:
    d["characters"].append({"id": "grandpa", "action": "laugh", "position": "center", "offset": [-3, 0, 1.6], "facing": 60, "look": COAT})
sc("reveal", "Wait... GRANDPA?! It was you the whole time?!", "park",
   [A("max", "shocked", "center", facing="camera")],
   [cam("close_up", "max")],
   props=[STATUE, CHEST],
   sfx=[snd("vine_boom", word="GRANDPA?!", volume=0.6)], voice=MAXV, music="break")
sc("brave", "Ha ha! I just had to see if you were brave enough. And you are!", "park",
   [A("grandpa", "laugh", "center", facing="camera", look=COAT)],
   [path([0.4, 5.0, 7.2], [0.2, 4.9, 6.4], [0, 4.4, 0], fov=46)],
   props=[STATUE, CHEST], voice={**GPV, "tag": "[laugh]"})

# ======================= 5: DIE TRUHE =======================
sc("open", "Together, they opened the chest...", "park",
   [A("max", "kneel", "center", offset=[2.5, 0, -0.4], facing=-115), A("grandpa", "kneel", "center", offset=[-2.5, 0, -0.4], facing=115, look=COAT)],
   [path([0, 7.5, 13.5], [0, 6.6, 11.8], [0, 1.8, -1.2], fov=48)],
   props=[STATUE, CHEST],
   effects=[fx("chest_open", "chest...", prop="chest", duration=1.0, gold=True)],
   sfx=[snd("slide_up", word="opened", volume=0.5), snd("bling", word="chest...", volume=0.7)], music="build")
sc("gold", "And it was full of gold! But on top, there was a little note.", "park",
   [A("max", "cheer", "center", offset=[1.6, 0, 0.8], facing="camera"), A("grandpa", "cheer", "center", offset=[-1.6, 0, 0.8], facing="camera", look=COAT)],
   [path([0, 3.4, 9], [0, 3.2, 7.8], [0, 2.4, -1], fov=52)],
   props=[STATUE, {**CHEST, "id": "chest2"}],
   effects=[fx("chest_open", at=0, prop="chest2", duration=0.1, gold=True), ct("JACKPOT!", word="gold!", color="#ffd60a", size=7, star=True, y=0.4)],
   sfx=[snd("coin_pile", word="gold!", volume=0.7), snd("crowd_cheer", word="gold!", volume=0.4)])
sc("note", "It says... the real treasure is the adventure we share.", "park",
   [A("max", "idle", "center", offset=[0.9, 0, 1], facing=-30), A("grandpa", "idle", "center", offset=[-1.4, 0, 0.6], facing=40, look=COAT)],
   [cam("medium", "max")],
   props=[STATUE, {**CHEST, "id": "chest3"}],
   effects=[fx("chest_open", at=0, prop="chest3", duration=0.1, gold=True)],
   voice=MAXV, music="break")
sc("final", "Ha ha! But the gold is pretty nice too!", "park",
   [A("grandpa", "laugh", "center", facing="camera", look=COAT), A("max", "cheer", "center", offset=[2.4, 0, -0.8], facing=-20)],
   [cam("medium", "grandpa")],
   props=[STATUE, {**CHEST, "id": "chest4", "offset": [3.2, 0, -2.5]}],
   effects=[fx("chest_open", at=0, prop="chest4", duration=0.1, gold=True), fx("money_rain", "gold", duration=2.5, count=60)],
   sfx=[snd("cha_ching", word="gold", volume=0.6), snd("final_hit", word="too!", offset=0.6, volume=0.8)],
   voice={**GPV, "tag": "[laugh]"}, music="silence", pause=1.2)

LONG = {"hook": 0.4, "attic": 0.2, "grandpa": 0.2, "clue1": 0.2, "key": 0.3, "watch": 0.4, "run": 0.2, "keyhole": 0.3, "rise": 0.4, "hood": 0.5, "open": 0.5, "gold": 0.15}
for d in S:
    d.setdefault("pause_after", LONG.get(d["id"], 0.05))
json.dump(ep, open(os.path.join(EP, "episode.json"), "w"), indent=1, ensure_ascii=False)
print("ok", len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter", "(QUICK)" if QUICK else "")
