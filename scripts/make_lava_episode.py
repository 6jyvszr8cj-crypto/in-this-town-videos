"""Erzeugt episodes/the-floor-is-lava/episode.json (eigenständige, spannende Geschichte für Jung und Alt).

Idee: In dieser Stadt wird jeden Tag um genau 15 Uhr der Boden zu Lava. Alle klettern rechtzeitig nach oben – nur Max
schaut aufs Handy und vergisst die Zeit. Er rettet sich über Bank, Autodach und Brunnen, holt dabei einen kleinen Hund
aus der Lava – und der Hund spricht am Ende mit tiefer Stimme: "Same time tomorrow?" Die Uhr springt zurück auf 14:59.
"""
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from pipeline.voice_presets import H_STORY_VOICE, H_STORYTELLER, H_MAX, H_FRIEND, H_MANAGER, KOKORO_ONLY

QUICK = os.environ.get("QUICK") == "1"
V = KOKORO_ONLY if QUICK else (lambda p: p)
EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "the-floor-is-lava")
os.makedirs(EP, exist_ok=True)

MAXL = {"skin": "#eac086", "hair": "#4a2c17", "hair_style": "messy", "shirt": "#ff7b00", "jacket": "#2b2d42", "pants": "#3d405b",
        "shoes": "#ffffff", "sole": "#4cc9f0", "accessory": "none", "face": "neutral", "backpack": "#e63946"}
LEO = {"skin": "#8d5524", "hair": "#1b1b1b", "hair_style": "cap", "shirt": "#3a86ff", "pants": "#1d3557", "shoes": "#ffbe0b",
       "accessory": "none", "face": "happy"}
LILY = {"skin": "#f1c27d", "hair": "#f4d35e", "hair_style": "ponytail", "shirt": "#ff8fab", "pants": "#5e60ce", "shoes": "#ffffff",
        "accessory": "none", "face": "happy"}

NARR, MAXV, LEOV = V(H_STORYTELLER), V(H_MAX), V(H_FRIEND)
DOGV = {**V(H_MANAGER), "fx": "deep"}

EMO = {"hook": "mysterious", "rules": "suspense", "phone": "funny", "leo": "scared", "alarm": "scared", "run": "excited",
       "bubble": "scared", "phew": "frustrated", "bark": "suspense", "coming": "excited", "hop": "excited", "grab": "excited",
       "rising": "scared", "drain": "surprised", "cheer": "excited", "legend": "excited", "hug": "warm", "glow": "mysterious",
       "dog": "mysterious", "final": "suspense"}

