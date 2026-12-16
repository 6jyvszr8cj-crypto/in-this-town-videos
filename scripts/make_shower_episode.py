"""Erzeugt episodes/the-longer-you-dont-shower-the-richer-you-get/episode.json (eigenständige Comedy-Geschichte).

QUICK=1 python scripts/make_shower_episode.py  -> nur Kokoro-Stimmen (schnelle Timings für Standbilder)
"""
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from pipeline.voice_presets import H_EPISODE_VOICE as EPISODE_VOICE, H_NARRATOR as NARRATOR, H_MAX as MAX_VOICE, H_FRIEND as FRIEND, H_GIRL as GIRL, KOKORO_ONLY

QUICK = os.environ.get("QUICK") == "1"
V = KOKORO_ONLY if QUICK else (lambda p: p)

EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "the-longer-you-dont-shower-the-richer-you-get")
os.makedirs(EP, exist_ok=True)

# Max: gleiches Gesicht in jeder Szene – Kleidung und "Schmutz" ändern sich
FACE = {"skin": "#eac086", "hair": "#2b1b10", "face": "neutral"}
CHEAP = {**FACE, "hair_style": "spiky", "shirt": "#8d99ae", "pants": "#4a5568", "shoes": "#6b6b6b"}
RICH = {**FACE, "hair_style": "spiky", "shirt": "#f8f9fa", "jacket": "#ff7b00", "pants": "#1c1c1f", "shoes": "#ffffff",
        "sole": "#ff7b00", "chain": "silver", "watch": "silver", "earring": "silver"}
D5 = {**RICH, "hair_style": "messy", "dirt": 0.35}
D15 = {**RICH, "hair_style": "messy", "dirt": 0.65, "chain": "gold", "watch": "gold", "accessory": "sunglasses"}
D30 = {**D15, "dirt": 1.0, "accessory": "none"}
CUSTOMER = {"accessory": "none", "skin": "#c68642", "hair": "#111111", "hair_style": "short", "shirt": "#3a86ff", "pants": "#22223b", "shoes": "#111111"}
SCREAMER = {"accessory": "none", "skin": "#f1c27d", "hair": "#e09f3e", "hair_style": "ponytail", "shirt": "#ff5d8f", "pants": "#5e548e", "shoes": "#ffffff"}

NARR = V(NARRATOR)
MAXV = V(MAX_VOICE)
CUSTV = V(FRIEND)
GIRLV = V(GIRL)
EPV = V(EPISODE_VOICE)

EMO = {"hook": "excited", "read": "surprised", "day1": "excited", "shop": "excited", "buys": "excited", "mirror": "excited",
       "day5": "funny", "resto": "funny", "bro": "frustrated", "paid": "funny", "day15": "excited", "buys2": "excited",
       "drive": "funny", "scream": "scared", "laugh": "excited", "day30": "funny", "tub": "funny", "warning": "suspense",
       "what": "surprised", "decide": "frustrated", "water": "suspense", "gone": "surprised", "poof": "funny",
       "clothes": "funny", "nooo": "frustrated", "twist": "suspense", "final": "surprised"}

ep = {
  "id": "the-longer-you-dont-shower-the-richer-you-get",
  "title": "In This Town, The Longer You Don't Shower, The Richer You Get",
  "premise": "Standalone comedy: a new town rule pays Max $10,000 for every day he doesn't shower. He gets rich and smelly - until he finally showers and loses everything. Then a new challenge arrives.",
  "duration": {"min": 65, "max": 75},
  "voice": EPV,
  "captions": {"max_words": 2},
  "music": {"track": "synth:fun", "volume": 0.4},
  "caption_keywords": ["days", "shower", "showering", "richer", "paid", "day", "thousand", "hundred", "fifty", "store", "sneakers", "jacket",
                       "chain", "best", "rule", "smell", "noses", "lamborghini", "mansion", "gold", "rich", "ran", "golden", "bathtub",
                       "warning", "water", "drain", "money", "clothes", "phone", "need"],
  "caption_keywords_red": ["not", "never", "gone", "no", "what", "away"],
  "cast": [
    {"id": "max", "name": "Max", "role": "hero", "look": CHEAP},
    {"id": "maxrich", "name": "Max", "role": "hero", "look": RICH},
    {"id": "customer", "name": "Customer", "role": "kid", "look": CUSTOMER},
    {"id": "girl", "name": "Girl", "role": "kid", "look": SCREAMER},
    {"id": "guests", "role": "crowd", "look": {}},
    {"id": "townsfolk", "role": "crowd", "look": {}},
  ],
  "scenes": [],
}
S = ep["scenes"]


