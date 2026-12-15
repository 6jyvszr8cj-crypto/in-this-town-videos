"""Erzeugt episodes/my-followers-buy-me-everything/episode.json (eigenständige Geschichte)."""
import json, os

EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "my-followers-buy-me-everything")
os.makedirs(EP, exist_ok=True)

# Max: gleiches Gesicht, gleiche Mütze, gleiche Frisur in jeder Szene – nur die Kleidung wechselt
MAX_FACE = {"skin": "#eac086", "hair": "#111111", "hair_style": "cap", "face": "neutral"}
POOR = {**MAX_FACE, "shirt": "#9a9a9a", "pants": "#6b5b4b", "shoes": "#5a4a3a"}
RICH = {**MAX_FACE, "shirt": "#7b2cbf", "pants": "#111111", "shoes": "gold", "accessory": "sunglasses"}
CHAIN = {"chain": "gold"}
NARR = None  # Standardstimme = Erzähler
MAXV = {"name": "am_puck", "speed_factor": 1.0}
MOMV = {"name": "af_heart", "speed_factor": 0.95}

ep = {
  "id": "my-followers-buy-me-everything",
  "title": "In This Town, My Followers Buy Me Everything",
  "premise": "Standalone: every new follower pays Max $100. He gets rich and famous, loses everything when everyone unfollows - until his mom's video of him crying goes viral.",
  "duration": {"min": 62, "max": 72.5},
  "voice": {"name": "am_michael", "speed": 1.1, "lang": "en-us", "pace": "fast", "max_speed": 1.3},
  "music": {"track": "synth:fun", "volume": 0.42},
  "caption_keywords": ["broke", "follower", "followers", "hundred", "thousand", "million", "dollars", "clothing", "store", "designer",
                        "golden", "sneakers", "sunglasses", "him", "videos", "viral", "lamborghini", "mansion", "chains", "pool",
                        "furniture", "selfies", "never", "unfollowed", "gone", "cheap", "alone", "one", "liked", "mom", "boy", "crying", "thanks"],
  "end_card": {"text": "THANKS, MOM.", "duration": 1.3, "mode": "freeze"},
  "cast": [
    {"id": "max", "name": "Max", "role": "hero", "look": POOR},
    {"id": "maxrich", "name": "Max", "role": "hero", "look": RICH},
    {"id": "mom", "name": "Mom", "role": "mom", "look": {"skin": "#eac086", "shirt": "#ff8fab", "pants": "#5e548e", "hair_style": "ponytail", "hair": "#4a2c17", "face": "happy"}},
    {"id": "fan", "name": "Fan", "role": "kid", "look": {"shirt": "#00bbf9", "pants": "#3d405b", "hair_style": "spiky", "hair": "#c68b59", "face": "happy"}},
    {"id": "townsfolk", "role": "crowd", "look": {}},
  ],
  "scenes": [],
}
S = ep["scenes"]


def sc(id, narration, setting, chars, shots, effects=None, sfx=None, voice=None, music=None, props=None, grade=None, tod="day", hud=None, pause=None):
    d = {"id": id, "narration": narration, "setting": setting, "time_of_day": tod, "characters": chars, "shots": shots}
    eff = list(effects or [])
    if hud is not None:  # Follower-/Geld-Anzeige: Stand zu Szenenbeginn
        eff.insert(0, {"type": "hud", "at": 0, "followers": hud})
    for k, v in (("voice", voice), ("effects", eff), ("sfx", sfx), ("music", music), ("props", props), ("grade", grade)):
        if v:
            d[k] = v
    if pause is not None:
        d["pause_after"] = pause
    S.append(d)


def hud_to(n, word=None, at=None, dur=0.9, offset=0):
    e = {"type": "hud", "followers_to": n, "duration": dur}
    if word: e["on_word"] = word
    else: e["at"] = at or 0
    if offset: e["offset_s"] = offset
    return e


def notify(title, text="", icon="follow", word=None, at=None, **kw):
    e = {"type": "notify", "title": title, "text": text, "icon": icon, **kw}
    if word: e["on_word"] = word
    else: e["at"] = at or 0
    return e


