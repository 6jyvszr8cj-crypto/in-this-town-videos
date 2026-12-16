"""Erzeugt episodes/everyone-is-an-npc/episode.json (eigenständige Meme-Geschichte, Ich-Erzähler).

Idee: In dieser Stadt sind alle NPCs – außer mir. Lily sagt immer denselben Satz, ein Typ läuft seit Jahren gegen
dieselbe Wand. Abends fehlt ein Stück Himmel, ich springe hinein, lande im Kontrollraum der Stadt, werde von
System-Wächtern gejagt, drücke den großen roten Knopf – alle werden frei, Feuerwerk. Twist: Über MEINEM Kopf
erscheint plötzlich ein NPC-Schild.
"""
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from pipeline.voice_presets import H_MAX, H_MANAGER, H_GIRL, H_FRIEND, KOKORO_ONLY

QUICK = os.environ.get("QUICK") == "1"
V = KOKORO_ONLY if QUICK else (lambda p: p)
EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "everyone-is-an-npc")
os.makedirs(EP, exist_ok=True)

MAXL = {"skin": "#eac086", "hair": "#4a2c17", "hair_style": "messy", "shirt": "#ff7b00", "jacket": "#2b2d42", "pants": "#3d405b",
        "shoes": "#ffffff", "sole": "#4cc9f0", "accessory": "none", "face": "neutral", "backpack": "#e63946"}
LILY = {"skin": "#f1c27d", "hair": "#f4d35e", "hair_style": "ponytail", "shirt": "#ff8fab", "pants": "#5e60ce", "shoes": "#ffffff",
        "accessory": "none", "face": "happy"}
WALL = {"skin": "#8d5524", "hair": "#1b1b1b", "hair_style": "cap", "shirt": "#2a9d8f", "pants": "#264653", "shoes": "#e9c46a",
        "accessory": "none", "face": "neutral"}
GUARD = {"skin": "#9aa3b5", "hair": "#0b0c10", "hair_style": "bald", "shirt": "#ff2a3d", "jacket": "#11131a", "pants": "#0b0c10",
         "shoes": "#0b0c10", "accessory": "sunglasses", "face": "grumpy"}

MAXV, GIRLV, WALLV, SYSV = V(H_MAX), V(H_GIRL), V(H_FRIEND), V(H_MANAGER)
GUARDV = {**SYSV, "fx": "radio"}
SKYV = {**SYSV, "fx": "deep"}

EMO = {"hook": "mysterious", "lily": "funny", "lily1": "excited", "test": "funny", "lily2": "excited", "wall": "funny",
       "main": "excited", "sky": "suspense", "jump": "excited", "void": "mysterious", "alarm": "scared", "guards": "frustrated",
       "run": "scared", "button": "suspense", "smash": "excited", "back": "surprised", "lilyfree": "excited", "wallfree": "funny",
       "party": "excited", "left": "mysterious", "tag": "scared", "final": "scared"}