def sc(id, narration, setting, chars, shots, effects=None, sfx=None, voice=None, music=None, props=None, grade="pop",
       tod="day", hud=None, pause=None):
    d = {"id": id, "narration": narration, "setting": setting, "time_of_day": tod, "characters": chars, "shots": shots}
    eff = list(effects or [])
    if hud is not None:  # Kontostand zu Szenenbeginn (nur Geld-Pille)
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


def still(frm, look, fov=40, drift=(0, 0, -0.4), fov_to=None, at=None):
    to = [frm[0] + drift[0], frm[1] + drift[1], frm[2] + drift[2]]
    return path(frm, to, look, fov=fov, fov_to=fov_to, at=at)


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


def money_to(n, word=None, at=None, dur=0.9, offset=0):
    e = fx("hud", word, at, money_to=n, duration=dur, only="money")
    if offset: e["offset_s"] = offset
    return e


def stink(target, level):
    return fx("stink", at=0, target=target, level=level, duration=30)


# ======================= 1: HOOK =======================
SHOWER_LOOK = [7, 5.4, -8.6]
sc("hook", "In this town, the longer you don't shower... the richer you get!", "modern_bathroom",
   [A("max", "touch", "knob", facing=180)],
   [path([1.5, 7.2, 4.5], [3.2, 6.6, 0.5], [7, 5, -8.6], fov=50, fov_to=44),
    cam("close_up", "max", at=2.0)],
   effects=[fx("shower", at=0.15, duration=30), fx("turn", at=1.1, target="max", to_deg=0, duration=0.5),
            fx("notify", at=1.0, title="NEW TOWN RULE!", text="Every day without showering = $10,000!", icon="money", duration=4.6, y=-0.4),
            {"type": "shake", "on_word": "richer"}],
   sfx=[snd("shower", at=0.1, volume=0.45), snd("vibrate", at=0.9, volume=0.7), snd("cha_ching", word="richer", volume=0.6)],
   voice=NARR, music="intro")
sc("read", "Wait, wait, I get paid for NOT showering?!", "modern_bathroom",
   [A("max", "shocked", "knob", [-1.6, 0, 2.2], facing=0, holding="phone")],
   [cam("close_up", "max"), path([7.0, 5.6, -3.0], [7.0, 5.5, -4.6], [7.0, 5.3, -7.2], fov=46, fov_to=38, at=1.7)],
   effects=[fx("shower", at=0, duration=1.9), {"type": "shake", "on_word": "not"}],
   sfx=[snd("shower", at=0, volume=0.35), snd("lever", at=1.8, volume=0.7), snd("vine_boom", word="not", volume=0.7)],
   voice=MAXV, music="intro")

# ======================= 2: DAY 1 =======================
sc("day1", "After one day, he got ten thousand dollars!", "modern_bathroom",
   [A("max", "cheer", "middle", facing=0, holding="phone")],
   [cam("low_angle", "max")],
   effects=[fx("day_card", at=0, y=-0.2, text="DAY 1", sub="+$10,000", duration=1.5),
            money_to(10000, word="thousand", dur=0.8),
            fx("notify", word="thousand", title="+$10,000!", text="Deposit received", icon="money", duration=1.8),
            fx("money_rain", word="dollars", duration=2, count=80)],
   sfx=[snd("whoosh", at=0), snd("cha_ching", word="thousand")], hud=0, music="build")
