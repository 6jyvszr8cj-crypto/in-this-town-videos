"""Erzeugt episodes/everyone-has-an-aura-meter/episode.json (eigenständige Meme-Geschichte, Ich-Erzähler).

Idee: In dieser Stadt hat jeder einen Aura-Zähler über dem Kopf. Meiner steht bei minus neuntausend, Chad hat eine Million.
Alle Versuche, Aura zu "farmen", gehen schief. Dann rollt ein Lieferwagen auf ein kleines Mädchen zu, Chad rennt weg,
ich rette sie – mein Zähler explodiert bis ERROR. Twist: Das Mädchen sagt "Danke! Plus zehn Aura." – und der Zähler zeigt +10.
"""
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from pipeline.voice_presets import H_MAX, H_GIRL, H_FRIEND, H_MOM, KOKORO_ONLY

QUICK = os.environ.get("QUICK") == "1"
V = KOKORO_ONLY if QUICK else (lambda p: p)
EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "everyone-has-an-aura-meter")
os.makedirs(EP, exist_ok=True)

MAXL = {"skin": "#eac086", "hair": "#4a2c17", "hair_style": "messy", "shirt": "#ff7b00", "jacket": "#2b2d42", "pants": "#3d405b",
        "shoes": "#ffffff", "sole": "#4cc9f0", "accessory": "none", "face": "neutral", "backpack": "#e63946"}
CHAD = {"skin": "#f1c27d", "hair": "#f4d35e", "hair_style": "spiky", "shirt": "#ffffff", "jacket": "#111111", "pants": "#1d3557",
        "shoes": "#ffffff", "accessory": "sunglasses", "face": "smug"}
LILY = {"skin": "#c68642", "hair": "#2b1b10", "hair_style": "ponytail", "shirt": "#c77dff", "pants": "#3a0ca3", "shoes": "#ffffff",
        "accessory": "none", "face": "happy"}
MIA = {"skin": "#ffdbac", "hair": "#d9480f", "hair_style": "ponytail", "shirt": "#ffd60a", "pants": "#4cc9f0", "shoes": "#ff4d6d",
       "accessory": "none", "face": "happy", "size": 0.8}

MAXV, LILYV, CHADV, MIAV = V(H_MAX), V(H_MOM), V(H_FRIEND), V(H_GIRL)

EMO = {"hook": "mysterious", "mine": "funny", "trip": "funny", "chad": "suspense", "chadline": "funny", "ouch": "frustrated",
       "farm": "funny", "farm2": "funny", "truck": "scared", "chadrun": "surprised", "save": "excited", "silent": "suspense",
       "meter": "excited", "cheer": "excited", "lily": "excited", "teach": "funny", "lesson": "warm", "kid": "warm",
       "ten": "surprised", "final": "funny"}