def ct(text, word=None, at=None, y=0.35, color="#ffd60a", size=6, star=False, dur=1.2, **kw):
    e = {"type": "comic_text", "text": text, "screen": [kw.pop("x", 0), y], "color": color, "size": size, "duration": dur, **kw}
    if star: e["star"] = True
    if word: e["on_word"] = word
    else: e["at"] = at or 0
    return e


# ---------- 1 HOOK ----------
sc("broke", "Bro... I'm literally broke.", "main_street",
   [{"id": "max", "action": "phone", "holding": "phone", "facing": "camera"}],
   [{"camera": "punch_in", "focus": "max"}],
   effects=[ct("$0", at=0.05, color="#ff3b3b", size=7, star=True, dur=1.0, tilt=-6)],
   sfx=[{"name": "record_scratch", "at": 0}, {"name": "sad_trombone", "on_word": "broke", "volume": 0.6}],
   voice=MAXV, hud=0, music="break")
sc("ding", "Then... ding! One new follower.", "main_street",
   [{"id": "max", "action": "phone", "holding": "phone", "facing": "camera"}],
   [{"camera": "close_up", "focus": "max"}],
   effects=[notify("New follower!", "@user48213 started following you", "follow", word="ding"),
            hud_to(1, word="ding", dur=0.4),
            notify("+$100!", "Deposit received", "money", word="follower", y=0.1)],
   sfx=[{"name": "blip", "on_word": "ding"}, {"name": "cha_ching", "on_word": "follower"}], hud=0, music="build")
sc("shock", "Wait. A hundred dollars?!", "main_street",
   [{"id": "max", "action": "shocked", "holding": "phone", "facing": "camera"}],
   [{"camera": "low_angle", "focus": "max"}],
   effects=[ct("+$100", word="hundred", color="#3dff7a", size=6, star=True), {"type": "shake", "on_word": "dollars"}],
   sfx=[{"name": "vine_boom", "on_word": "hundred"}], voice=MAXV, hud=1)
sc("rule", "In this town, every follower gives you a hundred dollars!", "main_street",
   [{"id": "max", "action": "cheer", "holding": "phone", "position": "front", "facing": "camera"}, {"id": "townsfolk", "action": "walk", "count": 12}],
   [{"camera": "drone", "focus": "max"}],
   effects=[ct("1 FOLLOWER = $100", word="every", y=0.3, size=8, dur=2.2, tilt=-3)],
   sfx=[{"name": "whoosh", "at": 0}, {"name": "airhorn", "on_word": "dollars", "volume": 0.6}], hud=1, music="drop")
# ---------- 2 DAS ERSTE GELD ----------
sc("ten", "Ten followers. One thousand dollars.", "main_street",
   [{"id": "max", "action": "jump", "holding": "phone", "facing": "camera"}],
   [{"camera": "medium", "focus": "max"}],
   effects=[hud_to(10, word="ten", dur=0.7), notify("+9 new followers", "", "follow", word="ten", count=4, interval=0.12, duration=1.2),
            {"type": "money_rain", "on_word": "thousand", "duration": 2, "count": 60}],
   sfx=[{"name": "blip", "on_word": "ten"}, {"name": "cha_ching", "on_word": "thousand"}], hud=1)
sc("store", "So Max ran straight into the clothing store.", "boutique",
   [{"id": "max", "action": "run", "position": "center", "facing": "camera"}],
   [{"camera": "tracking", "focus": "max"}],
   effects=[ct("SHOPPING TIME", word="store", y=0.32, color="#ff006e", size=7)],
   sfx=[{"name": "whoosh", "at": 0.1}, {"name": "bling", "on_word": "store"}], hud=10)
sc("buys", "Designer clothes. Golden sneakers. Sunglasses.", "boutique",
   [{"id": "max", "action": "idle", "facing": "camera"}, {"id": "maxrich", "action": "flex", "facing": "camera", "position": "center"}],
   [{"camera": "medium", "focus": "maxrich"}, {"camera": "low_angle", "focus": "maxrich"}, {"camera": "close_up", "focus": "maxrich"}],
   effects=[{"type": "vanish", "target": "max", "on_word": "designer", "scale": 1.6},
            {"type": "appear", "target": "maxrich", "on_word": "designer"},
            ct("DRIP", word="clothes", color="#4cc9f0", size=6, star=True, dur=0.9),
            ct("GOLD", word="golden", color="#ffd60a", size=6, star=True, dur=0.9),
            ct("SHADES", word="sunglasses", color="#ff006e", size=6, star=True, dur=0.9)],
   sfx=[{"name": "pop", "on_word": "designer"}, {"name": "cha_ching", "on_word": "clothes"}, {"name": "bling", "on_word": "golden"}, {"name": "cha_ching", "on_word": "sunglasses"}],
   hud=10)