sc("shop", "He ran straight to the fanciest store in town.", "boutique",
   [A("max", "run", "center", facing="camera")],
   [cam("tracking", "max"), cam("low_angle", "max", at=1.6)],
   effects=[ct("SHOPPING TIME", word="fanciest", color="#ff006e", size=7, tilt=-4)],
   sfx=[snd("whoosh", at=0.1), snd("bling", word="store")], hud=10000)
sc("buys", "New sneakers, a designer jacket, and a silver chain!", "boutique",
   [A("max", "idle", "center", facing="camera"), A("maxrich", "flex", "center", facing="camera")],
   [cam("medium", "max"), cam("close_up", "maxrich", at=1.3), cam("low_angle", "maxrich", at=2.5)],
   effects=[fx("vanish", word="sneakers", target="max", scale=1.6), fx("appear", word="sneakers", target="maxrich"),
            ct("SNEAKERS", word="sneakers", color="#4cc9f0", size=6, star=True, dur=0.9, y=-0.3),
            ct("JACKET", word="jacket", color="#ff7b00", size=6, star=True, dur=0.9, y=-0.3),
            ct("CHAIN", word="chain", color="#e9ecef", size=6, star=True, dur=0.9, y=-0.3),
            money_to(9000, word="chain", dur=0.5)],
   sfx=[snd("pop", word="sneakers"), snd("cha_ching", word="jacket"), snd("bling", word="chain")], hud=10000)
MIRROR = {"id": "mirror", "type": "mirror", "position": "back", "offset": [0, 0, -1]}
sc("mirror", "This is the best rule ever!", "boutique",
   [A("maxrich", "flex", "center", [0, 0, -1.5], facing=180)],
   [still([1.3, 6.6, 3.6], [0, 5.6, -6], fov=40, drift=(-0.2, 0, -0.6)), cam("close_up", "maxrich", at=1.4)],
   props=[MIRROR],
   effects=[ct("BEST RULE EVER", word="best", color="#ffd60a", size=6, star=True, dur=1.4, y=0.25, tilt=-4)],
   sfx=[snd("bling", word="best", volume=0.6)], voice=MAXV, hud=9000)

# ======================= 3: DAY 5 =======================
sc("day5", "After five days, fifty thousand dollars, and a little smell.", "main_street",
   [A("maxrich", "idle", "center", facing="camera", look=D5)],
   [cam("medium", "maxrich"), cam("close_up", "maxrich", at=2.0)],
   effects=[fx("day_card", at=0, y=-0.2, text="DAY 5", sub="$50,000", duration=1.5), money_to(50000, word="fifty", dur=0.8),
            fx("stink", word="smell", target="maxrich", level=1, duration=30), ct("smell...", word="smell", color="#7ed957", size=5, dur=1.0, y=0.25)],
   sfx=[snd("whoosh", at=0), snd("cha_ching", word="fifty"), snd("fly", word="smell", volume=0.5)], hud=9000)
DINE = [A("maxrich", "walk", "aisle", look=D5, move=[[3, 9], [3, 3]]), A("customer", "cover_nose", "seat4b", facing=-90),
        A("guests", "cover_nose", count=8)]
sc("resto", "At the restaurant, everyone covered their noses.", "restaurant",
   DINE,
   [cam("wide"), cam("medium", "customer", at=1.4)],
   effects=[stink("maxrich", 1), ct("EWWW!", word="covered", color="#7ed957", size=7, star=True, dur=1.0)],
   sfx=[snd("boing", word="covered", volume=0.6)], hud=50000)
sc("bro", "Bro... have you ever heard of a shower?!", "restaurant",
   [A("maxrich", "idle", "aisle", [0, 0, 1], facing=90, look=D5), A("customer", "disgust", "seat4b", facing="camera"),
    A("guests", "cover_nose", count=8)],
   [cam("close_up", "customer"), cam("over_shoulder", "customer", at=1.6)],
   effects=[stink("maxrich", 1)],
   sfx=[snd("record_scratch", at=0, volume=0.5)], voice=CUSTV, hud=50000)
