"""Erzeugt episodes/high-five-swaps-your-body/episode.json (eigenständige Comedy-Geschichte).

Idee: In dieser Stadt tauscht man beim High-Five den Körper. Max hat einen Mathetest und klatscht den
Klassenbesten Ethan ab. Dann klatscht der Direktor das falsche Kind ab, die ganze Schule tauscht durch,
Max bringt alles in Ordnung … und dann will seine Mutter ein High-Five.
"""
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from pipeline.voice_presets import H_EPISODE_VOICE, H_NARRATOR, H_MAX, H_FRIEND, H_MANAGER, H_MOM, KOKORO_ONLY

QUICK = os.environ.get("QUICK") == "1"
V = KOKORO_ONLY if QUICK else (lambda p: p)
EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "high-five-swaps-your-body")
os.makedirs(EP, exist_ok=True)

MAXL = {"skin": "#eac086", "hair": "#4a2c17", "hair_style": "messy", "shirt": "#ff7b00", "jacket": "#2b2d42", "pants": "#3d405b",
        "shoes": "#ffffff", "sole": "#4cc9f0", "accessory": "none", "face": "neutral"}
ETHAN = {"skin": "#8d5524", "hair": "#1a1a1a", "hair_style": "curly", "shirt": "#ffffff", "jacket": "#2a9d8f", "pants": "#4a4e69",
         "shoes": "#111111", "accessory": "glasses", "face": "neutral"}
PRINC = {"skin": "#f1c27d", "hair": "#8d8d8d", "hair_style": "bald", "shirt": "#ffffff", "jacket": "#343a40", "tie": "#c1121f",
         "pants": "#343a40", "shoes": "#111111", "accessory": "none", "face": "grumpy", "size": 1.1}
MOM = {"skin": "#eac086", "hair": "#6b3e26", "hair_style": "ponytail", "shirt": "#ff6fa8", "pants": "#264653", "shoes": "#ffffff",
       "accessory": "none", "face": "happy"}
BUFF = {"skin": "#c68642", "hair": "#111111", "hair_style": "short", "shirt": "#e63946", "pants": "#1d3557", "shoes": "#ffffff",
        "accessory": "sunglasses", "face": "smug", "size": 1.18}
GRANNY = {"skin": "#f1c27d", "hair": "#e5e5e5", "hair_style": "curly", "shirt": "#b5838d", "jacket": "#6d597a", "pants": "#4a4e69",
          "shoes": "#6b4f3a", "accessory": "glasses", "face": "happy", "size": 0.88}
KIDS = [{"skin": "#f1c27d", "hair": "#e09f3e", "hair_style": "ponytail", "shirt": "#3a86ff", "pants": "#22223b", "shoes": "#ffffff", "accessory": "none"},
        {"skin": "#8d5524", "hair": "#111111", "hair_style": "spiky", "shirt": "#ffbe0b", "pants": "#3d405b", "shoes": "#111111", "accessory": "cap"},
        {"skin": "#e0ac69", "hair": "#3b2414", "hair_style": "short", "shirt": "#8338ec", "pants": "#22223b", "shoes": "#ffffff", "accessory": "none"},
        {"skin": "#c68642", "hair": "#1a1a1a", "hair_style": "long", "shirt": "#06d6a0", "pants": "#4a4e69", "shoes": "#111111", "accessory": "none"}]

NARR, MAXV, ETHV, PRV, MOMV, EPV = V(H_NARRATOR), V(H_MAX), V(H_FRIEND), V(H_MANAGER), V(H_MOM), V(H_EPISODE_VOICE)

EMO = {"hook": "excited", "rule": "funny", "test": "frustrated", "idea": "surprised", "offer": "excited", "swap1": "suspense",
       "genius": "excited", "aplus": "excited", "angry": "frustrated", "principal": "suspense", "uhoh": "scared", "short": "frustrated",
       "spread": "excited", "fix": "excited", "montage": "excited", "normal": "warm", "twist": "warm", "mom": "excited", "final": "scared"}