sc("him", "Okay... I'm actually him.", "boutique",
   [{"id": "maxrich", "action": "rizz", "facing": "camera"}],
   [{"camera": "orbit", "focus": "maxrich"}],
   effects=[ct("HIM.", word="him", color="#ffd60a", size=7, star=True)],
   sfx=[{"name": "bling", "on_word": "him"}, {"name": "bass_drop", "on_word": "him", "volume": 0.6}], voice=MAXV, hud=10)
# ---------- 3 REICH WERDEN ----------
sc("videos", "So he made ridiculous videos all over town.", "main_street",
   [{"id": "maxrich", "action": "dance", "facing": "camera", "position": "center"}, {"id": "fan", "action": "phone", "holding": "phone", "position": "front_right", "facing": "maxrich"},
    {"id": "townsfolk", "action": "laugh", "count": 10}],
   [{"camera": "dutch", "focus": "maxrich"}],
   effects=[ct("#RIDICULOUS", word="ridiculous", color="#4cc9f0", size=7)],
   sfx=[{"name": "boing", "on_word": "ridiculous"}, {"name": "pop", "on_word": "videos"}], hud=10, music="drop")
sc("hundred", "A hundred followers! Ten thousand dollars!", "park",
   [{"id": "maxrich", "action": "six_seven", "facing": "camera"}],
   [{"camera": "punch_in", "focus": "maxrich"}],
   effects=[hud_to(100, word="hundred"), notify("+90 new followers", "", "follow", word="hundred", count=5, interval=0.1, duration=1.2),
            {"type": "money_rain", "on_word": "ten", "duration": 2.5, "count": 90}],
   sfx=[{"name": "cha_ching", "on_word": "ten"}], hud=10)
sc("thousand", "A thousand! A hundred grand!", "town_square",
   [{"id": "maxrich", "action": "flex", "facing": "camera"}, {"id": "townsfolk", "action": "cheer", "count": 10}],
   [{"camera": "low_angle", "focus": "maxrich"}],
   effects=[hud_to(1000, word="thousand"), {"type": "money_rain", "on_word": "grand", "duration": 2.5, "count": 140}],
   sfx=[{"name": "cha_ching", "on_word": "thousand"}, {"name": "coin_pile", "on_word": "grand", "volume": 0.6}], hud=100)
sc("million", "Ten thousand! ONE MILLION DOLLARS!", "main_street",
   [{"id": "maxrich", "action": "cheer", "facing": "camera"}, {"id": "townsfolk", "action": "shocked", "count": 14}],
   [{"camera": "dolly_out", "focus": "maxrich"}],
   effects=[hud_to(10000, word="ten"), {"type": "money_rain", "on_word": "million", "duration": 3, "count": 260, "wind": 3},
            ct("$1,000,000", word="million", y=0.3, color="#3dff7a", size=8, star=True, dur=1.4), {"type": "shake", "on_word": "million"}],
   sfx=[{"name": "airhorn", "on_word": "million"}, {"name": "cha_ching", "on_word": "million", "offset_s": 0.1}], hud=1000)
sc("lambo", "He bought a Lamborghini.", "mansion",
   [{"id": "maxrich", "action": "point", "position": "left", "facing": "camera"}],
   [{"camera": "orbit"}],
   props=[{"type": "sports_car", "position": "right", "offset": [2, 0, 1], "color": "#ffbe0b", "rotation": -25, "convertible": True}],
   effects=[ct("SOLD!", word="lamborghini", color="#ff3b3b", size=7, star=True)],
   sfx=[{"name": "car_horn", "at": 0.15}, {"name": "cha_ching", "on_word": "lamborghini"}], hud=10000)