sc("paid", "Not when I'm getting paid!", "restaurant",
   [A("maxrich", "flex", "aisle", [0, 0, 1], facing="camera", look=D5), A("guests", "cover_nose", count=8)],
   [cam("punch_in", "maxrich")],
   effects=[stink("maxrich", 1), ct("$$$", word="paid", color="#3dff7a", size=7, star=True)],
   sfx=[snd("cha_ching", word="paid")], voice=MAXV, hud=50000)

# ======================= 4: DAY 15 =======================
CAR = {"type": "sports_car", "id": "lambo", "position": "right", "offset": [2, 0, 1], "color": "#ffbe0b", "rotation": -25, "convertible": True}
sc("day15", "After fifteen days, one hundred fifty thousand dollars!", "mansion",
   [A("maxrich", "cheer", "left", facing="camera", look=D15)],
   [cam("low_angle", "maxrich"), cam("orbit", at=1.6)],
   props=[CAR],
   effects=[fx("day_card", at=0, y=-0.2, text="DAY 15", sub="$150,000", duration=1.5), money_to(150000, word="hundred", dur=0.9),
            stink("maxrich", 2), fx("money_rain", word="fifty", duration=2, count=120)],
   sfx=[snd("whoosh", at=0), snd("cha_ching", word="hundred"), snd("coin_pile", word="thousand", volume=0.5)], hud=50000, music="drop")
sc("buys2", "A Lamborghini, a giant mansion, and gold everything!", "mansion",
   [A("maxrich", "point", "left", facing="camera", look=D15)],
   [cam("medium", "maxrich"), cam("drone", "maxrich", at=1.3), cam("close_up", "maxrich", at=2.6)],
   props=[CAR],
   effects=[stink("maxrich", 2), ct("SOLD!", word="lamborghini", color="#ff3b3b", size=7, star=True, dur=0.9),
            ct("SOLD!", word="mansion", color="#ff3b3b", size=7, star=True, dur=0.9),
            ct("GOLD!", word="gold", color="#ffd60a", size=7, star=True, dur=1.0), money_to(120000, word="gold", dur=0.6)],
   sfx=[snd("cha_ching", word="lamborghini"), snd("cha_ching", word="mansion"), snd("bling", word="gold")], hud=150000)
sc("drive", "Everywhere he drove, people ran for their lives.", "main_street",
   [A("maxrich", "cheer", facing="camera", look=D15), A("townsfolk", "scared", count=16, toward=[0, -1])],
   [path([7, 4.5, 26], [6, 4.5, 30], [0, 3, 6], look_to=[0, 3, 12], fov=55), cam("wide", at=2.0)],
   props=[{"type": "sports_car", "id": "lambo", "position": "center", "color": "#ffbe0b", "convertible": True}],
   effects=[fx("drive", at=0, target="lambo", rider="maxrich", duration=4, **{"from": [0, 0, -6], "to": [0, 0, 18]}, seat=[-0.7, 0.5, 0]),
            stink("maxrich", 2), ct("RUN!!", word="ran", color="#ff3b3b", size=7, star=True)],
   sfx=[snd("engine", at=0, volume=0.6), snd("honk", word="people", volume=0.5), snd("whoosh", word="ran")], hud=120000)
sc("scream", "Get him away from here!", "main_street",
   [A("girl", "scared", "front", facing="camera"), A("townsfolk", "run", count=10, toward=[0, -1])],
   [cam("punch_in", "girl")],
   effects=[{"type": "shake", "on_word": "away"}],
   sfx=[snd("airhorn", word="away", volume=0.4)], voice=GIRLV, hud=120000)
sc("laugh", "Ha ha ha, I'm rich! I'm so rich!", "main_street",
   [A("maxrich", "laugh", "center", facing="camera", look=D15), A("townsfolk", "run", count=8, toward=[0, -1])],
   [cam("low_angle", "maxrich"), cam("close_up", "maxrich", at=1.3)],
   effects=[stink("maxrich", 2), fx("money_rain", at=0, duration=3, count=140, wind=3)],
   sfx=[snd("cha_ching", word="rich")], voice={**MAXV, "tag": "[laugh]"}, hud=120000)

