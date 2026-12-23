"""Erzeugt episodes/el-silbon-the-whistler/episode.json – Horror-Geschichte in der Du-Form über die Volkslegende El Silbón.

Eigene Fassung (nicht die Vorlage nacherzählt): Du wachst nachts auf einem Feldweg auf, Omas Regel ("Klingt sein Pfiff nah,
bist du sicher – klingt er fern, steht er hinter dir"), der Pfiff wird immer leiser, etwas schleift einen Knochensack durchs
Gras, Flucht zum Farmhaus, ein bellender Hund vertreibt ihn. Drinnen hört man ihn draußen Knochen zählen – Oma flüstert:
"Solange du ihn zählen hörst, zählt er nicht deine." Dann hört das Zählen auf.
"""
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from pipeline.voice_presets import H_NIGHT_VOICE, H_NIGHT, H_MOM, KOKORO_ONLY

QUICK = os.environ.get("QUICK") == "1"
V = KOKORO_ONLY if QUICK else (lambda p: p)
EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "el-silbon-the-whistler")
os.makedirs(EP, exist_ok=True)

KID = {"skin": "#eac086", "hair": "#2b1b10", "hair_style": "messy", "shirt": "#8fb3e8", "pants": "#7fa3d8", "shoes": "#eac086",
       "accessory": "none", "face": "worried"}
GRANDMA = {"skin": "#d9a066", "hair": "#d8d8d8", "hair_style": "ponytail", "shirt": "#7b2d3b", "jacket": "#4a3f5c", "pants": "#3b3443",
           "shoes": "#2a2a2a", "accessory": "glasses", "face": "worried"}

NARR = V(H_NIGHT)
GMV = V(H_MOM)
GMW = {**GMV, "fx": "whisper"}

EMO = {s: "suspense" for s in ["fence", "rule", "rule2", "walk", "relief", "fade", "drag", "stop", "count", "final"]}
EMO.update({"intro": "mysterious", "wake": "mysterious", "hear": "scared", "realize": "scared", "run": "scared", "chase": "scared",
            "dog": "surprised", "door": "warm", "inside": "warm", "whisper": "mysterious"})