sc("mansion", "A huge mansion.", "mansion",
   [{"id": "maxrich", "action": "cheer", "position": "front", "facing": "camera"}],
   [{"camera": "drone", "focus": "maxrich"}],
   effects=[ct("SOLD!", word="mansion", color="#ff3b3b", size=7, star=True)],
   sfx=[{"name": "cha_ching", "on_word": "mansion"}, {"name": "vine_boom", "on_word": "huge", "volume": 0.5}], hud=10000)
sc("chains", "Golden chains.", "mansion",
   [{"id": "maxrich", "action": "flex", "facing": "camera", "look": CHAIN}],
   [{"camera": "close_up", "focus": "maxrich"}],
   effects=[ct("BLING", word="chains", color="#ffd60a", size=6, star=True)],
   sfx=[{"name": "bling", "on_word": "golden"}], hud=10000)
sc("pool", "A private pool.", "mansion",
   [{"id": "maxrich", "action": "jump", "position": "far_left", "offset": [-8, 0, -4.5], "facing": "camera", "look": CHAIN}],
   [{"camera": "path", "from": [-6, 6, 10], "to": [-8, 5, 7], "look": [-15, 1.5, -6], "fov": 52}],
   effects=[ct("SPLASH!", word="pool", color="#4cc9f0", size=6, star=True)],
   sfx=[{"name": "boing", "on_word": "private"}, {"name": "whoosh", "on_word": "pool"}], hud=10000)
sc("sofa", "And a sofa too expensive to sit on.", "mansion_interior",
   [{"id": "maxrich", "action": "shocked", "facing": "camera", "look": CHAIN}],
   [{"camera": "medium", "focus": "maxrich"}],
   effects=[ct("$500,000 SOFA", word="sofa", y=0.32, color="#ffd60a", size=7, dur=1.6), ct("DON'T SIT!", word="sit", y=0.12, color="#ff3b3b", size=5, star=True, dur=0.9)],
   sfx=[{"name": "record_scratch", "on_word": "sit"}], hud=10000)
sc("famous", "Soon, the whole town knew his name.", "main_street",
   [{"id": "maxrich", "action": "wave", "position": "front", "facing": "camera", "look": CHAIN}, {"id": "townsfolk", "action": "point", "count": 16}],
   [{"camera": "wide"}],
   effects=[ct("IT'S MAX!!", word="name", y=0.32, color="#ff006e", size=7, star=True)],
   sfx=[{"name": "airhorn", "on_word": "name", "volume": 0.5}], hud=10000)
# ---------- 4 RUHM ----------
sc("drive", "Max cruised through town in his new car...", "main_street",
   [{"id": "maxrich", "action": "cheer", "facing": "camera", "look": CHAIN}],
   [{"camera": "tracking", "focus": "maxrich"}],
   props=[{"type": "sports_car", "id": "lambo", "position": "center", "color": "#ffbe0b", "convertible": True}],
   effects=[{"type": "drive", "target": "lambo", "rider": "maxrich", "at": 0, "duration": 4, "from": [0, 0, -46], "to": [0, 0, -2], "seat": [-0.7, 0.5, 0]}],
   sfx=[{"name": "car_horn", "at": 0.3}, {"name": "whoosh", "at": 0.6}], hud=10000)
sc("selfies", "...while crowds chased him for selfies!", "main_street",
   [{"id": "maxrich", "action": "wave", "facing": "camera", "look": CHAIN}, {"id": "townsfolk", "action": "run", "count": 18, "holding": "phone", "toward": [0, 1]}],
   [{"camera": "path", "from": [7, 4.5, 26], "to": [6, 4.5, 30], "look": [0, 3, 6], "look_to": [0, 3, 12], "fov": 55}],
   props=[{"type": "sports_car", "id": "lambo", "position": "center", "color": "#ffbe0b", "convertible": True}],
   effects=[{"type": "drive", "target": "lambo", "rider": "maxrich", "at": 0, "duration": 3.5, "from": [0, 0, -4], "to": [0, 0, 18], "seat": [-0.7, 0.5, 0]},
            ct("SELFIE PLS!!", word="selfies", y=0.32, color="#4cc9f0", size=6, star=True)],
   sfx=[{"name": "honk", "at": 0.2}, {"name": "pop", "on_word": "selfies"}], hud=10000)