ep = {
  "id": "high-five-swaps-your-body",
  "title": "In This Town, If You High-Five Someone, You Swap Bodies",
  "premise": "Standalone comedy: a high-five swaps your body. Max swaps with the smartest kid to ace a math test, the principal high-fives the wrong kid, the whole school swaps, Max fixes everything... and then his mom wants a high-five.",
  "duration": {"min": 65, "max": 75},
  "voice": EPV,
  "captions": {"max_words": 2},
  "music": {"track": "synth:fun", "volume": 0.4},
  "caption_keywords": ["high-five", "high", "five", "swap", "bodies", "body", "genius", "smartest", "plus", "principal", "school",
                       "swapping", "fixing", "normal", "mom", "work"],
  "caption_keywords_red": ["never", "test", "wrong", "short", "no"],
  "cast": [
    {"id": "max", "name": "Max", "role": "hero", "look": MAXL},
    {"id": "ethan", "name": "Ethan", "role": "nerd", "look": ETHAN},
    {"id": "principal", "name": "Principal", "role": "principal", "look": PRINC},
    {"id": "mom", "name": "Mom", "role": "mom", "look": MOM},
    {"id": "buff", "name": "Buff guy", "role": "extra", "look": BUFF},
    {"id": "granny", "name": "Granny", "role": "extra", "look": GRANNY},
  ] + [{"id": f"kid{i}", "name": f"Kid {i}", "role": "extra", "look": k} for i, k in enumerate(KIDS)] + [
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


W = 0.45

def swap(a, b, word=None, at=None, offset=0.0, ca="#4fe3ff", cb="#ff4fd8", text="SWAP!", y=-0.3, hf=0.45):
    """High-Five zwischen a und b, Tausch auf `word`: beide holen hf s vorher aus. Gibt (Effekte, Sounds) zurück."""
    k = {"on_word": word} if word else {"at": at}
    def ev(d, off):
        d = {**d, **k}
        o = offset + off
        if o: d["offset_s"] = round(o, 3)
        if not word and "offset_s" in d:
            d["at"] = max(0, d["at"] + d.pop("offset_s"))
        return d
    e = [ev({"type": "action", "target": a, "action": "high_five"}, -hf), ev({"type": "action", "target": b, "action": "high_five"}, -hf),
         ev({"type": "body_swap", "from": a, "to": b, "colors": [ca, cb]}, -0.12),
         ev({"type": "shake"}, -0.12), ev({"type": "comic_text", "text": text, "screen": [0, y], "color": "#ffffff", "size": 7, "duration": 0.9, "star": True}, -0.1)]
    s = [ev({"name": "impact", "volume": 0.7}, -0.12), ev({"name": "whoosh", "volume": 0.6}, 0.0), ev({"name": "level_up", "volume": 0.35}, 0.85)]
    return e, s


def pair(a, b, gap=1.55, z=0.6, fa=72, fb=-72, **kw):
    return [A(a, "idle", "center", offset=[-gap, 0, z], facing=fa, **kw.get("ka", {})), A(b, "idle", "center", offset=[gap, 0, z], facing=fb, **kw.get("kb", {}))]


SIDE = path([0.6, 5.6, 17.5], [0.3, 5.3, 15.8], [0, 3.4, 0.4], fov=46)
ACT = lambda t, a, word=None, at=None, offset=0: ({"type": "action", "target": t, "action": a, "on_word": word, **({"offset_s": offset} if offset else {})}
                                                    if word else {"type": "action", "target": t, "action": a, "at": at or 0})

# ======================= 1: HOOK =======================
e, s = swap("buff", "granny", "swap", ca="#ff5a5a", cb="#c77dff")
sc("hook", "In this town, if you high-five someone... you swap bodies!", "main_street",
   pair("buff", "granny", gap=1.5) + [A("townsfolk", "idle", count=8)],
   [SIDE, cam("medium", "granny", at=3.0)],
   effects=e + [ACT("granny", "flex", "bodies", offset=0.5), ACT("buff", "scared", "bodies", offset=0.5)],
   sfx=s, voice=NARR, music="intro")
sc("rule", "That's why nobody here ever gives high-fives. Ever. Not even on birthdays.", "main_street",
   [A("granny", "flex", "center", offset=[-1.2, 0, 1], facing="camera"), A("buff", "scared", "center", offset=[1.4, 0, 0.6], facing=-25),
    A("townsfolk", "walk", count=8)],
   [cam("low_angle", "granny"), cam("medium", "buff", at=1.8)],
   effects=[ct("NO HIGH-FIVES!", word="high-fives", color="#ff3b3b", size=6, star=True, y=0.3)],
   sfx=[snd("record_scratch", word="nobody", volume=0.5), snd("boing", word="Ever.", volume=0.5)], voice=NARR)

# ======================= 2: DER TEST =======================
sc("test", "But Max had a huge math test today, and he didn't study at all. Not even one page.", "bedroom_day",
   [A("max", "sad", "center", facing="camera")],
   [cam("medium", "max"), cam("close_up", "max", at=2.2)],
   effects=[ct("MATH TEST", word="math", color="#ff3b3b", size=6, star=True, y=-0.32)],
   sfx=[snd("sad_trombone", word="all", volume=0.45)], music="break")
sc("idea", "Wait a second... Ethan is the smartest kid in school!", "bedroom_day",
   [A("max", "jump", "center", facing="camera")],
   [cam("low_angle", "max")],
   effects=[ct("!!!", word="smartest", color="#ffd60a", size=7, star=True, y=0.32)],
   sfx=[snd("ding", word="smartest", volume=0.6)], voice=MAXV, music="build")
sc("offer", "Hey Ethan! Give me a high five, buddy!", "school",
   pair("max", "ethan"),
   [cam("medium", "max"), cam("medium", "ethan", at=1.4)],
   effects=[ACT("max", "wave", at=0), ACT("ethan", "scared", at=0.2)],
   voice=MAXV)
e, s = swap("max", "ethan", "swapped!", ca="#ff9f1c", cb="#2ec4b6")
sc("swap1", "Before Ethan could even say no, they swapped!", "school",
   pair("max", "ethan"),
   [SIDE],
   effects=e + [ACT("ethan", "cheer", "swapped!", offset=1.2), ACT("max", "shocked", "swapped!", offset=1.2)],
   sfx=s, voice=NARR, music="drop")

# ======================= 3: GENIE =======================
sc("genius", "Yes! I'm in Ethan's body! Now I'm a genius!", "school",
   [A("ethan", "cheer", "center", facing="camera")],
   [cam("low_angle", "ethan"), cam("close_up", "ethan", at=1.6)],
   effects=[ct("GENIUS MODE", word="genius", color="#4fe3ff", size=6, star=True, y=0.3)],
   sfx=[snd("bling", word="genius")], voice={**MAXV, "tag": "[laugh]"})
sc("aplus", "He finished the whole test in ten seconds, and got an A plus!", "school",
   [A("ethan", "flex", "center", facing="camera")],
   [cam("medium", "ethan")],
   effects=[ct("A+", word="plus", color="#3dff7a", size=9, star=True, y=0.3)],
   sfx=[snd("crowd_cheer", word="plus", volume=0.6), snd("cha_ching", word="plus", volume=0.5)])
sc("angry", "Hey! That's my body! Give it back, right now!", "school",
   [A("max", "angry", "center", facing="camera")],
   [cam("close_up", "max")],
   sfx=[snd("vine_boom", word="body", volume=0.5)], voice=ETHV)

# ======================= 4: CHAOS =======================
e, s = swap("principal", "max", "wrong", offset=0.15, ca="#adb5bd", cb="#2ec4b6")
sc("principal", "But then the principal walked in... and high-fived the wrong kid.", "school",
   [A("principal", "walk", "center", offset=[-1.55, 0, 0.6], facing=72), A("max", "angry", "center", offset=[1.55, 0, 0.6], facing=-72)],
   [SIDE],
   effects=e + [ACT("principal", "idle", at=0.8), ACT("principal", "shocked", "kid", offset=0.9), ACT("max", "angry", "kid", offset=0.9)],
   sfx=s, voice=NARR, music="tension")
sc("uhoh", "Uh oh... wait, am I the principal now?", "school",
   [A("principal", "shocked", "center", facing="camera")],
   [cam("medium", "principal")],
   voice={**ETHV, "tag": "[fear]"})
sc("short", "Young man! Why am I so short?!", "school",
   [A("max", "angry", "center", facing="camera")],
   [cam("low_angle", "max")],
   effects=[{"type": "shake", "on_word": "short?!"}],
   sfx=[snd("boing", word="short?!", volume=0.6)], voice=PRV)
e1, s1 = swap("kid0", "kid1", "whole", ca="#3a86ff", cb="#ffbe0b", text="SWAP!", y=-0.22)
e2, s2 = swap("kid2", "kid3", "swapping", ca="#8338ec", cb="#06d6a0", text="SWAP!", y=-0.38)
sc("spread", "Soon, the whole school was swapping bodies, again and again!", "school",
   [A("kid0", "idle", "center", offset=[-4.2, 0, -1.5], facing=72), A("kid1", "idle", "center", offset=[-1.2, 0, -1.5], facing=-72),
    A("kid2", "idle", "center", offset=[1.4, 0, 1.2], facing=72), A("kid3", "idle", "center", offset=[4.4, 0, 1.2], facing=-72)],
   [path([0, 8.5, 23], [0, 8, 21], [0, 3, -0.2], fov=50)],
   effects=e1 + e2 + [ACT("kid0", "dance", "bodies,", offset=0.4), ACT("kid1", "scared", "bodies,", offset=0.4),
                      ACT("kid2", "shocked", "bodies,", offset=0.4), ACT("kid3", "cheer", "bodies,", offset=0.4)],
   sfx=s1 + s2, voice=NARR, music="drop")

# ======================= 5: DIE REPARATUR =======================
sc("fix", "Okay, everybody, line up! Don't worry, I'm fixing this!", "school",
   [A("ethan", "point", "center", facing="camera")],
   [cam("medium", "ethan"), cam("low_angle", "ethan", at=1.4)],
   voice=MAXV)
e1, s1 = swap("max", "principal", "One", offset=0.25, ca="#2ec4b6", cb="#adb5bd", text="SWAP!", y=-0.24)
e2, s2 = swap("ethan", "max", "two", offset=0.25, ca="#ff9f1c", cb="#2ec4b6", text="SWAP!", y=-0.36)
sc("montage", "One high five, two high fives... and done!", "school",
   [A("principal", "idle", "center", offset=[-3.2, 0, 0.3], facing=72), A("max", "idle", "center", offset=[0, 0, 0.6], facing=-90),
    A("ethan", "idle", "center", offset=[3.2, 0, 0.3], facing=-72)],
   [path([0, 6.5, 20], [0, 6.2, 18.5], [0, 3.4, 0.2], fov=50)],
   effects=e1 + e2 + [{"type": "turn", "target": "max", "to_deg": 90, "on_word": "two", "offset_s": -0.85, "duration": 0.35}],
   sfx=s1 + s2 + [snd("ding", word="done!", volume=0.6)], voice=NARR)
sc("normal", "Phew! I'm finally me again!", "school",
   [A("max", "cheer", "center", facing="camera"), A("ethan", "wave", "center", offset=[2.6, 0, -1], facing=-30)],
   [cam("medium", "max")],
   sfx=[snd("bling", at=0.2, volume=0.5)], voice={**MAXV, "tag": "[sigh]"}, music="break", pause=0.3)

# ======================= 6: TWIST =======================
sc("twist", "After school, his mom was already waiting for him at the gate.", "main_street",
   [A("mom", "wave", "center", offset=[1.5, 0, 0.6], facing=-60), A("max", "walk", "center", offset=[-1.5, 0, 0.6], facing=60)],
   [cam("wide"), cam("medium", "mom", at=1.4)])
e, s = swap("max", "mom", "five!", offset=0.1, ca="#ff9f1c", cb="#ff4fd8", text="SWAP!", y=-0.3)
sc("mom", "Max, you got an A plus? Give me a high five!", "main_street",
   pair("max", "mom", gap=1.45),
   [cam("medium", "mom"), SIDE],
   effects=e + [ACT("mom", "shocked", "five!", offset=1.1), ACT("max", "dance", "five!", offset=1.1)],
   sfx=s, voice=MOMV)
sc("final", "Oh no... now I have to go to WORK?!", "main_street",
   [A("mom", "shocked", "center", facing="camera"), A("max", "dance", "center", offset=[2.4, 0, -1.4], facing=-30)],
   [cam("punch_in", "mom")],
   effects=[{"type": "shake", "on_word": "WORK?!"}, {"type": "blackout", "on_word": "WORK?!", "offset_s": 1.1}],
   sfx=[snd("vine_boom", word="WORK?!"), snd("final_hit", word="WORK?!", offset=1.1, volume=0.9)],
   voice={**MAXV, "tag": "[fear]"}, music="silence", pause=1.3)

LONG = {"hook": 0.3, "rule": 0.2, "test": 0.15, "swap1": 0.4, "genius": 0.15, "aplus": 0.3, "principal": 0.35, "spread": 0.5, "montage": 0.4, "twist": 0.1, "mom": 0.6}
for d in S:
    d.setdefault("pause_after", LONG.get(d["id"], 0.05))
json.dump(ep, open(os.path.join(EP, "episode.json"), "w"), indent=1, ensure_ascii=False)
print("ok", len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter", "(QUICK)" if QUICK else "")