# ======================= 5: DAY 30 =======================
sc("day30", "After thirty days, three hundred thousand dollars, and a legendary smell.", "mansion",
   [A("maxrich", "flex", "front", facing="camera", look=D30)],
   [cam("drone", "maxrich"), cam("low_angle", "maxrich", at=1.8), cam("close_up", "maxrich", at=3.2)],
   effects=[fx("day_card", at=0, y=-0.2, text="DAY 30", sub="$300,000", duration=1.5), money_to(300000, word="three", dur=1.0),
            stink("maxrich", 3), ct("LEGENDARY STINK", word="legendary", color="#7ed957", size=6, star=True, dur=1.4, y=0.24)],
   sfx=[snd("whoosh", at=0), snd("cha_ching", word="three"), snd("fly", word="smell", volume=0.6), snd("vine_boom", word="legendary", volume=0.5)],
   hud=120000)
sc("tub", "He even bought a golden bathtub... but never used it.", "golden_bathroom",
   [A("maxrich", "point", "tub", [3.5, 0, 2.5], facing=20, look=D30)],
   [path([4, 9, 10], [2, 8, 7], [-9, 3, -6], fov=50), cam("close_up", "maxrich", at=2.4)],
   effects=[stink("maxrich", 3), ct("NEVER USED", word="never", color="#ff3b3b", size=6, star=True, dur=1.2, y=0.22)],
   sfx=[snd("bling", word="golden"), snd("record_scratch", word="never", volume=0.5)], hud=300000)
sc("warning", "Then his phone flashed a warning.", "golden_bathroom",
   [A("maxrich", "phone", "middle", facing="camera", holding="phone", look=D30)],
   [cam("close_up", "maxrich"), cam("dutch", "maxrich", at=1.2)],
   effects=[stink("maxrich", 3), fx("alert_banner", word="flashed", title="WARNING!", text="SHOWERING WILL|DELETE ALL YOUR MONEY!", duration=3.2),
            {"type": "shake", "on_word": "warning"}],
   sfx=[snd("vibrate", at=0, volume=0.7), snd("alarm", word="flashed", volume=0.6)], hud=300000, music="tension")
sc("what", "What?! No way, that's not fair!", "golden_bathroom",
   [A("maxrich", "shocked", "middle", facing="camera", holding="phone", look=D30)],
   [cam("punch_in", "maxrich")],
   effects=[stink("maxrich", 3), {"type": "shake", "at": 0.05}],
   sfx=[snd("vine_boom", at=0.05, volume=0.7)], voice=MAXV, hud=300000)

# ======================= 6: DIE ENTSCHEIDUNG =======================
sc("decide", "Okay... I really, really need this.", "golden_bathroom",
   [A("maxrich", "sad", "mirror", facing=90, look=D30)],
   [still([-7.0, 6.4, 3.0], [-15.6, 5.2, -1.0], fov=42, drift=(0, 0, -0.5)),
    still([0.5, 5.0, 0.5], [2.5, 3.0, -7.2], fov=40, at=1.3),
    still([3.0, 7.0, -2.0], [9.5, 6.0, -10.5], fov=44, at=2.3)],
   effects=[stink("maxrich", 3)],
   sfx=[snd("heartbeat", at=0, volume=0.5)], voice=MAXV, hud=300000, pause=0.3)
GOLD_SHOWER = A("maxrich", "touch", "shower", facing=180, look=D30)
sc("water", "He turned on the water...", "golden_bathroom",
   [GOLD_SHOWER],
   [path([5.0, 8.5, -1.0], [6.5, 7.8, -3.5], [9.5, 5.0, -10.0], fov=48)],
   effects=[stink("maxrich", 3), fx("shower", word="water", duration=30)],
   sfx=[snd("lever", word="turned"), snd("shower", word="water", volume=0.5)], hud=300000)