sc("notif", "Then: one hundred thousand new followers!", "main_street",
   [{"id": "maxrich", "action": "phone", "holding": "phone", "facing": "camera", "look": CHAIN}],
   [{"camera": "close_up", "focus": "maxrich"}],
   effects=[notify("100,000 NEW FOLLOWERS!", "You're trending #1", "fire", word="hundred", duration=2.2),
            hud_to(100000, word="thousand", dur=1.1), {"type": "money_rain", "on_word": "followers", "duration": 2.5, "count": 200}],
   sfx=[{"name": "blip", "on_word": "hundred"}, {"name": "cha_ching", "on_word": "followers"}], hud=10000)
sc("never", "I'M NEVER GOING BROKE AGAIN!", "main_street",
   [{"id": "maxrich", "action": "cheer", "facing": "camera", "look": CHAIN}, {"id": "townsfolk", "action": "cheer", "count": 14}],
   [{"camera": "low_angle", "focus": "maxrich"}],
   effects=[{"type": "money_rain", "at": 0, "duration": 3, "count": 260, "wind": 4}, {"type": "shake", "on_word": "never"},
            ct("$10,000,000", word="broke", y=0.32, color="#3dff7a", size=8, star=True)],
   sfx=[{"name": "airhorn", "on_word": "never"}], voice={**MAXV, "speed_factor": 1.05}, hud=100000, music="drop")
# ---------- 5 KATASTROPHE ----------
sc("vibrate", "Then his phone started vibrating like crazy.", "main_street",
   [{"id": "maxrich", "action": "phone", "holding": "phone", "facing": "camera", "look": CHAIN}],
   [{"camera": "dutch", "focus": "maxrich"}],
   effects=[{"type": "shake", "on_word": "vibrating"}, {"type": "shake", "on_word": "crazy"},
            notify("UNFOLLOWED", "@user48213 unfollowed you", "unfollow", word="vibrating", duration=1.0)],
   sfx=[{"name": "buzz", "on_word": "phone"}, {"name": "alarm", "on_word": "crazy", "volume": 0.5}], hud=100000, music="tension")
sc("unfollowed", "Unfollowed. Unfollowed. Unfollowed!", "main_street",
   [{"id": "maxrich", "action": "shocked", "holding": "phone", "facing": "camera", "look": CHAIN}],
   [{"camera": "punch_in", "focus": "maxrich"}],
   effects=[notify("UNFOLLOWED", "", "unfollow", at=0, count=14, interval=0.13, duration=2.6), hud_to(60000, at=0, dur=2.4)],
   sfx=[{"name": "blip", "on_word": "unfollowed"}, {"name": "blip", "on_word": "unfollowed", "nth": 2}, {"name": "blip", "on_word": "unfollowed", "nth": 3}],
   hud=100000)
sc("dropping", "Ten million... five million... a hundred thousand... ZERO!", "main_street",
   [{"id": "maxrich", "action": "shocked", "holding": "phone", "facing": "camera", "look": CHAIN}],
   [{"camera": "close_up", "focus": "maxrich"}],
   effects=[hud_to(50000, word="five", dur=0.5), hud_to(1000, word="hundred", dur=0.5), hud_to(0, word="zero", dur=0.4),
            ct("$0", word="zero", y=0.3, color="#ff3b3b", size=8, star=True), {"type": "shake", "on_word": "zero"}],
   sfx=[{"name": "slide_down", "on_word": "five"}, {"name": "power_down", "on_word": "hundred"}, {"name": "vine_boom", "on_word": "zero"}],
   hud=60000, music="break")
sc("lambogone", "The Lamborghini? Gone.", "main_street",
   [{"id": "maxrich", "action": "shocked", "position": "left", "facing": "camera", "look": CHAIN}],
   [{"camera": "medium"}],
   props=[{"type": "sports_car", "id": "lambo", "position": "right", "offset": [1, 0, 0], "color": "#ffbe0b", "rotation": -20, "convertible": True}],
   effects=[{"type": "vanish", "target": "lambo", "on_word": "gone", "scale": 3}, ct("POOF!", word="gone", y=0.32, color="#ffffff", size=6, star=True)],
   sfx=[{"name": "pop", "on_word": "gone"}, {"name": "sad_trombone", "on_word": "gone", "offset_s": 0.2, "volume": 0.5}], hud=0)