ep = {
  "id": "everyone-is-an-npc",
  "title": "In This Town, Everyone Is An NPC... Except Me",
  "premise": "Standalone meme story, first person: everyone in town is an NPC repeating the same lines. A piece of the sky is missing, Max jumps in, finds the town's control room, gets chased by system guards, smashes the big red button and frees everyone. Twist: an NPC tag appears above his own head.",
  "duration": {"min": 65, "max": 100},
  "voice": MAXV,
  "captions": {"max_words": 1},
  "music": {"track": "synth:fun", "volume": 0.36},
  "caption_keywords": ["npc", "npcs", "main", "character", "sky", "jumped", "button", "free", "fireworks", "pizza", "banana", "door", "smashed", "control", "game"],
  "caption_keywords_red": ["missing", "red", "delete", "unknown", "ran", "except", "wall", "left", "whole", "time"],
  "cast": [
    {"id": "max", "name": "Max", "role": "hero", "look": MAXL},
    {"id": "lily", "name": "Lily", "role": "npc", "look": LILY},
    {"id": "wallguy", "name": "Kevin", "role": "npc", "look": WALL},
    {"id": "guard1", "name": "Guard", "role": "system", "look": GUARD},
    {"id": "guard2", "name": "Guard", "role": "system", "look": GUARD},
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
ACT = lambda t, a, word=None, at=None, offset=0: ({"type": "action", "target": t, "action": a, "on_word": word, **({"offset_s": offset} if offset else {})}
                                                    if word else {"type": "action", "target": t, "action": a, "at": at or 0})
AMB = lambda kind, n=70: fx("ambient", at=0, kind=kind, count=n, duration=30)
NPC = lambda word=None, at=0, target="townsfolk", **kw: fx("tag", word, at, **{"target": target, "text": "NPC", "color": "#7CFF6B", "duration": 30, **kw})
BUTTON = {"type": "big_button", "id": "button", "position": "center", "offset": [0, 0, -2.5], "scale": 1.0}
G1, G2 = {"rank": "admin"}, {"rank": "admin"}

# ======================= 1: DIE NPC-STADT =======================
sc("hook", "In this town, everyone is an NPC... except me.", "main_street",
   [A("max", "idle", "center", offset=[0, 0, 6], facing=0), A("townsfolk", "walk", count=10)],
   [path([0, 16, 34], [0, 6.5, 15], [0, 2, -10], look_to=[0, 4.2, 6], fov=52, fov_to=46, ease="inout")],
   effects=[AMB("leaves", 60), NPC("NPC..."), ct("EXCEPT ME", word="except", color="#ffd60a", size=6, star=True, y=0.55)],
   sfx=[snd("whoosh", at=0.1, volume=0.4), snd("glitch", word="NPC...", volume=0.5), snd("vine_boom", word="me.", volume=0.6)],
   music="intro")
sc("lily", "Every single morning, Lily says the exact same thing.", "park",
   [A("lily", "wave", "center", offset=[-1.4, 0, 0.6], facing=30), A("max", "idle", "center", offset=[2.2, 0, 1.4], facing=-60), A("townsfolk", "walk", count=5)],
   [path([6, 5.5, 14], [4.5, 5, 11.5], [-0.6, 3.8, 0.6], fov=46), cam("medium", "lily", at=2.4)],
   effects=[AMB("petals", 70), NPC(at=0, target="lily"), NPC(at=0)],
   sfx=[snd("blip", word="exact", volume=0.4)])
sc("lily1", "Hi! Nice weather today, isn't it?", "park",
   [A("lily", "wave", "center", facing="camera")],
   [path([0.6, 5.4, 9.5], [0.3, 5.2, 8.2], [0, 4.6, 0], fov=44)],
   effects=[AMB("petals", 60), NPC(at=0, target="lily"), fx("speech", at=0.1, target="lily", text="Nice weather today!", duration=2.4)],
   voice=GIRLV)
sc("test", "So I tested her. I asked: Lily, what is two plus two?", "park",
   [A("max", "talk", "center", offset=[2.2, 0, 1.4], facing=-60), A("lily", "idle", "center", offset=[-1.4, 0, 0.6], facing=30)],
   [path([1.6, 5.4, 14], [1.1, 5.1, 12.2], [0.4, 3.9, 1], fov=44)],
   effects=[AMB("petals", 60), NPC(at=0, target="lily"), fx("speech", "two", target="max", text="2 + 2 = ?", duration=2.0, color="#cdeffd")],
   sfx=[snd("pop", word="two", volume=0.4)])
sc("lily2", "Hi! Nice weather today, isn't it?", "park",
   [A("lily", "wave", "center", facing="camera"), A("max", "shocked", "center", offset=[2.6, 0, 1.8], facing=-60)],
   [cam("medium", "lily")],
   effects=[AMB("petals", 60), NPC(at=0, target="lily"), fx("speech", at=0.1, target="lily", text="Nice weather today!", duration=2.4),
            ct("SAME LINE x1000", at=0.9, color="#ff4d6d", size=5, y=0.55, dur=1.6)],
   sfx=[snd("record_scratch", at=0.9, volume=0.5)], voice=GIRLV)
sc("wall", "And this guy? He's been walking into the same wall for three years.", "main_street",
   [{"id": "wallguy", "action": "walk", "position": "shop_left", "move": [[2.6, 0], [0.7, 0]]}],
   [path([-1.5, 5.2, 6], [-2.6, 4.8, 4], [-8.6, 3.4, -4], fov=46), path([-4.6, 4.6, 6], [-5, 4.4, 5], [-9, 3.4, -4], fov=44, at=2.4)],
   effects=[AMB("leaves", 50), NPC(at=0, target="wallguy"), NPC(at=0), ct("BONK", word="wall", color="#ffd60a", size=5, y=0.55, dur=0.7),
            ct("BONK", word="three", color="#ffd60a", size=5, y=0.55, dur=0.7, x=0.15)],
   sfx=[snd("impact", word="wall", volume=0.5), snd("impact", word="three", volume=0.45), snd("impact", word="years.", offset=0.4, volume=0.4)])
sc("main", "Nobody here has free will. Only me. Main character energy.", "main_street",
   [A("max", "rizz", "center", offset=[0, 0, 4], facing=0), A("townsfolk", "walk", count=8)],
   [cam("low_angle", "max"), path([0, 6, 14], [0, 5, 10.5], [0, 4.2, 4], fov=44, at=2.2)],
   effects=[AMB("leaves", 60), NPC(at=0), ct("MAIN CHARACTER", word="Main", color="#ffd60a", size=6, star=True, y=0.55, dur=1.6)],
   sfx=[snd("power_up", word="Main", volume=0.5)], music="build")

# ======================= 2: DAS LOCH IM HIMMEL =======================
sc("sky", "But one evening, I noticed something weird. A piece of the sky... was missing.", "main_street",
   [A("max", "shocked", "center", offset=[0, 0, 4], facing=180)],
   [path([0, 4.5, 12], [0, 4.2, 10], [0, 5, 0], look_to=[0, 20, -30], fov=50), path([7.5, 2.2, 13], [6.8, 2.5, 12], [0, 20, -40], fov=58, at=2.8)],
   effects=[AMB("dust", 50), fx("portal", "piece", pos=[0, 24, -44], radius=7, duration=30), fx("glitch", "missing.", duration=0.6),
            ct("???", word="weird.", color="#c18bff", size=6, y=0.55, dur=1.0)],
   sfx=[snd("rumble", word="piece", volume=0.6), snd("glitch", word="missing.", volume=0.7)], tod="evening", grade="drama", music="tension")
sc("jump", "So I did what any main character would do. I jumped right in!", "main_street",
   [A("max", "jump", "center", offset=[0, 0, 4], facing=180)],
   [cam("low_angle", "max"), path([4, 2, 10], [2, 6, 7], [0, 9, -6], look_to=[0, 22, -40], fov=56, at=2.4)],
   effects=[AMB("dust", 40), fx("portal", at=0, pos=[0, 24, -44], radius=7, duration=30), fx("flash", "in!", color="#c18bff", duration=0.5),
            fx("vanish", "in!", target="max")],
   sfx=[snd("riser", word="jumped", offset=-0.4, volume=0.6), snd("teleport", word="in!", volume=0.8)], tod="evening", grade="drama", music="drop")

# ======================= 3: DER KONTROLLRAUM =======================
sc("void", "I landed in a giant control room. On the wall it said: town controls, do not touch.", "system_void",
   [A("max", "shocked", "center", offset=[0, 0, 3], facing=0)],
   [path([0, 9, 22], [0, 6, 14], [0, 4, -4], fov=55), cam("medium", "max", at=2.4)],
   props=[BUTTON],
   effects=[fx("fall_in", at=0.1, target="max", height=24, duration=0.7), {"type": "shake", "at": 0.8}, AMB("sparks", 80),
            ct("TOWN.EXE", word="town", color="#38f6ff", size=6, y=0.55, dur=1.4), ct("DO NOT TOUCH", word="not", color="#ff3355", size=6, y=0.55, dur=1.4)],
   sfx=[snd("impact", at=0.8, volume=0.7), snd("static", at=0.9, volume=0.3), snd("alarm", word="not", volume=0.3)])
sc("alarm", "Then every single screen turned red.", "system_void",
   [A("max", "scared", "center", offset=[0, 0, 3], facing="camera")],
   [cam("close_up", "max"), path([5, 7, 16], [3, 6, 13], [0, 4, 0], fov=54, at=1.6)],
   props=[BUTTON],
   effects=[AMB("embers", 80), fx("flicker", word="red.", duration=30, strength=0.6), fx("flash", "red.", color="#ff1a1a", duration=0.6),
            fx("alert_banner", "red.", title="⚠ WARNING ⚠", text="UNKNOWN PLAYER|DETECTED", duration=3.0)],
   sfx=[snd("alarm", word="red.", volume=0.6)], grade="crimson", music="tension")
sc("guards", "Unknown player detected. Delete him!", "system_void",
   [A("guard1", "point", "center", offset=[-3.4, 0, -6.5], facing=10, **G1), A("guard2", "angry", "center", offset=[3.4, 0, -7], facing=-10, **G2)],
   [path([0, 5.6, 9], [0, 5.4, 7.6], [0, 4.2, -6.7], fov=58), path([0.6, 5.4, 3], [0.2, 5.3, 2.2], [-3.4, 4.4, -6.5], fov=40, at=1.6)],
   props=[BUTTON],
   effects=[AMB("embers", 70), fx("flicker", at=0, duration=30, strength=0.6),             fx("appear", at=0.0, target="guard1"), fx("appear", at=0.2, target="guard2")],
   sfx=[snd("glitch", at=0.05, volume=0.5), snd("vine_boom", word="Delete", volume=0.8)], voice=GUARDV, grade="crimson")
sc("run", "I ran faster than ever before, dodging their laser beams!", "system_void",
   [{"id": "max", "action": "run", "position": "center", "move": [[-10, 6], [8, 2]], "facing": 90},
    {"id": "guard1", "action": "run", "position": "center", "move": [[-18, 4], [-2, 0]], **G1},
    {"id": "guard2", "action": "run", "position": "center", "move": [[-21, 7], [-5, 3]], **G2}],
   [path([-4, 4.5, 20], [6, 4.5, 18], [-6, 3, 3], look_to=[6, 3, 2], fov=52, ease="linear")],
   effects=[AMB("embers", 70), fx("flicker", at=0, duration=30, strength=0.6), fx("explosion", "dodging", pos=[-2, 0, 5]),
            fx("explosion", "laser", pos=[4, 0, 1]), {"type": "shake", "on_word": "laser"}],
   sfx=[snd("whoosh", at=0.2, volume=0.5), snd("explosion", word="dodging", volume=0.5), snd("explosion", word="laser", volume=0.6)],
   grade="crimson", music="drop")
sc("button", "And right in the middle, there was one giant red button.", "system_void",
   [A("max", "idle", "center", offset=[0, 0, 1.2], facing=180)],
   [path([8.5, 4.6, 3.4], [7.4, 4.4, 2.6], [0, 2.6, -1], fov=50), path([0, 4.8, -8.4], [0, 4.6, -7.4], [0, 4, 1.2], fov=46, at=2.6)],
   props=[BUTTON],
   effects=[AMB("embers", 60), fx("flicker", at=0, duration=30, strength=0.5), fx("sparkle", "button.", prop="button", duration=2, radius=1.8, height=2.6)],
   sfx=[snd("heartbeat", at=0.1, volume=0.6), snd("bling", word="button.", volume=0.5)], grade="crimson", music="tension")
sc("smash", "I didn't think twice. I just smashed it!", "system_void",
   [A("max", "touch", "center", offset=[0, 0, 0.6], facing=180)],
   [path([12, 6, 4], [10.5, 5.6, 3.4], [0, 3, -1], fov=46)],
   props=[BUTTON],
   effects=[AMB("sparks", 80), fx("flash", "smashed", color="#ffffff", duration=0.7), {"type": "shake", "on_word": "smashed"}, fx("glitch", "smashed", duration=0.6),
            fx("day_card", "smashed", offset=0.5, text="UPDATING...", sub="100%", color="#7CFF6B", duration=1.6, y=-0.15)],
   sfx=[snd("final_hit", word="smashed", volume=0.8), snd("level_up", word="smashed", offset=0.6, volume=0.6)], music="break")

# ======================= 4: DAS FEST =======================
sc("back", "When I got back, the whole town was different.", "main_street",
   [A("max", "shocked", "center", offset=[0, 0, 5], facing=0), A("townsfolk", "cheer", count=10)],
   [path([0, 14, 30], [0, 7, 17], [0, 6, -10], look_to=[0, 4, 4], fov=52)],
   effects=[AMB("confetti", 80), NPC(at=0, glitch_out=0.9, **{"duration": 1.8}), fx("fireworks", "different.", duration=4, rate=2, height=13)],
   sfx=[snd("glitch", at=1.0, volume=0.5), snd("firework", word="different.", volume=0.6), snd("crowd_cheer", word="different.", volume=0.5)],
   tod="night", grade="festival", music="drop")
sc("lilyfree", "Wait, I can say other things now?! Pizza! Banana! Freedom!", "main_street",
   [A("lily", "cheer", "center", facing="camera"), A("townsfolk", "dance", count=6)],
   [cam("medium", "lily")],
   effects=[AMB("confetti", 70), fx("speech", "Pizza!", target="lily", text="PIZZA!", duration=1.0, color="#ffe14d"),
            fx("speech", "Banana!", target="lily", text="BANANA!", duration=1.0, color="#fff3a0"),
            fx("speech", "Freedom!", target="lily", text="FREEDOM!", duration=1.4, color="#b5ffb0"), fx("fireworks", at=0, duration=6, rate=1.4, height=13)],
   sfx=[snd("pop", word="Pizza!", volume=0.5), snd("pop", word="Banana!", volume=0.5), snd("firework", word="Freedom!", volume=0.5)],
   voice={**GIRLV, "tag": "[laugh]"}, tod="night", grade="festival")
sc("wallfree", "Bro... there was a door the whole time.", "main_street",
   [A("wallguy", "shocked", "shop_left", offset=[1.2, 0, 0.6], facing=40)],
   [path([-4.4, 5.2, 4.6], [-5, 5, 3.6], [-8.6, 4.4, -3.6], fov=44)],
   effects=[AMB("confetti", 50), ct("DOOR?!", word="door", color="#ffd60a", size=6, y=0.55, dur=1.4)],
   sfx=[snd("vine_boom", word="door", volume=0.6)], voice=WALLV, tod="night", grade="festival")
sc("party", "Everyone was finally free. Best night ever!", "main_street",
   [A("max", "dance", "center", offset=[0, 0, 4], facing=0), A("lily", "six_seven", "center", offset=[-3, 0, 2.6], facing=20),
    A("wallguy", "rizz", "center", offset=[3, 0, 2.6], facing=-20), A("townsfolk", "dance", count=10)],
   [path([0, 3.2, 16], [0, 5, 13], [0, 4.5, 0], fov=52), path([0, 15, 24], [0, 12, 19], [0, 3, 0], fov=50, at=2.0)],
   effects=[AMB("confetti", 90), fx("fireworks", at=0, duration=6, rate=2.6, height=13)],
   sfx=[snd("firework", at=0.2, volume=0.6), snd("crowd_cheer", word="free.", volume=0.6), snd("firework", word="Best", volume=0.6)],
   tod="night", grade="festival")

# ======================= 5: DER TWIST =======================
sc("left", "Player one has left the game.", "main_street",
   [A("max", "still", "center", offset=[0, 0, 4], facing=0), A("lily", "still", "center", offset=[-3, 0, 2.6], facing=20),
    A("wallguy", "still", "center", offset=[3, 0, 2.6], facing=-20), A("townsfolk", "still", count=10)],
   [path([0, 8, 18], [0, 9.5, 21], [0, 4, 0], fov=52)],
   effects=[fx("glitch", at=0, duration=0.5), fx("flash", at=0.05, color="#ffffff", duration=0.3)],
   sfx=[snd("record_scratch", at=0, volume=0.6), snd("power_down", word="left", volume=0.6)], voice=SKYV, tod="night", grade="night", music="silence")
sc("tag", "Wait... why is there a tag above my head?!", "main_street",
   [A("max", "shocked", "center", offset=[0, 0, 4], facing="camera")],
   [cam("medium", "max"), path([0, 6.4, 11], [0, 6.3, 10], [0, 6, 4], fov=46, at=1.4)],
   effects=[fx("tag", "tag", target="max", text="NPC", color="#ff3355", duration=30), fx("glitch", "tag", duration=0.4)],
   sfx=[snd("glitch", word="tag", volume=0.6), snd("vine_boom", word="head?!", volume=0.7)], tod="night", grade="night", music="tension")
sc("final", "Was I the NPC... the whole time?!", "main_street",
   [A("max", "scared", "center", offset=[0, 0, 4], facing="camera")],
   [path([0, 6.2, 11.5], [0, 6, 10.2], [0, 5.6, 4], fov=44)],
   effects=[fx("tag", at=0, target="max", text="NPC", color="#ff3355", duration=30), fx("blackout", "time?!", offset=0.9)],
   sfx=[snd("final_hit", word="time?!", offset=0.6, volume=0.8)], tod="night", grade="night", music="silence", pause=1.2)

LONG = {"hook": 0.35, "lily": 0.1, "lily1": 0.25, "test": 0.15, "lily2": 0.3, "wall": 0.3, "main": 0.2, "sky": 0.4, "jump": 0.25,
        "void": 0.3, "alarm": 0.2, "guards": 0.15, "run": 0.2, "button": 0.3, "smash": 0.6, "back": 0.25, "party": 0.5, "left": 0.6, "tag": 0.2}
for d in S:
    d.setdefault("pause_after", LONG.get(d["id"], 0.05))
json.dump(ep, open(os.path.join(EP, "episode.json"), "w"), indent=1, ensure_ascii=False)
print("ok", len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter", "(QUICK)" if QUICK else "")