ep = {
  "id": "everyone-has-an-aura-meter",
  "title": "In This Town, Everyone Has An Aura Meter",
  "premise": "Standalone meme story, first person: everyone has an aura meter above their head. Max sits at minus nine thousand, Chad at one million. Farming aura fails, until a runaway truck rolls toward a little girl, Chad runs away and Max saves her - his meter overflows to ERROR. Twist: the girl thanks him with plus ten aura.",
  "duration": {"min": 65, "max": 100},
  "voice": MAXV,
  "captions": {"max_words": 1},
  "music": {"track": "synth:fun", "volume": 0.36},
  "caption_keywords": ["aura", "million", "chad", "farm", "rizz", "sunglasses", "saved", "hero", "error", "infinite", "right", "ten"],
  "caption_keywords_red": ["minus", "nine", "thousand", "truck", "ran", "away", "tripped", "underground", "only"],
  "cast": [
    {"id": "max", "name": "Max", "role": "hero", "look": MAXL},
    {"id": "chad", "name": "Chad", "role": "rival", "look": CHAD},
    {"id": "lily", "name": "Lily", "role": "crush", "look": LILY},
    {"id": "mia", "name": "Mia", "role": "kid", "look": MIA},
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
AMB = lambda kind, n=70: fx("ambient", at=0, kind=kind, count=n, duration=30)


def AURA(target, frm, to=None, word=None, at=0, ramp=0.9, offset=0, **kw):
    return fx("aura_meter", word, at, offset, target=target, ramp=ramp, duration=30, **{"from": frm, "to": frm if to is None else to}, **kw)


CROWD = lambda: AURA("townsfolk", 800, ramp=0)
TRUCK = {"type": "moving_truck", "id": "truck", "position": "center", "offset": [0, 0, -40], "rotation": 0}
MAXA = -9000            # Max' Aura im Lauf der Geschichte
GOLD = "#ffd23f"

# ======================= 1: DIE AURA-STADT =======================
sc("hook", "In this town, everyone has an aura meter floating above their head.", "main_street",
   [A("max", "idle", "center", offset=[0, 0, 6], facing=0), A("townsfolk", "walk", count=10)],
   [path([0, 16, 34], [0, 6.5, 15], [0, 2, -10], look_to=[0, 4.6, 6], fov=52, fov_to=46)],
   effects=[AMB("leaves", 60), AURA("townsfolk", 0, 900, word="aura", ramp=0.8)],
   sfx=[snd("whoosh", at=0.1, volume=0.4), snd("level_up", word="aura", volume=0.5)], music="intro")
sc("mine", "And mine? Mine was at minus nine thousand.", "main_street",
   [A("max", "sad", "center", offset=[0, 0, 6], facing="camera"), A("townsfolk", "walk", count=6)],
   [path([0, 6.4, 14], [0, 6.2, 12], [0, 5.6, 6], fov=46)],
   effects=[AMB("leaves", 50), CROWD(), AURA("max", 0, MAXA, word="minus", ramp=1.2), {"type": "shake", "on_word": "thousand."}],
   sfx=[snd("power_down", word="minus", volume=0.6), snd("vine_boom", word="thousand.", volume=0.7)])
sc("trip", "Last week I tripped in front of my crush. Minus five hundred.", "park",
   [A("max", "mogged", "center", offset=[1.6, 0, 1.2], facing=-60), A("lily", "laugh", "center", offset=[-1.8, 0, 0.4], facing=40)],
   [path([1.8, 6.2, 15], [1.4, 6, 13.4], [0.6, 4.8, 0.8], fov=48)],
   effects=[AMB("petals", 60), AURA("max", MAXA, MAXA - 500, word="Minus", ramp=0.6), AURA("lily", 2400, ramp=0),
            ct("-500 AURA", word="Minus", color="#ff3b4f", size=6, y=0.55, dur=1.4)],
   sfx=[snd("slip", word="tripped", volume=0.6), snd("record_scratch", word="Minus", volume=0.5)])
MAXA -= 500
sc("chad", "And then there's Chad. One million aura. He has never blinked in his life.", "main_street",
   [A("chad", "mog", "center", offset=[0, 0, 3], facing="camera"), A("townsfolk", "walk", count=6)],
   [cam("low_angle", "chad"), path([0, 6, 14], [0, 5.6, 11], [0, 4.6, 3], fov=44, at=2.6)],
   effects=[AMB("dust", 50), CROWD(), AURA("chad", 1_000_000, ramp=0), fx("gold_aura", "million", target="chad", scale=0.8)],
   sfx=[snd("power_up", word="million", volume=0.6), snd("bling", word="blinked", volume=0.4)], music="build")
sc("chadline", "Bro, your aura is so low, it's literally underground.", "main_street",
   [A("chad", "laugh", "center", offset=[-1.8, 0, 2.4], facing=40), A("max", "sad", "center", offset=[2.2, 0, 3.2], facing=-50)],
   [path([0.4, 6, 16], [0.2, 5.7, 14.2], [0, 4.2, 2.6], fov=46)],
   effects=[AMB("dust", 40), AURA("chad", 1_000_000, ramp=0), AURA("max", MAXA, ramp=0)],
   sfx=[snd("vine_boom", word="underground.", volume=0.6)], voice=CHADV)
sc("ouch", "Ouch. Minus another hundred.", "main_street",
   [A("max", "cry", "center", offset=[0, 0, 3.2], facing="camera")],
   [path([0, 6.8, 11.5], [0, 6.6, 10.4], [0, 6.0, 3.2], fov=46)],
   effects=[AURA("max", MAXA, MAXA - 100, word="Minus", ramp=0.6)],
   sfx=[snd("power_down", word="Minus", volume=0.5)])
MAXA -= 100

# ======================= 2: AURA FARMEN =======================
sc("farm", "So I tried everything to farm aura. I tried the rizz face. Minus fifty.", "park",
   [A("max", "rizz", "center", offset=[0, 0, 2], facing="camera"), A("lily", "disgust", "center", offset=[-2.8, 0, -0.6], facing=40)],
   [path([0.6, 5.6, 13], [0.4, 5.4, 11.6], [-0.6, 4.6, 1], fov=48), path([2, 6.4, 11], [1.6, 6.3, 10], [0, 5.6, 2], fov=46, at=2.6)],
   effects=[AMB("petals", 50), AURA("max", MAXA, ramp=0), AURA("max", MAXA, MAXA - 50, word="fifty.", offset=-0.5, ramp=0.5), AURA("lily", 2400, ramp=0),
            ct("-50", word="fifty.", offset=-0.5, color="#ff3b4f", size=6, y=0.55, dur=1.0)],
   sfx=[snd("bling", word="rizz", volume=0.4), snd("record_scratch", word="fifty.", offset=-0.5, volume=0.5)])
MAXA -= 50
sc("farm2", "I tried sunglasses at night. Minus two hundred.", "main_street",
   [A("max", "glasses_on", "center", offset=[0, 0, 3], facing="camera", look={**MAXL, "accessory": "sunglasses"})],
   [path([0, 6.6, 12], [0, 6.4, 10.6], [0, 5.8, 3], fov=46)],
   effects=[AURA("max", MAXA, ramp=0), AURA("max", MAXA, MAXA - 200, word="Minus", ramp=0.5), ct("-200", word="Minus", color="#ff3b4f", size=6, y=0.55, dur=1.0)],
   sfx=[snd("power_down", word="Minus", volume=0.5)], tod="night", grade="night")
MAXA -= 200

# ======================= 3: DER LASTWAGEN =======================
sc("truck", "But then, on a quiet evening, a delivery truck lost its brakes... and rolled straight towards a little girl!", "main_street",
   [A("mia", "idle", "center", offset=[0, 0, 2], facing=0), A("townsfolk", "scared", count=6)],
   [path([0, 3.2, 12], [0, 3.4, 10.5], [0, 3, -20], fov=50), path([-6, 2.4, 6], [-5.4, 2.6, 5], [0, 2.4, -6], fov=50, at=3.2)],
   props=[TRUCK],
   effects=[AMB("embers", 50), fx("drive", at=0.2, target="truck", duration=6.5, face="z", bounce=0.1, **{"from": [0, 0, -60], "to": [0, 0, -6]}),
            AURA("mia", 120, ramp=0, scale=0.9), fx("flicker", word="brakes...", duration=30, strength=0.3)],
   sfx=[snd("rumble", at=0.2, volume=0.6), snd("alarm", word="brakes...", volume=0.4), snd("vine_boom", word="girl!", volume=0.7)],
   tod="crimson", grade="crimson", music="tension")
sc("chadrun", "And Chad? Chad ran away.", "main_street",
   [{"id": "chad", "action": "run", "position": "center", "move": [[-1.5, 7], [-2, -14]], "look": {"face": "shocked"}}],
   [path([0.5, 5.6, 17], [0.3, 5.4, 15.6], [-1.6, 4.4, -2], fov=48)],
   effects=[AURA("chad", 1_000_000, ramp=0), AURA("chad", 1_000_000, 0, word="away.", ramp=0.9), ct("-1,000,000", word="away.", color="#ff3b4f", size=6, y=0.55, dur=1.4)],
   sfx=[snd("whoosh", word="ran", volume=0.6), snd("power_down", word="away.", volume=0.7)], tod="crimson", grade="crimson")
sc("save", "I didn't think. I ran, I jumped, and I pulled her out of the way!", "main_street",
   [{"id": "max", "action": "run", "position": "center", "move": [[8, 4], [1.5, 2.4]], "facing": -90},
    A("mia", "scared", "center", offset=[0, 0, 2], facing=0)],
   [path([9, 4, 12], [6, 4, 11], [2, 3, 2], fov=50), path([-10, 7, 18], [-9, 6.5, 16.5], [0, 2, 1], fov=50, at=2.4)],
   props=[TRUCK],
   effects=[AMB("embers", 50), fx("drive", "jumped,", target="truck", duration=1.4, face="z", bounce=0.1, **{"from": [0, 0, -14], "to": [0, 0, 4]}),
            ACT("max", "jump", "jumped,"),
            fx("flash", "way!", color="#ffffff", duration=0.4), {"type": "shake", "on_word": "way!"}],
   sfx=[snd("whoosh", word="ran,", volume=0.6), snd("whoosh", word="jumped,", volume=0.6), snd("explosion", word="way!", volume=0.6)],
   tod="crimson", grade="crimson", music="drop")

# ======================= 4: AURA-EXPLOSION =======================
sc("silent", "When the dust cleared, she was safe. The whole street went silent.", "main_street",
   [A("max", "kneel", "sidewalk_right", offset=[-1.2, 0, 1], facing=-60), A("mia", "idle", "sidewalk_right", offset=[-3, 0, 1.6], facing=60),
    A("townsfolk", "stare", count=8)],
   [path([-2, 4, 14], [-1, 4.2, 12.5], [5.6, 2.6, 2.6], fov=46)],
   props=[{**TRUCK, "id": "truck2", "offset": [-1.5, 0, 16], "rotation": 25}],
   effects=[AMB("dust", 60), AURA("max", MAXA, ramp=0), AURA("mia", 120, ramp=0, scale=0.9)],
   sfx=[snd("rumble", at=0, volume=0.3), snd("heartbeat", word="silent.", volume=0.6)], tod="crimson", grade="crimson", music="silence")
sc("meter", "Then my aura meter started going absolutely crazy.", "main_street",
   [A("max", "float", "sidewalk_right", offset=[-1.2, 0, 1], facing="camera")],
   [cam("low_angle", "max"), path([5.2, 6, 14], [5.2, 7, 11], [6.8, 6.2, 3], fov=48, at=2.2)],
   effects=[AMB("sparks", 90), AURA("max", MAXA, 999_999_999, word="aura", ramp=2.4, text="ERROR"),
            fx("gold_aura", "crazy.", target="max", scale=1.1), {"type": "shake", "on_word": "crazy."}, fx("glitch", "crazy.", offset=0.8, duration=0.5),
            fx("flash", "crazy.", color=GOLD, duration=0.6)],
   sfx=[snd("riser", word="aura", volume=0.6), snd("level_up", word="crazy.", volume=0.7), snd("glitch", word="crazy.", offset=0.8, volume=0.5)],
   tod="evening", grade="gold", music="drop")
sc("cheer", "Everyone went wild. Even Lily.", "main_street",
   [A("max", "cheer", "center", offset=[0, 0, 4], facing="camera"), A("lily", "cheer", "center", offset=[-3, 0, 2.4], facing=30),
    A("townsfolk", "cheer", count=10)],
   [path([0, 3.4, 16], [0, 5, 13], [0, 4.5, 0], fov=52), cam("medium", "lily", at=1.6)],
   effects=[AMB("confetti", 90), AURA("max", 0, ramp=0, text="ERROR", color=GOLD), AURA("lily", 2400, ramp=0), fx("gold_aura", at=0, target="max", scale=0.9),
            fx("fireworks", at=0, duration=5, rate=2.2, height=13)],
   sfx=[snd("crowd_cheer", at=0.1, volume=0.7), snd("firework", at=0.4, volume=0.5)], tod="evening", grade="festival")
sc("lily", "Max, that was the most aura I have ever seen in my life!", "main_street",
   [A("lily", "talk", "center", offset=[0, 0, 3], facing="camera")],
   [path([0, 5.6, 11], [0, 5.4, 9.6], [0, 4.8, 3], fov=46)],
   effects=[AMB("confetti", 70), AURA("lily", 2400, ramp=0), fx("hearts", "aura", target="lily")],
   sfx=[snd("bling", word="aura", volume=0.4)], voice=LILYV, tod="evening", grade="festival")
sc("teach", "Bro... please. Teach me your ways.", "main_street",
   [A("chad", "kneel", "center", offset=[0, 0, 3], facing="camera", look={**CHAD, "face": "sad"})],
   [path([0, 4.8, 13], [0, 4.8, 12], [0, 3.8, 3], fov=46)],
   effects=[AMB("confetti", 50), AURA("chad", 0, ramp=0)],
   sfx=[snd("vine_boom", word="Teach", volume=0.5)], voice=CHADV, tod="evening", grade="festival")
sc("lesson", "Turns out, real aura isn't about looking cool. It's about doing the right thing.", "main_street",
   [A("max", "idle", "center", offset=[0, 0, 4], facing="camera"), A("townsfolk", "idle", count=8)],
   [path([0, 3.6, 18], [0, 4.4, 13], [0, 4.6, 2], fov=48)],
   effects=[AMB("dust", 60), AURA("max", 0, ramp=0, text="ERROR", color=GOLD), fx("gold_aura", at=0, target="max", scale=0.9)],
   sfx=[snd("bling", word="right", volume=0.4)], tod="evening", grade="warm", music="break")

# ======================= 5: DER TWIST =======================
sc("kid", "Then the little girl tapped my leg and said: thanks, mister! Plus ten aura.", "main_street",
   [A("max", "idle", "center", offset=[1.4, 0, 3], facing=-70), A("mia", "wave", "center", offset=[-1.2, 0, 3.4], facing=60)],
   [path([0, 4.6, 15], [0, 4.4, 13.6], [0, 3.8, 3], fov=48)],
   effects=[AMB("dust", 40), AURA("max", 0, ramp=0, text="ERROR", color=GOLD), AURA("mia", 120, ramp=0, scale=0.9),
            fx("speech", "thanks,", target="mia", text="+10 AURA!", duration=2.2, color="#b5ffb0")],
   sfx=[snd("pop", word="thanks,", volume=0.4)], tod="evening", grade="warm")
sc("ten", "And my meter went... plus ten.", "main_street",
   [A("max", "shocked", "center", offset=[0, 0, 4], facing="camera")],
   [path([0, 7.2, 12], [0, 7, 10.4], [0, 6.4, 4], fov=46)],
   effects=[AURA("max", 0, ramp=0, text="ERROR", color=GOLD),
            AURA("max", 999_999_999, 10, word="ten.", ramp=0.35), fx("glitch", "ten.", duration=0.4)],
   sfx=[snd("record_scratch", word="ten.", volume=0.6)], tod="evening", grade="warm", music="silence")
sc("final", "Wait... I saved a whole life and I only get TEN?!", "main_street",
   [A("max", "angry", "center", offset=[0, 0, 4], facing="camera")],
   [path([0, 6.4, 11], [0, 6.2, 9.8], [0, 5.8, 4], fov=44)],
   effects=[AURA("max", 10, ramp=0), ct("+10 AURA", word="TEN?!", color="#5cff7a", size=7, star=True, y=0.55, dur=1.6), fx("blackout", "TEN?!", offset=1.0)],
   sfx=[snd("vine_boom", word="TEN?!", volume=0.8), snd("final_hit", word="TEN?!", offset=0.9, volume=0.8)], tod="evening", grade="warm", pause=1.2)

LONG = {"hook": 0.3, "mine": 0.35, "trip": 0.3, "chad": 0.25, "chadline": 0.2, "ouch": 0.25, "farm": 0.25, "farm2": 0.3, "truck": 0.2,
        "chadrun": 0.3, "save": 0.5, "silent": 0.5, "meter": 0.4, "cheer": 0.2, "lily": 0.2, "teach": 0.3, "lesson": 0.4, "kid": 0.3, "ten": 0.5}
for d in S:
    d.setdefault("pause_after", LONG.get(d["id"], 0.05))
json.dump(ep, open(os.path.join(EP, "episode.json"), "w"), indent=1, ensure_ascii=False)
print("ok", len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter", "(QUICK)" if QUICK else "")
