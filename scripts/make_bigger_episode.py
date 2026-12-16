"""Erzeugt episodes/the-richer-you-are-the-bigger-you-get/episode.json (eigenständige Comedy-Geschichte).

Idee: In dieser Stadt bestimmt der Kontostand die Körpergröße. Max ist arm und winzig wie eine Katze,
wird durch Glück zum Millionär und Riesen, merkt, dass Riesesein nervt, verschenkt alles, schrumpft
zurück und wird gefeiert – dann geht seine gute Tat viral und er wächst über die Wolken.
"""
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from pipeline.voice_presets import (H_EPISODE_VOICE, H_NARRATOR, H_MAX, H_GIRL, H_MANAGER, KOKORO_ONLY)

QUICK = os.environ.get("QUICK") == "1"
V = KOKORO_ONLY if QUICK else (lambda p: p)
EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "the-richer-you-are-the-bigger-you-get")
os.makedirs(EP, exist_ok=True)

MAXL = {"skin": "#eac086", "hair": "#2b1b10", "hair_style": "spiky", "shirt": "#4cc9f0", "jacket": "#3a3f58", "pants": "#2b2d42",
        "shoes": "#f1f1f1", "sole": "#ff006e", "accessory": "none", "face": "neutral"}
TINY = {**MAXL, "size": 0.45}
RICHL = {**MAXL, "jacket": "#ffcc33", "shirt": "#ffffff", "chain": "gold", "watch": "gold", "accessory": "sunglasses"}
GIANT = {**RICHL, "size": 3.0}
RICHMAN = {"skin": "#f1c27d", "hair": "#d9d9d9", "hair_style": "short", "shirt": "#ffffff", "jacket": "#1c1c1f", "tie": "#c9971a",
           "pants": "#1c1c1f", "shoes": "#111111", "chain": "gold", "accessory": "sunglasses", "size": 2.3, "face": "smug"}
GIRL = {"skin": "#c68642", "hair": "#1a1a1a", "hair_style": "ponytail", "shirt": "#ff5d8f", "pants": "#5e548e", "shoes": "#ffffff",
        "accessory": "none", "face": "angry"}

NARR, MAXV, GIRLV, RICHV, EPV = V(H_NARRATOR), V(H_MAX), V(H_GIRL), V(H_MANAGER), V(H_EPISODE_VOICE)

EMO = {"hook": "excited", "tiny": "funny", "outway": "funny", "grandma": "excited", "growing": "surprised", "coin": "excited",
       "boom": "excited", "giant": "excited", "lookme": "excited", "noteasy": "funny", "door": "funny", "car": "funny",
       "stop": "frustrated", "normal": "frustrated", "plan": "warm", "three": "funny", "revenge": "funny", "free": "excited", "give": "excited", "shrink": "warm", "better": "warm",
       "buzz": "suspense", "viral": "surprised", "ohno": "scared", "final": "suspense"}