ep = {
  "id": "the-floor-is-lava",
  "title": "In This Town, Every Day At 3 PM The Floor Turns Into Lava",
  "premise": "Standalone adventure for all ages: every day at 3 PM the floor turns into lava. Max forgets the time, escapes over a bench, a car roof and the fountain, rescues a little dog from the lava - and the dog speaks: same time tomorrow?",
  "duration": {"min": 65, "max": 100},
  "voice": V(H_STORY_VOICE),
  "captions": {"max_words": 1},
  "music": {"track": "synth:fun", "volume": 0.36},
  "caption_keywords": ["three", "lava", "bench", "car", "fountain", "dog", "legend", "jumped", "safe", "tomorrow"],
  "caption_keywords_red": ["lava", "forgot", "seconds", "rising", "five", "four", "three...", "red", "glow", "fifty-nine"],
  "cast": [
    {"id": "max", "name": "Max", "role": "hero", "look": MAXL},
    {"id": "max2", "name": "Max", "role": "hero", "look": MAXL},
    {"id": "leo", "name": "Leo", "role": "friend", "look": LEO},
    {"id": "lily", "name": "Lily", "role": "friend", "look": LILY},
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
LAVA = lambda at=0, word=None, rise=0.01, level=0.5, **kw: fx("lava", word, at, rise=rise, lava_level=level, duration=30, **kw)

# Requisiten der Straße (Höhen: Bank-Sitz 1.25, Autodach 3.45, Brunnenrand 1.2)
BENCH = {"type": "bench", "id": "bench", "position": "center", "offset": [-4.5, 0, 3]}
CAR = {"type": "car", "id": "car", "position": "center", "offset": [4.5, 0, -2], "color": "#3a86ff"}
FOUNT = {"type": "fountain", "id": "fountain", "position": "center", "offset": [0, 0, -13]}
DOG = {"type": "dog", "id": "dog", "position": "center", "offset": [2.6, 1.2, -8.6], "rotation": 40, "scale": 0.55}
STREET = [BENCH, CAR, FOUNT]
ON_BENCH = [-4.5, 1.25, 3.2]
ON_CAR = [4.1, 3.45, -2]
ON_FOUNT = [0.6, 1.2, -8.2]

# ======================= 1: DIE REGEL =======================
sc("hook", "In this town, every single day at exactly three P.M.... the floor turns into lava.", "main_street",
   [A("max", "idle", "center", offset=[0, 0, 6], facing=0), A("townsfolk", "walk", count=8)],
   [path([0, 16, 34], [0, 7, 16], [0, 2, -10], look_to=[0, 3.6, 6], fov=52, fov_to=46)],
   props=STREET,
   effects=[AMB("leaves", 50), fx("day_card", "three", text="3:00 PM", sub="EVERY DAY", color="#ff6a1f", duration=1.5, y=0.25),
            LAVA(word="lava.", rise=0.9), fx("flash", "lava.", color="#ff6a1f", duration=0.4), {"type": "shake", "on_word": "lava."}],
   sfx=[snd("clock_tick", word="three", volume=0.5), snd("rumble", word="lava.", volume=0.8), snd("vine_boom", word="lava.", volume=0.6)],
   music="intro")
sc("rules", "Everyone knows the rules. At two fifty-nine, the whole town climbs onto something high.", "main_street",
   [A("leo", "jump", "center", offset=ON_CAR, facing=-20), A("lily", "idle", "center", offset=[-3.6, 1.25, 3.2], facing=20),
    A("townsfolk", "walk", count=6)],
   [path([0, 7, 22], [0, 6, 18], [0, 2.4, 0], fov=50), path([-1, 4.6, 12], [-0.6, 4.6, 10.6], [3.6, 4.6, -2], fov=48, at=2.6)],
   props=STREET,
   effects=[AMB("leaves", 50), fx("day_card", "fifty-nine,", text="2:59 PM", sub="CLIMB!", color="#ffd60a", duration=1.3, y=0.25)],
   sfx=[snd("clock_tick", word="fifty-nine,", volume=0.5), snd("whoosh", word="climbs", volume=0.4)], music="build")
sc("phone", "But today, Max was so busy watching videos on his phone... that he completely forgot the time.", "main_street",
   [{"id": "max", "action": "phone", "position": "center", "move": [[0, 3], [0, 7.5]]}],
   [path([0, 5.4, 18], [0, 5.2, 16.5], [0, 4.2, 5], fov=48)],
   props=STREET,
   effects=[AMB("leaves", 40), ct("FORGOT THE TIME", word="forgot", color="#ff3b4f", size=5, y=0.55, dur=1.4)],
   sfx=[snd("blip", word="phone...", volume=0.4), snd("record_scratch", word="forgot", volume=0.5)])
sc("leo", "Max! It's two fifty-nine! Get off the ground, right now!", "main_street",
   [A("leo", "point", "center", offset=ON_CAR, facing=0)],
   [path([3, 5.2, 9], [3.4, 5.4, 8], [4.1, 5.8, -2], fov=48)],
   props=STREET, voice=LEOV)
sc("alarm", "The town alarm began to ring. Ten seconds left.", "main_street",
   [A("max", "shocked", "center", offset=[0, 0, 6], facing=0)],
   [path([0, 5, 15], [0, 4.8, 13.6], [0, 4, 6], fov=48), path([0, 9, 22], [0, 7, 18], [0, 3.4, 4], fov=50, at=1.8)],
   props=STREET,
   effects=[fx("alert_banner", "alarm", title="⚠ WARNING ⚠", text="THE FLOOR IS LAVA|IN 10 SECONDS", duration=3.2),
            fx("flicker", word="alarm", duration=30, strength=0.35)],
   sfx=[snd("alarm", word="alarm", volume=0.6), snd("heartbeat", word="Ten", volume=0.6)], grade="drama", music="tension")

# ======================= 2: FLUCHT =======================
sc("run", "Max ran as fast as he could and jumped onto a bench...", "main_street",
   [{"id": "max", "action": "run", "position": "center", "move": [[2, 8], [-4.2, 4]], "look": {"face": "shocked"}}],
   [path([4, 4.2, 15], [2.4, 4.2, 13.4], [-2, 2.6, 4], fov=50)],
   props=STREET,
   effects=[AMB("dust", 40), fx("flicker", at=0, duration=30, strength=0.35)],
   sfx=[snd("whoosh", word="ran", volume=0.6), snd("whoosh", word="jumped", volume=0.6)], grade="drama", music="drop")
sc("bubble", "...just as the lava came bubbling up out of the ground!", "main_street",
   [A("max", "scared", "center", offset=ON_BENCH, facing=20)],
   [path([-1, 4.6, 14], [-1.6, 5.4, 12], [-4.2, 2.6, 2], fov=50), path([0, 14, 20], [0, 13, 17], [-2, 0, 0], fov=55, at=2.0)],
   props=STREET,
   effects=[LAVA(rise=2.2), AMB("embers", 80), {"type": "shake", "at": 0.1}],
   sfx=[snd("rumble", at=0, volume=0.9), snd("explosion", word="bubbling", volume=0.4)], grade="crimson")
sc("phew", "Phew... okay. That was way too close.", "main_street",
   [A("max", "idle", "center", offset=ON_BENCH, facing=0)],
   [path([-4.4, 6.4, 11], [-4.4, 6.2, 9.8], [-4.5, 5.6, 3.2], fov=46)],
   props=STREET,
   effects=[LAVA(), AMB("embers", 70)],
   voice={**MAXV, "tag": "[sigh]"}, grade="crimson")
sc("bark", "But then, Max heard a tiny bark. A little dog was trapped on the old fountain!", "main_street",
   [A("max", "shocked", "center", offset=ON_BENCH, facing=160)],
   [path([-2, 6.5, 13], [-2.4, 6.2, 11.6], [-1, 2.4, -6], fov=50), path([7, 5, -5], [6.4, 4.8, -6], [2.6, 1.8, -8.6], fov=44, at=2.4)],
   props=STREET + [DOG],
   effects=[LAVA(), AMB("embers", 70), ct("WOOF!", word="bark.", color="#ffd60a", size=5, y=0.55, dur=0.8)],
   sfx=[snd("pop", word="bark.", volume=0.5), snd("vine_boom", word="trapped", volume=0.5)], grade="crimson", music="tension")
sc("coming", "Hold on, little buddy! I'm coming to get you!", "main_street",
   [A("max", "point", "center", offset=ON_BENCH, facing=0)],
   [path([-3.4, 3.2, 10], [-3.6, 3.4, 9], [-4.5, 5, 3.2], fov=48)],
   props=STREET + [DOG],
   effects=[LAVA(), AMB("embers", 70)], voice=MAXV, grade="crimson")
sc("hop", "He jumped from the bench onto a car roof... and from the car, all the way to the fountain!", "main_street",
   [A("max", "jump", "center", offset=ON_CAR, facing=210)],
   [path([9, 5, 8], [8, 5.6, 6.5], [4, 4.6, -2], fov=50), path([-3, 3.4, 1], [-2.4, 3.6, 0], [1.6, 2.6, -8], fov=50, at=2.6)],
   props=STREET + [DOG],
   effects=[LAVA(), AMB("embers", 80), {"type": "fall_in", "target": "max", "at": 0, "height": 5, "duration": 0.4}],
   sfx=[snd("whoosh", word="jumped", volume=0.6), snd("impact", word="roof...", volume=0.5), snd("whoosh", word="fountain!", offset=-0.4, volume=0.6)],
   grade="crimson", music="drop")
for d in S[-1:]:  # Max "landet" auf dem Brunnen: unsichtbarer Wechsel auf ein Double (quiet swap)
    d["characters"].append({"id": "max2", "action": "jump", "position": "center", "offset": ON_FOUNT, "facing": 160})
    d["effects"].append({"type": "swap", "on_word": "fountain!", "offset_s": -0.2, "from": "max", "to": "max2", "quiet": True})
sc("grab", "He grabbed the little dog, just in time!", "main_street",
   [A("max", "kneel", "center", offset=ON_FOUNT, facing=150)],
   [path([5.5, 5, -15], [5, 4.8, -14.4], [1, 2.6, -8.4], fov=48)],
   props=STREET + [{**DOG, "offset": [1.6, 1.2, -9.0]}],
   effects=[LAVA(), AMB("embers", 70), fx("hearts", "dog,", target="max")],
   sfx=[snd("bling", word="time!", volume=0.5)], grade="crimson")
sc("rising", "But the lava kept on rising. Five... four... three...", "main_street",
   [A("max", "scared", "center", offset=ON_FOUNT, facing=0)],
   [path([0.6, 4.4, 2], [0.6, 4.6, 0.6], [0.6, 3.4, -8.2], fov=50)],
   props=STREET + [{**DOG, "offset": [1.6, 1.2, -9.0]}],
   effects=[fx("lava", at=0, rise=6, lava_level=1.05, duration=30), AMB("embers", 90), fx("flicker", at=0, duration=30, strength=0.4),
            ct("5", word="Five...", color="#ff3b4f", size=9, y=0.5, dur=0.7), ct("4", word="four...", color="#ff3b4f", size=9, y=0.5, dur=0.7),
            ct("3", word="three...", color="#ff3b4f", size=9, y=0.5, dur=0.7)],
   sfx=[snd("heartbeat", at=0, volume=0.6), snd("clock_tick", word="Five...", volume=0.6), snd("clock_tick", word="four...", volume=0.6),
        snd("clock_tick", word="three...", volume=0.6)], grade="crimson", music="tension")

# ======================= 3: GERETTET =======================
sc("drain", "Then the clock hit three-oh-one... and the lava sank back into the ground.", "main_street",
   [A("max", "shocked", "center", offset=ON_FOUNT, facing=0)],
   [path([0, 9, 8], [0, 10, 10], [0, 1, -7], fov=55)],
   props=STREET + [{**DOG, "offset": [1.6, 1.2, -9.0]}],
   effects=[fx("lava", at=0, rise=0.01, lava_level=1.05, duration=4.0, drain=2.6), AMB("dust", 40),
            fx("day_card", "three-oh-one...", text="3:01 PM", sub="SAFE!", color="#5cff7a", duration=1.4, y=0.25)],
   sfx=[snd("clock_tick", word="three-oh-one...", volume=0.6), snd("slide_up", word="sank", volume=0.5)], music="break")
sc("cheer", "The whole town came down and cheered for Max!", "main_street",
   [A("max", "cheer", "center", offset=[0, 0, -6], facing="camera"), A("leo", "cheer", "center", offset=[-3, 0, -4.4], facing=30),
    A("lily", "cheer", "center", offset=[3, 0, -4.6], facing=-30), A("townsfolk", "cheer", count=10)],
   [path([0, 3.4, 8], [0, 5, 5], [0, 4.4, -8], fov=52), path([0, 14, 14], [0, 12, 11], [0, 2, -7], fov=50, at=1.8)],
   props=STREET,
   effects=[AMB("confetti", 90), fx("fireworks", at=0.3, duration=4, rate=1.6, height=13)],
   sfx=[snd("crowd_cheer", at=0.1, volume=0.7), snd("firework", at=0.6, volume=0.5)], grade="festival")
sc("legend", "Bro, you're a legend! Nobody ever goes down there during lava time!", "main_street",
   [A("leo", "talk", "center", offset=[-1.2, 0, -4.4], facing="camera")],
   [path([-1.2, 5.6, 4], [-1.2, 5.4, 2.8], [-1.2, 4.6, -4.4], fov=46)],
   props=STREET,
   effects=[AMB("confetti", 70)], voice=LEOV, grade="festival")

# ======================= 4: DER TWIST =======================
DOG2 = {**DOG, "id": "dog2", "offset": [1.4, 0, -3.5], "rotation": 0}
MAXK = A("max", "kneel", "center", offset=[-0.8, 0, -3.6], facing=45)
sc("hug", "Max smiled and gave the little dog a big hug.", "main_street",
   [MAXK],
   [path([0.4, 3.4, 6], [0.4, 3.1, 4.6], [0.3, 1.6, -3.5], fov=46)],
   props=[BENCH, FOUNT, DOG2],
   effects=[AMB("dust", 40), fx("hearts", "hug.", target="max")],
   sfx=[snd("bling", word="hug.", volume=0.4)], tod="evening", grade="warm", music="silence")
sc("glow", "But then... the dog looked up at him with glowing red eyes.", "main_street",
   [MAXK],
   [path([2.4, 1.8, 1.5], [2.1, 1.7, 0.8], [1.4, 1.3, -3.5], fov=40)],
   props=[BENCH, FOUNT, DOG2],
   effects=[fx("sparkle", "glowing", prop="dog2", duration=2.5, radius=0.8, height=0.8), fx("flash", "red", color="#ff1a1a", duration=0.4),
            fx("flicker", word="red", duration=30, strength=0.5)],
   sfx=[snd("vine_boom", word="glowing", volume=0.6), snd("static", word="red", volume=0.3)], tod="evening", grade="horror", music="tension")
sc("dog", "Thanks for playing, kid. Same time tomorrow?", "main_street",
   [{**MAXK, "action": "shocked"}],
   [path([1.8, 1.6, 0.2], [1.7, 1.5, -0.4], [1.4, 1.2, -3.5], fov=38)],
   props=[BENCH, FOUNT, DOG2],
   effects=[fx("glitch", "tomorrow?", duration=0.5), fx("flicker", at=0, duration=30, strength=0.5)],
   sfx=[snd("vine_boom", word="tomorrow?", volume=0.8)], voice=DOGV, tod="evening", grade="horror")
sc("final", "And every clock in town... went back to two fifty-nine.", "main_street",
   [A("max", "scared", "center", offset=[0, 0, -3.6], facing=0)],
   [path([0, 6.4, 7], [0, 6.2, 6], [0, 5.4, -3.6], fov=46)],
   effects=[fx("day_card", "fifty-nine.", text="2:59 PM", sub="AGAIN...", color="#ff3b4f", duration=1.6, y=0.25),
            fx("glitch", "fifty-nine.", duration=0.5), fx("blackout", "fifty-nine.", offset=1.4)],
   props=[BENCH, FOUNT],
   sfx=[snd("clock_tick", word="back", volume=0.6), snd("final_hit", word="fifty-nine.", volume=0.8)], tod="evening", grade="horror", pause=1.2)

LONG = {"hook": 0.4, "rules": 0.25, "phone": 0.3, "leo": 0.2, "alarm": 0.2, "run": 0.0, "bubble": 0.35, "phew": 0.2, "bark": 0.3,
        "coming": 0.15, "hop": 0.25, "grab": 0.2, "rising": 0.4, "drain": 0.4, "cheer": 0.2, "legend": 0.3, "hug": 0.3, "glow": 0.3, "dog": 0.6}
for d in S:
    d.setdefault("pause_after", LONG.get(d["id"], 0.05))
json.dump(ep, open(os.path.join(EP, "episode.json"), "w"), indent=1, ensure_ascii=False)
print("ok", len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter", "(QUICK)" if QUICK else "")