sc("mansiongone", "The mansion? Gone.", "mansion",
   [], [{"camera": "wide"}],
   effects=[{"type": "disintegrate", "on_word": "gone", "duration": 1.3}],
   sfx=[{"name": "power_down", "on_word": "gone"}], hud=0)
sc("clothesgone", "His fancy clothes? Back to cheap.", "main_street",
   [{"id": "maxrich", "action": "shocked", "facing": "camera", "look": CHAIN}, {"id": "max", "action": "sad", "facing": "camera", "position": "center"}],
   [{"camera": "medium", "focus": "max"}],
   effects=[{"type": "vanish", "target": "maxrich", "on_word": "back", "scale": 1.6}, {"type": "appear", "target": "max", "on_word": "back"}],
   sfx=[{"name": "pop", "on_word": "back"}, {"name": "sad_trombone", "on_word": "cheap", "volume": 0.7}], hud=0)
sc("alone", "Max stood alone in the empty street.", "main_street",
   [{"id": "max", "action": "sad", "facing": "camera"}],
   [{"camera": "path", "from": [0, 30, 40], "to": [0, 24, 30], "look": [0, 1, 0], "fov": 45}],
   sfx=[{"name": "whoosh", "at": 0.1, "volume": 0.5}], hud=0, grade="cool")
sc("nooo", "NOOO! MY FOLLOWERS!", "main_street",
   [{"id": "max", "action": "kneel", "facing": "camera"}],
   [{"camera": "path", "from": [0, 4, 9], "to": [0, 16, 26], "look": [0, 2.5, 0], "fov": 50, "ease": "out"}],
   voice={**MAXV, "phonemes": "nˈoʊoʊoʊ! maɪ fˈɑːloʊɚz!", "speed_factor": 0.95},
   effects=[{"type": "shake", "at": 0.1}],
   sfx=[{"name": "vine_boom", "at": 0.05}], hud=0, grade="cool")
# ---------- 6 DIE WENDUNG ----------
sc("onefollower", "Wait. Exactly one follower left.", "main_street",
   [{"id": "max", "action": "phone", "holding": "phone", "facing": "camera"}],
   [{"camera": "close_up", "focus": "max"}, {"camera": "punch_in", "focus": "max"}],
   effects=[{"type": "hud", "on_word": "one", "followers": 1}, ct("1", word="one", y=0.3, color="#ffd60a", size=8, star=True)],
   sfx=[{"name": "blip", "on_word": "one"}], hud=0, music="tension")
sc("liked", "Your last follower liked your video.", "main_street",
   [{"id": "max", "action": "shocked", "holding": "phone", "facing": "camera"}],
   [{"camera": "close_up", "focus": "max"}],
   effects=[notify("Your last follower", "liked your video", "heart", at=0.05, duration=2.4)],
   sfx=[{"name": "blip", "at": 0.05}], hud=1)
sc("profile", "He tapped the profile picture... it was his MOM!", "house_interior",
   [{"id": "mom", "action": "wave", "holding": "phone", "facing": "camera"}],
   [{"camera": "close_up", "focus": "mom"}],
   effects=[{"type": "profile", "at": 0, "name": "@MaxsMom", "text": "1 following", "button": "Follows you", "duration": 30},
            ct("MOM?!", word="mom", y=-0.05, color="#ff006e", size=7, star=True, dur=1.4), {"type": "shake", "on_word": "mom"}],
   sfx=[{"name": "blip", "on_word": "tapped"}, {"name": "vine_boom", "on_word": "mom"}], music="reveal")
sc("comment", "That's my boy!", "house_interior",
   [{"id": "mom", "action": "laugh", "holding": "phone", "facing": "camera"}],
   [{"camera": "medium", "focus": "mom"}],
   effects=[notify("MaxsMom commented:", "That's my boy", "comment", at=0, duration=2.2)],
   sfx=[{"name": "blip", "at": 0}, {"name": "bling", "on_word": "boy", "volume": 0.6}], voice=MOMV)