ep = {
  "id": "el-silbon-the-whistler",
  "title": "Legend Roulette: El Silbón, The Whistler",
  "premise": "Second-person horror short about the Venezuelan-Colombian folk legend El Silbón: lost on a night field, grandma's rule about the whistle, a sack of bones dragged through the grass, a dog saves you - and inside, you hear him counting bones.",
  "duration": {"min": 70, "max": 120},
  "voice": V(H_NIGHT_VOICE),
  "captions": {"max_words": 2},
  "music": {"track": "synth:horror", "volume": 0.3},
  "caption_keywords": ["grandma", "farmhouse", "dog", "safe", "inside", "light"],
  "caption_keywords_red": ["whistle", "whistling", "far", "close", "behind", "bones", "run", "silbón", "counting", "stops.", "dark", "sack"],
  "cast": [
    {"id": "you", "name": "You", "role": "kid", "look": KID},
    {"id": "grandma", "name": "Grandma", "role": "grandma", "look": GRANDMA},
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
AMB = lambda kind="dust", n=60: fx("ambient", at=0, kind=kind, count=n, duration=30)
SIL = lambda pos, rot=0, id="silbon": {"type": "silbon", "id": id, "position": "center", "offset": pos, "rotation": rot}
DOG = {"type": "dog", "id": "dog", "position": "center", "offset": [7.5, 0.4, -142], "rotation": 0, "scale": 0.5}
N = dict(tod="night", grade="night")

# ======================= INTRO =======================
sc("intro", "Tonight's legend... El Silbón. The Whistler.", "night_field",
   [A("you", "idle", "center", offset=[0, 0, 0], facing=180)],
   [path([0, 6, 12], [0, 5, 9], [0, 3, -20], fov=50)],
   effects=[fx("legend_roulette", at=0, duration=6.5, name="EL SILBÓN", sub="THE WHISTLER")],
   sfx=[snd("riser", at=0.2, volume=0.5), snd("whoosh", word="legend...", volume=0.4), snd("vine_boom", word="Whistler.", volume=0.7)],
   music="intro", **N)

# ======================= DAS FELD =======================
sc("wake", "You wake up on a dirt path in the middle of nowhere. Cold grass. Just the moon.", "night_field",
   [A("you", "kneel", "center", offset=[0, 0, 0], facing=0)],
   [path([0, 30, 18], [0, 14, 12], [0, 0, -6], look_to=[0, 2, 0], fov=50), path([2.6, 2.6, 6], [2.2, 2.7, 5.2], [0, 2.8, 0], fov=46, at=3.6)],
   effects=[AMB("dust", 50)],
   sfx=[snd("crickets", at=0, volume=0.6), snd("crickets", at=5, volume=0.6)], music="tension", **N)
sc("fence", "An old fence runs into the dark. And way down at the end... a farmhouse. One window lit.", "night_field",
   [A("you", "idle", "center", offset=[0, 0, 0], facing=180)],
   [path([3.6, 5.4, 5], [3.4, 5.4, 3], [-2, 3, -60], fov=48), path([3, 4, -105], [3.4, 4.2, -112], [5, 4, -150], fov=44, at=4.2)],
   effects=[AMB("dust", 50)],
   sfx=[snd("crickets", at=0, volume=0.5), snd("crickets", at=5, volume=0.5)], **N)
sc("rule", "Grandma told you about these fields. One rule.", "night_field",
   [A("you", "idle", "center", offset=[0, 0, 0], facing=0)],
   [path([0.4, 3.8, 6.5], [0.3, 3.7, 5.6], [0, 3.6, 0], fov=44)],
   effects=[AMB("dust", 40)], **N)
sc("rule2", "If his whistle sounds close... you're safe. If it sounds far away... he's right behind you.", "night_field",
   [A("you", "idle", "center", offset=[0, 0, 0], facing=0)],
   [path([-6, 4, 10], [-5, 3.6, 8], [-10, 4, -12], fov=50), path([0, 3.6, 5], [0, 3.6, 4.4], [0, 3.6, 0], fov=44, at=3.4)],
   effects=[AMB("dust", 40), ct("CLOSE = SAFE", word="close...", color="#ffffff", size=5, y=0.55, dur=1.6),
            ct("FAR = BEHIND YOU", word="far", color="#ff2b3a", size=5, y=0.55, dur=2.0)],
   sfx=[snd("vine_boom", word="behind", volume=0.5)], **N)

# ======================= DER PFIFF =======================
sc("walk", "So you start walking.", "night_field",
   [{"id": "you", "action": "walk", "position": "center", "move": [[0, 2], [0, -6]]}],
   [path([0, 3, -14], [0, 3.2, -12], [0, 3, 0], fov=46)],
   effects=[AMB("dust", 40)], sfx=[snd("crickets", at=0, volume=0.4)], **N)
sc("hear", "Then you hear it. Seven notes, climbing higher and higher. Loud. Close.", "night_field",
   [A("you", "shocked", "center", offset=[0, 0, -6], facing=0)],
   [path([0, 3.8, -0.5], [0, 3.7, -1.4], [0, 3.6, -6], fov=44), path([-4, 3, -2], [-4.4, 3.2, -3], [-12, 5, -20], fov=50, at=2.6)],
   effects=[AMB("dust", 40), ct("♪ ♪ ♪", word="notes,", color="#ffffff", size=5, y=0.5, dur=2.2)],
   sfx=[snd("whistle", word="hear", offset=0.3, volume=0.9)], music="silence", **N)
sc("relief", "Close means safe. Close means safe. You keep walking.", "night_field",
   [{"id": "you", "action": "walk", "position": "center", "move": [[0, -6], [0, -13]]}],
   [path([2.4, 3.4, -2], [2, 3.4, -5], [0, 3.2, -11], fov=46)],
   effects=[AMB("dust", 40)], **N)
sc("fade", "But the whistle gets quieter. Farther. And farther. Miles away.", "night_field",
   [{"id": "you", "action": "walk", "position": "center", "move": [[0, -13], [0, -21]]}],
   [path([0, 2.8, -26], [0, 3, -25], [0, 3.4, -15], fov=44), path([-2, 9, -2], [-2, 10, 1], [0, 1, -22], fov=50, at=3.0)],
   effects=[AMB("dust", 40)],
   sfx=[snd("whistle_far", word="quieter.", volume=0.8)], music="tension", **N)
sc("realize", "And that's when you remember what far means.", "night_field",
   [A("you", "scared", "center", offset=[0, 0, -21], facing=0)],
   [path([0, 3.6, -16], [0, 3.6, -16.8], [0, 3.6, -21], fov=42)],
   effects=[fx("flicker", at=0, duration=30, strength=0.25)],
   sfx=[snd("heartbeat", at=0, volume=0.8), snd("vine_boom", word="far", volume=0.6)], **N)

# ======================= DER SACK =======================
sc("drag", "Behind you, something is dragged through the grass. A heavy sack. Clack. Clack. Like bones.", "night_field",
   [A("you", "scared", "center", offset=[0, 0, -21], facing=0)],
   [path([0.6, 3, -27], [0.4, 3.2, -26], [-4, 6, -8], fov=50), path([1.6, 2.2, -18], [1.4, 2.6, -17], [-7, 7, -8], fov=50, at=3.2)],
   props=[SIL([-7, 0, -4], 20)],
   effects=[fx("drive", at=0, target="silbon", duration=12, face="z", bounce=0.0, **{"from": [-7, 0, 4], "to": [-7, 0, -12]}),
            AMB("dust", 50)],
   sfx=[snd("bones", word="dragged", volume=0.7), snd("bones", word="Clack.", volume=0.8), snd("bones", word="bones.", volume=0.8)],
   grade="night", tod="night")
sc("run", "You don't turn around. You run.", "night_field",
   [{"id": "you", "action": "run", "position": "center", "move": [[0, -21], [0, -36]], "look": {"face": "shocked"}}],
   [path([0, 3.6, -42], [0, 3.6, -40], [0, 3.4, -26], fov=50)],
   effects=[AMB("dust", 50)],
   sfx=[snd("whoosh", word="run.", volume=0.6)], music="drop", grade="night", tod="night")
sc("chase", "Fence posts fly past. The light gets bigger. And the whistle sounds farther than ever.", "night_field",
   [{"id": "you", "action": "run", "position": "center", "move": [[0, -60], [0, -110]], "look": {"face": "shocked"}}],
   [path([1.5, 4, -72], [1.5, 4, -118], [-2.5, 4.5, -55], look_to=[-2.5, 4.5, -100], fov=52, ease="linear")],
   props=[SIL([-7, 0, -60], 0)],
   effects=[fx("drive", at=0, target="silbon", duration=9, face="z", **{"from": [-6, 0, -45], "to": [-6, 0, -100]}), AMB("dust", 60)],
   sfx=[snd("whistle_far", word="whistle", volume=0.9), snd("heartbeat", at=0, volume=0.6)], grade="night", tod="night")
sc("dog", "Then a dog on the porch starts barking. Grandma's second rule. El Silbón hates dogs.", "night_field",
   [A("you", "run", "center", offset=[2, 0, -126], facing=180)],
   [path([9, 2.4, -134], [8.6, 2.4, -135], [7.5, 1.2, -142], fov=44), path([1, 4, -112], [1.4, 4, -116], [4, 3, -140], fov=48, at=3.2)],
   props=[DOG],
   effects=[AMB("dust", 40), ct("WOOF! WOOF!", word="barking.", color="#ffd60a", size=5, y=0.5, dur=1.2)],
   sfx=[snd("dog_bark", word="barking.", volume=0.9), snd("dog_bark", word="barking.", offset=0.9, volume=0.8), snd("dog_bark", word="hates", volume=0.8)],
   music="break", **N)
sc("stop", "The whistle stops. The dragging stops.", "night_field",
   [A("you", "scared", "center", offset=[2.5, 0, -138], facing=0)],
   [path([3, 3.8, -143], [3, 3.8, -143.6], [2, 3, -110], fov=50)],
   props=[DOG],
   effects=[AMB("dust", 40)], sfx=[snd("dog_bark", at=0.2, volume=0.5)], music="silence", **N)

# ======================= DRINNEN =======================
sc("door", "The door swings open. It's grandma.", "night_field",
   [A("you", "idle", "center", offset=[0.5, 0, -139], facing=180), A("grandma", "idle", "center", offset=[-2.5, 0.4, -143.5], facing=0)],
   [path([4, 4.4, -130], [3.4, 4.2, -132], [-1, 3.6, -142], fov=46)],
   props=[DOG],
   effects=[fx("flash", "open.", color="#ffcf6b", duration=0.4)], sfx=[snd("slide_up", word="swings", volume=0.4)], **N)
sc("grandmaline", "Get inside, child! Quickly, before he comes back!", "night_field",
   [A("grandma", "point", "center", offset=[-2.5, 0.4, -143.5], facing=0)],
   [path([-2.5, 4.8, -137], [-2.5, 4.7, -137.8], [-2.5, 4.6, -143.5], fov=44)],
   props=[DOG], voice=GMV, **N)
sc("inside", "Inside, by the fire, you're safe.", "house_interior",
   [A("you", "sit", "center", offset=[0.9, 0, 0], facing=0), A("grandma", "sit", "center", offset=[-1.3, 0, 0], facing=0)],
   [path([0, 5, 12], [0, 4.6, 10.5], [0, 3.2, 0], fov=46)],
   props=[{"type": "sofa", "id": "sofa", "position": "center", "offset": [0, 0, -0.6]}],
   sfx=[snd("crickets", at=0, volume=0.2)], music="break", tod="night", grade="warm")
sc("count", "Then, outside the window... someone is counting bones. One. Two. Three.", "night_field",
   [],
   [path([14, 3.5, -124], [13, 3.6, -125], [7, 6, -140], fov=46), path([2, 1.5, -128], [2.2, 1.6, -128.6], [7, 9, -139], fov=46, at=3.6)],
   props=[SIL([7, 0, -139], 160)],
   effects=[AMB("dust", 40), ct("1", word="One.", color="#ffffff", size=8, y=0.45, dur=0.7), ct("2", word="Two.", color="#ffffff", size=8, y=0.45, dur=0.7),
            ct("3", word="Three.", color="#ff2b3a", size=8, y=0.45, dur=0.7)],
   sfx=[snd("bones", word="counting", volume=0.7), snd("bones", word="One.", volume=0.6), snd("bones", word="Two.", volume=0.6), snd("bones", word="Three.", volume=0.7)],
   music="tension", grade="night", tod="night")
sc("whisper", "Shh. Good. As long as you can hear him counting... he isn't counting yours.", "house_interior",
   [A("grandma", "talk", "center", offset=[-1.3, 0, 0], facing=20), A("you", "scared", "center", offset=[0.9, 0, 0], facing=-30)],
   [path([0.5, 4.8, 11], [0.3, 4.6, 10], [-0.4, 3.6, 0], fov=40)],
   props=[{"type": "sofa", "id": "sofa", "position": "center", "offset": [0, 0, -0.6]}],
   voice=GMW, tod="night", grade="warm")
sc("final", "Then... the counting stops.", "house_interior",
   [A("you", "shocked", "center", offset=[0.9, 0, 0], facing=0), A("grandma", "scared", "center", offset=[-1.3, 0, 0], facing=0)],
   [path([0, 4.2, 7], [0, 4.1, 6.2], [0, 3.6, 0], fov=44)],
   props=[{"type": "sofa", "id": "sofa", "position": "center", "offset": [0, 0, -0.6]}],
   effects=[fx("flicker", at=0, duration=30, strength=0.6), fx("blackout", "stops.", offset=0.8)],
   sfx=[snd("whistle_far", word="stops.", offset=0.9, volume=0.9), snd("final_hit", word="stops.", offset=0.8, volume=0.6)],
   music="silence", tod="night", grade="horror", pause=3.0)

LONG = {"intro": 0.5, "wake": 0.5, "fence": 0.5, "rule": 0.3, "rule2": 0.6, "walk": 0.3, "hear": 1.6, "relief": 0.3, "fade": 0.8,
        "realize": 0.6, "drag": 0.5, "run": 0.2, "chase": 0.4, "dog": 0.5, "stop": 0.8, "door": 0.3, "grandmaline": 0.3, "inside": 0.5,
        "count": 0.5, "whisper": 0.8}
for d in S:
    d.setdefault("pause_after", LONG.get(d["id"], 0.2))
json.dump(ep, open(os.path.join(EP, "episode.json"), "w"), indent=1, ensure_ascii=False)
print("ok", len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter", "(QUICK)" if QUICK else "")