sc("gone", "...and his money went right down the drain!", "golden_bathroom",
   [A("maxrich", "shocked", "shower", facing=0, look=D30)],
   [cam("close_up", "maxrich"), cam("punch_in", "maxrich", at=1.6)],
   effects=[fx("shower", at=0, duration=30), money_to(100000, word="money", dur=0.5), money_to(10000, word="down", dur=0.5),
            money_to(0, word="drain", dur=0.4),
            ct("$100,000", word="money", color="#ffd60a", size=6, dur=0.7, y=0.24), ct("$10,000", word="down", color="#ff9f1c", size=6, dur=0.7, y=0.24),
            ct("$0", word="drain", color="#ff3b3b", size=8, star=True, dur=1.2, y=0.24), {"type": "shake", "on_word": "drain"}],
   sfx=[snd("shower", at=0, volume=0.4), snd("slide_down", word="money"), snd("drain", word="down"), snd("vine_boom", word="drain")],
   hud=300000, music="break")
sc("poof", "The Lamborghini, the mansion... all gone!", "mansion",
   [], [cam("wide")],
   props=[CAR],
   effects=[fx("vanish", word="lamborghini", target="lambo", scale=3), fx("vanish", word="mansion", target="villa", scale=13),
            ct("POOF!", word="gone", color="#ffffff", size=7, star=True)],
   sfx=[snd("pop", word="lamborghini"), snd("power_down", word="mansion"), snd("sad_trombone", word="gone", volume=0.6)], hud=0)
sc("clothes", "Even his fancy clothes turned back to cheap ones.", "golden_bathroom",
   [A("maxrich", "shocked", "middle", facing="camera", look=D30), A("max", "sad", "middle", facing="camera")],
   [cam("medium", "max"), cam("close_up", "max", at=1.7)],
   effects=[fx("vanish", word="clothes", target="maxrich", scale=1.6), fx("appear", word="clothes", target="max")],
   sfx=[snd("pop", word="clothes"), snd("sad_trombone", word="cheap", volume=0.5)], hud=0)
sc("nooo", "No no no, not my money! My beautiful money!", "modern_bathroom",
   [A("max", "kneel", "middle", facing="camera")],
   [path([0, 5, 6], [0, 13, 18], [0, 2.5, -2], fov=50, ease="out")],
   effects=[{"type": "shake", "at": 0.1}, {"type": "tears", "target": "max", "at": 0, "duration": 9}],
   sfx=[snd("vine_boom", at=0.05)], voice={**MAXV, "tag": "[crying]"}, hud=0, grade="neutral")

# ======================= 7: TWIST =======================
sc("twist", "Then his phone buzzed one last time.", "modern_bathroom",
   [A("max", "phone", "middle", facing="camera", holding="phone")],
   [cam("close_up", "max"), cam("dutch", "max", at=1.4)],
   effects=[fx("notify", word="buzzed", title="NEW CHALLENGE UNLOCKED!", text="Don't brush your teeth for 100 days!", icon="fire", duration=4.5),
            {"type": "shake", "on_word": "buzzed"}],
   sfx=[snd("vibrate", word="buzzed", volume=0.8), snd("level_up", word="last", volume=0.5)], hud=0, music="tension", grade="neutral")
sc("final", "Wait, wait, wait, what?!", "modern_bathroom",
   [A("max", "shocked", "middle", facing="camera", holding="phone")],
   [cam("punch_in", "max")],
   effects=[fx("notify", at=0, title="NEW CHALLENGE UNLOCKED!", text="Don't brush your teeth for 100 days!", icon="fire", duration=2),
            {"type": "shake", "on_word": "what"}, {"type": "blackout", "on_word": "what", "offset_s": 0.9}],
   sfx=[snd("vine_boom", word="what"), snd("boing", word="what", offset=0.45, volume=0.6), snd("final_hit", word="what", offset=0.9, volume=0.9)],
   voice=MAXV, hud=0, music="silence", grade="neutral", pause=1.3)

LONG = {"hook": 0.15, "read": 0.2, "mirror": 0.15, "paid": 0.15, "laugh": 0.15, "what": 0.2, "gone": 0.2, "nooo": 0.25}
for d in S:
    d.setdefault("pause_after", LONG.get(d["id"], 0.05))
json.dump(ep, open(os.path.join(EP, "episode.json"), "w"), indent=1, ensure_ascii=False)
print("ok", len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter", "(QUICK)" if QUICK else "")