ep = {
  "id": "the-richer-you-are-the-bigger-you-get",
  "title": "In This Town, The Richer You Are, The Bigger You Get",
  "premise": "Standalone comedy: money decides your size. Broke Max is as small as a cat, becomes a rich giant, gives everything away to be normal again - and his good deed goes viral.",
  "duration": {"min": 64, "max": 75},
  "voice": EPV,
  "captions": {"max_words": 2},
  "music": {"track": "synth:fun", "volume": 0.4},
  "caption_keywords": ["richer", "bigger", "cat", "grandma", "thousand", "dollars", "growing", "coin", "percent", "millionaire",
                       "tall", "mansion", "lamborghini", "cars", "normal", "give", "toys", "park", "pizza", "everyone", "cheered",
                       "better", "viral", "growing", "huge"],
  "caption_keywords_red": ["tiny", "crushed", "stop", "no", "easy"],
  "cast": [
    {"id": "max", "name": "Max", "role": "hero", "look": TINY},
    {"id": "richman", "name": "Rich Guy", "role": "rich", "look": RICHMAN},
    {"id": "girl", "name": "Girl", "role": "kid", "look": GIRL},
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


def fx(type, word=None, at=None, **kw):
    e = {"type": type, **kw}
    if word: e["on_word"] = word
    else: e["at"] = at or 0
    return e


def ct(text, word=None, at=None, y=0.0, color="#ffd60a", size=6, star=False, dur=1.2, **kw):
    e = {"type": "comic_text", "text": text, "screen": [kw.pop("x", 0), y], "color": color, "size": size, "duration": dur, **kw}
    if star: e["star"] = True
    if word: e["on_word"] = word
    else: e["at"] = at or 0
    return e


def snd(name, word=None, at=None, volume=None, offset=None):
    d = {"name": name}
    if word: d["on_word"] = word
    else: d["at"] = at or 0
    if volume is not None: d["volume"] = volume
    if offset: d["offset_s"] = offset
    return d


def money_to(n, word=None, at=None, dur=0.9):
    return fx("hud", word, at, money_to=n, duration=dur, only="money")


def grow(to, word=None, at=None, dur=1.2):
    return fx("grow", word, at, target="max", to=to, duration=dur)


# ======================= 1: HOOK =======================
sc("hook", "In this town, the richer you are... the bigger you get!", "main_street",
   [A("max", "walk", "front", look=TINY, move=[[1.5, 6], [1.5, 2]]), A("richman", "walk", "center", move=[[-2, -14], [-2, 0]]),
    A("townsfolk", "walk", count=10)],
   [path([6, 2.2, 12], [5, 2.6, 9], [0, 4, -4], look_to=[-2, 9, -2], fov=60, fov_to=52),
    cam("low_angle", "richman", at=2.4)],
   effects=[ct("$3", word="richer", color="#ff3b3b", size=6, star=True, y=-0.2, x=0.2),
            ct("$50,000,000", word="bigger", color="#3dff7a", size=6, star=True, y=0.3, x=-0.1)],
   sfx=[snd("whoosh", at=0), snd("boing", word="bigger", volume=0.6)], voice=NARR, music="intro")
sc("outway", "Out of my way, tiny!", "main_street",
   [A("richman", "point", "center", facing="camera"), A("max", "scared", "front_right", look=TINY, facing=-150)],
   [cam("low_angle", "richman")],
   effects=[{"type": "shake", "at": 0.1}],
   sfx=[snd("vine_boom", at=0.1, volume=0.6)], voice=RICHV, hud=3)
sc("three", "And Max? He had exactly three dollars.", "main_street",
   [A("max", "sad", "front", look=TINY, facing="camera")],
   [path([0.4, 1.8, 8.5], [0.3, 1.7, 7.0], [0, 1.5, 3.5], fov=46)],
   effects=[ct("$3", word="three", color="#ff3b3b", size=8, star=True, y=0.25)],
   sfx=[snd("sad_trombone", word="dollars", volume=0.5)], hud=3)
sc("tiny", "Bro, I'm literally the size of a cat.", "main_street",
   [A("max", "talk", "front", look={**TINY, "face": "sad"}, facing="camera")],
   [path([0.2, 1.6, 7.5], [0.2, 1.5, 6.5], [0.6, 1.4, 3.5], fov=46)],
   props=[{"type": "cat", "id": "cat", "position": "front", "offset": [1.6, 0, 0.2], "rotation": -30}],
   effects=[ct("SAME SIZE", word="cat", color="#ffd60a", size=5, star=True, y=0.3)],
   sfx=[snd("record_scratch", word="cat", volume=0.4)], voice=MAXV, hud=3)

# ======================= 2: REICH WERDEN =======================
sc("grandma", "Then his phone buzzed. Grandma sent him a thousand dollars!", "main_street",
   [A("max", "phone", "front", look=TINY, facing="camera", holding="phone")],
   [path([0.8, 2.0, 8], [0.5, 1.9, 6.6], [0, 1.6, 3.5], fov=46), cam("medium", "max", at=2.2)],
   effects=[fx("notify", word="buzzed", title="Grandma sent you $1,000!", text="Buy yourself something nice, sweetie", icon="money", duration=3, y=0.3),
            money_to(1003, word="thousand", dur=0.8), grow(0.8, word="dollars", dur=1.0)],
   sfx=[snd("vibrate", word="buzzed", volume=0.7), snd("cha_ching", word="thousand"), snd("slide_up", word="dollars", volume=0.6)], hud=3)
sc("growing", "Wait, wait... I'm actually growing!", "main_street",
   [A("max", "jump", "front", look={**TINY, "size": 0.8}, facing="camera")],
   [cam("medium", "max")],
   effects=[ct("+1 FOOT", word="growing", color="#3dff7a", size=6, star=True, y=0.3)],
   sfx=[snd("boing", word="growing", volume=0.6)], voice=MAXV, hud=1003)
sc("coin", "So he put all of it into a weird little coin called Blockcoin.", "main_street",
   [A("max", "phone", "front", look={**MAXL, "size": 0.8}, facing="camera", holding="phone")],
   [cam("close_up", "max"), cam("dutch", "max", at=2.0)],
   effects=[fx("notify", word="blockcoin", title="BLOCKCOIN", text="You bought 1,000 coins", icon="fire", duration=2.2)],
   sfx=[snd("blip", word="coin"), snd("pop", word="blockcoin", volume=0.6)], hud=1003, music="build")
sc("boom", "Overnight, it went up ten thousand percent!", "main_street",
   [A("max", "cheer", "front", look={**MAXL, "size": 0.8}, facing="camera"), A("townsfolk", "shocked", count=10)],
   [cam("low_angle", "max"), cam("wide", at=1.6)],
   effects=[ct("+10,000%", word="ten", color="#3dff7a", size=8, star=True, y=0.28), money_to(10030000, word="percent", dur=1.2),
            fx("money_rain", word="percent", duration=2.5, count=180, wind=3), grow(3.0, word="percent", dur=1.6), {"type": "shake", "on_word": "percent"}],
   sfx=[snd("airhorn", word="ten", volume=0.5), snd("cha_ching", word="percent"), snd("rumble", word="percent", volume=0.6)], hud=1003, music="drop")
sc("giant", "Now Max was a millionaire... and three stories tall.", "main_street",
   [A("max", "flex", "center", look=GIANT, facing="camera"), A("townsfolk", "point", count=14)],
   [cam("drone", "max"), path([8, 3, 26], [7, 4, 22], [0, 8, 0], look_to=[0, 16, 0], fov=58, at=2.0)],
   props=[{"type": "sports_car", "id": "car0", "position": "front_left", "offset": [-2, 0, 4], "color": "#3a86ff", "rotation": 30}],
   effects=[ct("MILLIONAIRE", word="millionaire", color="#ffd60a", size=6, star=True, y=0.32)],
   sfx=[snd("bling", word="millionaire"), snd("vine_boom", word="tall", volume=0.6)], hud=10030000)
sc("lookme", "Ha ha! Look at me now!", "main_street",
   [A("max", "laugh", "center", look=GIANT, facing="camera"), A("richman", "shocked", "front_right", offset=[6, 0, -3], facing=-160)],
   [path([3, 1.5, 14], [2, 1.5, 12], [0, 14, 0], fov=60)],
   effects=[{"type": "shake", "at": 0.2}],
   sfx=[snd("bass_drop", at=0.2, volume=0.5)], voice={**MAXV, "tag": "[laugh]"}, hud=10030000)

sc("revenge", "And the rich guy who called him tiny? Now he looked tiny.", "main_street",
   [A("max", "point", "center", look=GIANT, facing=20), A("richman", "scared", "front_right", offset=[1.5, 0, 0], facing=-150, look={**RICHMAN, "size": 0.9})],
   [path([-6, 6, 28], [-5, 6.5, 24], [2, 7, 2], fov=55), path([3, 2, 26], [2.5, 2.4, 22], [3, 5, 4], look_to=[0, 15, 0], fov=60, at=2.2)],
   effects=[ct("TINY", word="tiny", color="#ff3b3b", size=6, star=True, y=0.3)],
   sfx=[snd("boing", word="looked", volume=0.6)], hud=10030000)

# ======================= 3: RIESEN-PROBLEME =======================
sc("noteasy", "But being huge was not easy.", "main_street",
   [A("max", "idle", "center", look=GIANT, facing="camera")],
   [cam("wide")],
   sfx=[snd("sad_trombone", word="easy", volume=0.4)], hud=10030000, music="break")
sc("door", "He couldn't even fit through the door of his own mansion.", "mansion",
   [A("max", "kneel", "front", offset=[0, 0, -16], look=GIANT, facing=180)],
   [cam("wide"), path([16, 6, 8], [14, 7, 5], [0, 8, -22], fov=50, at=2.0)],
   effects=[ct("STUCK", word="door", color="#ff3b3b", size=6, star=True, y=0.3)],
   sfx=[snd("wood_hit", word="door", volume=0.6), snd("boing", word="mansion", volume=0.5)], hud=10030000)
sc("car", "And his brand new Lamborghini? Crushed.", "main_street",
   [A("max", "shocked", "center", look=GIANT, facing="camera")],
   [path([10, 5, 20], [9, 5.5, 17], [1, 6, 1], look_to=[1.8, 3, 2], fov=55)],
   props=[{"type": "sports_car", "id": "lambo", "position": "front", "offset": [1.8, 0, 0], "color": "#ffbe0b", "rotation": 70, "convertible": True}],
   effects=[fx("vanish", word="crushed", target="lambo", scale=3), ct("CRUNCH!", word="crushed", color="#ffffff", size=7, star=True),
            {"type": "shake", "on_word": "crushed"}],
   sfx=[snd("car_crash", word="crushed"), snd("sad_trombone", word="crushed", offset=0.4, volume=0.4)], hud=10030000)
sc("stop", "Hey! Stop stepping on our cars!", "main_street",
   [A("girl", "angry", "front", facing="camera"), A("townsfolk", "angry", count=10)],
   [cam("punch_in", "girl")],
   sfx=[snd("record_scratch", at=0, volume=0.4)], voice=GIRLV, hud=10030000)
sc("normal", "Okay... honestly, I just want to be normal again.", "main_street",
   [A("max", "sad", "center", look={**GIANT, "accessory": "none"}, facing="camera")],
   [path([0, 6, 18], [0, 10, 15], [0, 15.5, 0], fov=44, fov_to=36)],
   sfx=[snd("inhale", at=0, volume=0.4)], voice={**MAXV, "tag": "[sigh]"}, hud=10030000)

# ======================= 4: ALLES VERSCHENKEN =======================
sc("plan", "So he decided to give his money away.", "town_square",
   [A("max", "wave", "center", look={**GIANT, "accessory": "none"}, facing="camera"), A("townsfolk", "idle", count=14)],
   [cam("drone", "max")],
   sfx=[snd("whoosh", at=0)], hud=10030000, music="build")
sc("free", "Who wants free stuff?!", "town_square",
   [A("max", "wave", "center", look={**GIANT, "accessory": "none"}, facing="camera"), A("townsfolk", "cheer", count=16)],
   [path([6, 2, 22], [5, 2.5, 19], [0, 12, 0], fov=58)],
   sfx=[snd("airhorn", word="free", volume=0.5), snd("crowd_cheer", word="stuff", volume=0.6)], voice={**MAXV, "tag": "[happy]"}, hud=10030000)
sc("give", "New toys for the kids, a park for the town, and free pizza for everyone!", "town_square",
   [A("max", "cheer", "center", look={**GIANT, "accessory": "none"}, facing="camera"), A("townsfolk", "cheer", count=16)],
   [path([5, 3, 24], [4, 3.5, 21], [0, 11, 0], fov=58), cam("wide", at=1.8), cam("medium", "max", at=3.4)],
   effects=[ct("TOYS!", word="toys", color="#4cc9f0", size=6, star=True, y=0.3), ct("PARK!", word="park", color="#3dff7a", size=6, star=True, y=0.3),
            ct("PIZZA!", word="pizza", color="#ff9f1c", size=7, star=True, y=0.3),
            money_to(6000000, word="toys", dur=0.6), money_to(2000000, word="park", dur=0.6), money_to(1000, word="pizza", dur=0.8),
            grow(2.3, word="toys", dur=0.7), grow(1.6, word="park", dur=0.7), grow(1.0, word="pizza", dur=0.9),
            fx("hearts", word="pizza", target="max", duration=3)],
   sfx=[snd("pop", word="toys"), snd("pop", word="park"), snd("pop", word="pizza"), snd("crowd_cheer", word="everyone", volume=0.6)],
   hud=10030000)
sc("shrink", "Max shrank back to normal size, and the whole town cheered.", "town_square",
   [A("max", "jump", "center", look=MAXL, facing="camera"), A("townsfolk", "cheer", count=16)],
   [cam("medium", "max"), cam("drone", "max", at=2.0)],
   effects=[fx("hearts", at=0, target="max", duration=4)],
   sfx=[snd("crowd_cheer", word="cheered", volume=0.7)], hud=1000)
sc("better", "This feels even better than being rich.", "town_square",
   [A("max", "talk", "center", look={**MAXL, "face": "happy"}, facing="camera"), A("townsfolk", "cheer", count=10)],
   [cam("close_up", "max")],
   voice={**MAXV, "tag": "[happy]"}, hud=1000, pause=0.3)

# ======================= 5: TWIST =======================
sc("buzz", "Then his phone buzzed again.", "town_square",
   [A("max", "phone", "center", look=MAXL, facing="camera", holding="phone")],
   [cam("close_up", "max"), cam("dutch", "max", at=1.0)],
   effects=[fx("notify", word="buzzed", title="YOUR VIDEO WENT VIRAL!", text="Fans sent you $500,000,000", icon="fire", duration=4, y=0.3),
            {"type": "shake", "on_word": "buzzed"}],
   sfx=[snd("vibrate", word="buzzed", volume=0.8)], hud=1000, music="tension")
sc("viral", "Five hundred million dollars?!", "town_square",
   [A("max", "shocked", "center", look=MAXL, facing="camera", holding="phone")],
   [cam("punch_in", "max")],
   effects=[money_to(500001000, word="million", dur=0.8), {"type": "shake", "on_word": "million"}],
   sfx=[snd("cha_ching", word="million"), snd("vine_boom", word="dollars")], voice=MAXV, hud=1000)
sc("ohno", "Oh no... no no no no!", "main_street",
   [A("max", "shocked", "center", look=MAXL, facing="camera"), A("townsfolk", "run", count=14, toward=[0, 1])],
   [path([0, 6, 22], [0, 70, 200], [0, 5, 0], look_to=[0, 80, 0], fov=50, fov_to=62, ease="inout")],
   effects=[grow(14, at=0.2, dur=3.6), {"type": "shake", "at": 0.6}, {"type": "shake", "at": 1.8}],
   sfx=[snd("rumble", at=0.2, volume=0.7), snd("slide_up", at=0.4, volume=0.6)], voice={**MAXV, "tag": "[fear]"}, hud=500001000, music="drop")
sc("final", "And Max just kept on growing.", "main_street",
   [A("max", "shocked", "center", look={**MAXL, "size": 8}, facing="camera"), A("townsfolk", "run", count=14, toward=[0, 1])],
   [path([0, 90, 210], [0, 120, 250], [0, 90, 0], look_to=[0, 125, 0], fov=60)],
   effects=[grow(20, at=0, dur=3), {"type": "blackout", "on_word": "growing", "offset_s": 0.9}],
   sfx=[snd("rumble", at=0, volume=0.6), snd("final_hit", word="growing", offset=0.9, volume=0.9)], hud=500001000, music="silence", pause=1.3)

LONG = {"hook": 0.15, "tiny": 0.15, "lookme": 0.2, "normal": 0.3, "better": 0.3}
for d in S:
    d.setdefault("pause_after", LONG.get(d["id"], 0.05))
json.dump(ep, open(os.path.join(EP, "episode.json"), "w"), indent=1, ensure_ascii=False)
print("ok", len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter", "(QUICK)" if QUICK else "")