sc("cry", "And Max started crying. REALLY crying.", "main_street",
   [{"id": "max", "action": "cry", "facing": "camera"}],
   [{"camera": "close_up", "focus": "max"}, {"camera": "punch_in", "focus": "max"}],
   effects=[{"type": "tears", "target": "max", "at": 0, "duration": 9}, ct("WAAAH", word="really", y=0.32, color="#4cc9f0", size=6, star=True)],
   sfx=[{"name": "sad_trombone", "on_word": "crying"}], hud=1, music="break")
# ---------- 7 ENDE ----------
sc("upload", "So Mom filmed it... and posted it.", "main_street",
   [{"id": "max", "action": "cry", "position": "left", "facing": "camera"}, {"id": "mom", "action": "phone", "holding": "phone", "position": "right", "facing": "max"}],
   [{"camera": "medium"}],
   effects=[{"type": "tears", "target": "max", "at": 0, "duration": 9},
            notify("MaxsMom posted a video", "\"my boy crying lol\"", "upload", word="posted", duration=1.8)],
   sfx=[{"name": "blip", "on_word": "filmed"}, {"name": "pop", "on_word": "posted"}], hud=1, music="build")
sc("viral", "It went completely viral.", "main_street",
   [{"id": "max", "action": "cry", "facing": "camera"}, {"id": "townsfolk", "action": "laugh", "count": 14, "holding": "phone"}],
   [{"camera": "drone", "focus": "max"}],
   effects=[{"type": "tears", "target": "max", "at": 0, "duration": 9},
            notify("New follower!", "", "follow", word="completely", count=12, interval=0.08, duration=1.8),
            hud_to(250000, word="completely", dur=1.4), ct("VIRAL", word="viral", y=0.32, color="#ff006e", size=8, star=True)],
   sfx=[{"name": "whoosh", "at": 0}, {"name": "airhorn", "on_word": "viral", "volume": 0.6}], hud=1, music="drop")
sc("onemillion", "One MILLION new followers!", "main_street",
   [{"id": "max", "action": "shocked", "holding": "phone", "facing": "camera"}],
   [{"camera": "low_angle", "focus": "max"}],
   effects=[notify("1,000,000 NEW FOLLOWERS!", "", "fire", word="million", duration=2.4),
            hud_to(1000000, word="million", dur=1.0), {"type": "money_rain", "on_word": "million", "duration": 3, "count": 320, "wind": 3},
            {"type": "shake", "on_word": "million"}],
   sfx=[{"name": "airhorn", "on_word": "million"}, {"name": "cha_ching", "on_word": "followers"}], hud=250000)
sc("bank", "His bank account: one hundred million dollars.", "main_street",
   [{"id": "max", "action": "jump", "holding": "phone", "facing": "camera"}],
   [{"camera": "dolly_out", "focus": "max"}],
   effects=[ct("$100,000,000", word="hundred", y=0.3, color="#3dff7a", size=8, star=True, dur=2.0), {"type": "money_rain", "at": 0, "duration": 3, "count": 260}],
   sfx=[{"name": "cha_ching", "on_word": "hundred"}, {"name": "coin_pile", "on_word": "dollars", "volume": 0.7}], hud=1000000)
sc("thanks", "...Thanks, Mom.", "main_street",
   [{"id": "max", "action": "idle", "holding": "phone", "facing": "camera"}],
   [{"camera": "punch_in", "focus": "max"}],
   effects=[{"type": "freeze", "on_word": "mom", "offset_s": 0.35}],
   sfx=[{"name": "vine_boom", "on_word": "mom", "offset_s": 0.35}, {"name": "boing", "on_word": "mom", "offset_s": 0.55, "volume": 0.6}],
   voice={**MAXV, "speed_factor": 0.85}, hud=1000000, music="silence")

LONG = {"never": 0.3, "dropping": 0.3, "nooo": 0.35, "liked": 0.3, "cry": 0.2, "bank": 0.25}
for d in S:
    d.setdefault("pause_after", LONG.get(d["id"], 0.06))
json.dump(ep, open(os.path.join(EP, "episode.json"), "w"), indent=2, ensure_ascii=False)
print(len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter")
