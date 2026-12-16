"""Erzeugt episodes/every-time-you-sneeze-money-comes-out/episode.json (eigenständige Comedy-Geschichte).

Idee: In dieser Stadt kommt beim Niesen Geld heraus. Max niest nie und ist pleite – bis ihm einfällt,
dass er gegen Katzen allergisch ist. Mit immer mehr Katzen wird er Millionär, bis ein Riesen-Nieser ihn
in den Himmel schießt. Ein Arzt heilt ihn … und dann niest seine Katze Goldbarren.
"""
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from pipeline.voice_presets import H_EPISODE_VOICE, H_NARRATOR, H_MAX, H_GIRL, H_MANAGER, KOKORO_ONLY

QUICK = os.environ.get("QUICK") == "1"
V = KOKORO_ONLY if QUICK else (lambda p: p)
EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "every-time-you-sneeze-money-comes-out")
os.makedirs(EP, exist_ok=True)

MAXL = {"skin": "#eac086", "hair": "#4a2c17", "hair_style": "messy", "shirt": "#ff7b00", "jacket": "#2b2d42", "pants": "#3d405b",
        "shoes": "#ffffff", "sole": "#4cc9f0", "accessory": "none", "face": "neutral"}
RICHL = {**MAXL, "jacket": "#7b2cbf", "shirt": "#ffffff", "chain": "gold", "watch": "gold"}
GIRL = {"skin": "#f1c27d", "hair": "#e09f3e", "hair_style": "ponytail", "shirt": "#3a86ff", "pants": "#22223b", "shoes": "#ffffff",
        "accessory": "none", "face": "angry"}
LADY = {"skin": "#c68642", "hair": "#1a1a1a", "hair_style": "long", "shirt": "#ff006e", "jacket": "#ffffff", "pants": "#22223b",
        "shoes": "#111111", "chain": "gold", "accessory": "sunglasses"}
DOC = {"skin": "#e0ac69", "hair": "#d9d9d9", "hair_style": "short", "shirt": "#ffffff", "jacket": "#f8f9fa", "tie": "#2a9d8f",
       "pants": "#4a5568", "shoes": "#111111", "accessory": "glasses", "face": "neutral"}

NARR, MAXV, GIRLV, DOCV, EPV = V(H_NARRATOR), V(H_MAX), V(H_GIRL), V(H_MANAGER), V(H_EPISODE_VOICE)

EMO = {"hook": "excited", "never": "funny", "idea": "surprised", "borrow": "funny", "first": "excited", "genius": "excited",
       "ten": "funny", "hundred": "excited", "rich": "excited", "stronger": "suspense", "car": "frustrated", "launch": "surprised",
       "tissue": "scared", "rule": "excited", "sorry": "funny", "help": "scared", "land": "funny", "doctor": "warm", "pill": "warm", "phew": "warm", "twist": "suspense",
       "gold": "surprised", "final": "surprised"}

ep = {
  "id": "every-time-you-sneeze-money-comes-out",
  "title": "In This Town, Every Time You Sneeze, Money Comes Out",
  "premise": "Standalone comedy: sneezing makes money. Max never sneezes - until he remembers he is allergic to cats. Cats make him a millionaire, a giant sneeze launches him into the sky, a doctor cures him... and then his cat sneezes gold.",
  "duration": {"min": 65, "max": 75},
  "voice": EPV,
  "captions": {"max_words": 2},
  "music": {"track": "synth:fun", "volume": 0.4},
  "caption_keywords": ["sneeze", "sneezed", "sneezes", "money", "cats", "cat", "allergic", "hundred", "dollars", "genius", "ten",
                       "millionaire", "mansion", "stronger", "sky", "tissue", "doctor", "pill", "gold", "bars", "richer"],
  "caption_keywords_red": ["never", "broke", "car", "away", "launched"],
  "cast": [
    {"id": "max", "name": "Max", "role": "hero", "look": MAXL},
    {"id": "lady", "name": "Lady", "role": "rich", "look": LADY},
    {"id": "girl", "name": "Girl", "role": "kid", "look": GIRL},
    {"id": "doctor", "name": "Doctor", "role": "doctor", "look": DOC},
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


W = 0.45  # Luftholen vor dem Nieser


def sneeze(word=None, at=None, target="max", power=1.0, gold=False, prop=None, text="ACHOO!", y=0.3, color="#ffffff"):
    """Nieser genau auf `word` (bzw. `at`): Luftholen startet W Sekunden vorher. Gibt (Effekte, Sounds) zurück."""
    k = {"prop": prop} if prop else {"target": target}
    if word:
        e = [fx("sneeze", word, offset=-W, power=power, gold=gold, windup=W, **k), ct(text, word, color=color, size=7, star=True, y=y, dur=0.9),
             {"type": "shake", "on_word": word}]
        s = [snd("inhale", word, volume=0.5, offset=-W), snd("sneeze_blast", word, volume=0.9)]
    else:
        e = [fx("sneeze", at=max(0, at - W), power=power, gold=gold, windup=W, **k), ct(text, at=at, color=color, size=7, star=True, y=y, dur=0.9),
             {"type": "shake", "at": at}]
        s = [snd("inhale", at=max(0, at - W), volume=0.5), snd("sneeze_blast", at=at, volume=0.9)]
    return e, s


def cats(n, seed=0, spread=(9, 7), center=(0, 0)):
    import random
    r = random.Random(seed)
    out = []
    for i in range(n):
        x = center[0] + r.uniform(-spread[0], spread[0]); z = center[1] + r.uniform(-spread[1], spread[1])
        if abs(x - center[0]) < 2.2 and abs(z - center[1]) < 2.2:
            x += 3.5
        c = r.choice([("#f4a261", "#c76d2a"), ("#9a9a9a", "#555555"), ("#2b2b2b", "#111111"), ("#ffffff", "#d9d9d9"), ("#e9c46a", "#b08a2e")])
        out.append({"type": "cat", "id": f"cat{seed}_{i}", "position": "center", "offset": [round(x, 2), 0, round(z, 2)],
                    "rotation": r.randint(-180, 180), "color": c[0], "stripes": c[1]})
    return out


# ======================= 1: HOOK =======================
e1, s1 = sneeze("money", target="lady", power=1.4)
sc("hook", "In this town, every time you sneeze... money comes out!", "main_street",
   [A("lady", "idle", "center", facing="camera"), A("townsfolk", "shocked", count=10)],
   [path([2, 5.5, 9], [1.5, 5.4, 7.5], [0, 4.8, 0], fov=50), cam("wide", at=2.6)],
   effects=e1 + [fx("money_rain", "money", offset=0.2, duration=2.2, count=60)],
   sfx=s1 + [snd("cha_ching", "money", volume=0.6, offset=0.25)], voice=NARR, music="intro")
sc("rule", "And the bigger the sneeze, the bigger the money!", "main_street",
   [A("lady", "laugh", "center", facing="camera"), A("townsfolk", "cheer", count=10)],
   [cam("low_angle", "lady")],
   effects=[fx("money_rain", at=0, duration=3, count=120, wind=2), ct("$$$", word="money", color="#3dff7a", size=7, star=True, y=0.3)],
   sfx=[snd("cha_ching", word="money")], voice=NARR)
sc("never", "But Max never sneezed. Not even once. So he was totally broke.", "house_interior",
   [A("max", "sad", "center", facing="camera")],
   [cam("medium", "max"), cam("close_up", "max", at=2.3)],
   effects=[ct("$0", word="broke", color="#ff3b3b", size=8, star=True, y=0.28)],
   sfx=[snd("sad_trombone", word="broke", volume=0.5)], hud=0)
sc("idea", "Wait, wait... I'm allergic to cats!", "house_interior",
   [A("max", "jump", "center", facing="camera")],
   [cam("low_angle", "max")],
   effects=[ct("!!!", word="allergic", color="#ffd60a", size=7, star=True, y=0.32)],
   sfx=[snd("ding", word="allergic", volume=0.6)], voice=MAXV, hud=0)

# ======================= 2: DIE KATZEN =======================
CAT1 = {"type": "cat", "id": "kitty", "position": "center", "offset": [1.6, 0, 1.2], "rotation": -60}
sc("borrow", "So he borrowed his neighbor's fluffy cat.", "house_interior",
   [A("max", "idle", "center", facing=40)],
   [path([5, 5, 10], [4.5, 4.8, 9], [0.8, 2.5, 0.5], fov=48), cam("medium", "max", at=1.6)],
   props=[CAT1],
   effects=[fx("appear", at=0.3, target="kitty")],
   sfx=[snd("pop", at=0.3, volume=0.5)], hud=0)
e2, s2 = sneeze("boom", power=1.2)
sc("first", "One little sniff... and boom! A hundred dollars!", "house_interior",
   [A("max", "idle", "center", facing="camera")],
   [cam("medium", "max"), cam("low_angle", "max", at=2.6)],
   props=[CAT1],
   effects=e2 + [money_to(100, "hundred", dur=0.6)],
   sfx=s2 + [snd("cha_ching", "hundred")], hud=0)
sc("genius", "Ha ha! This is pure genius!", "house_interior",
   [A("max", "cheer", "center", facing="camera")],
   [cam("close_up", "max")],
   props=[CAT1],
   sfx=[snd("bling", at=0.2, volume=0.5)], voice={**MAXV, "tag": "[laugh]"}, hud=100)
e3, s3 = sneeze("cats", power=1.6)
sc("ten", "So he got ten more cats.", "house_interior",
   [A("max", "idle", "center", facing="camera")],
   [cam("wide"), cam("medium", "max", at=1.5)],
   props=cats(10, 1, spread=(8, 6)),
   effects=e3 + [money_to(5000, "cats", dur=0.6)],
   sfx=s3 + [snd("cha_ching", "cats", offset=0.1)], hud=100)
e4, s4 = sneeze("hundred", power=2.2, text="ACHOOOO!")
sc("hundred", "Then a hundred cats!", "mansion",
   [A("max", "idle", "front", facing="camera")],
   [cam("drone", "max")],
   props=cats(28, 2, spread=(18, 10), center=(0, 3)),
   effects=e4 + [money_to(1000000, "cats", dur=1.0), fx("money_rain", "cats", duration=3, count=200, wind=2)],
   sfx=s4 + [snd("coin_pile", "cats", volume=0.6)], hud=5000, music="drop")
sc("rich", "Soon he was a millionaire, with a mansion full of cats.", "mansion_interior",
   [A("max", "flex", "center", facing="camera", look=RICHL)],
   [cam("low_angle", "max"), cam("wide", at=2.2)],
   props=cats(12, 3, spread=(9, 6)),
   effects=[ct("MILLIONAIRE", word="millionaire", color="#ffd60a", size=6, star=True, y=0.32), fx("money_rain", at=0, duration=4, count=90)],
   sfx=[snd("bling", word="millionaire")], hud=1000000)

# ======================= 3: ZU STARK =======================
e5, s5 = sneeze("stronger", power=2.6, text="ACHOOO!")
sc("stronger", "But his sneezes got stronger... and stronger.", "main_street",
   [A("max", "idle", "center", facing="camera", look=RICHL), A("townsfolk", "scared", count=10)],
   [cam("medium", "max"), cam("wide", at=2.0)],
   effects=e5 + [fx("sneeze", "and", offset=0.3, target="max", power=3.0, windup=0.45),
                 fx("blow_away", "and", offset=0.75, target="townsfolk", dir=[0, 5, -26])],
   sfx=s5 + [snd("sneeze_blast", "and", volume=1.0, offset=0.75), snd("whoosh", "and", offset=0.8)], hud=1000000, music="tension")
CAR = {"type": "car", "id": "car", "position": "front_right", "offset": [2.5, 0, -3], "color": "#e63946", "rotation": 90}
sc("car", "Hey! You just sneezed my car away!", "main_street",
   [A("girl", "angry", "front_left", facing="camera")],
   [cam("medium", "girl"), path([-3, 4, 14], [-2, 4.5, 11], [3, 2, -4], look_to=[3, 12, -30], fov=55, at=1.0)],
   props=[CAR],
   effects=[fx("blow_away", at=0.9, prop="car", dir=[0, 10, -30], spin=8)],
   sfx=[snd("sneeze_blast", at=0.8, volume=0.8), snd("whoosh", at=1.0)], voice=GIRLV, hud=1000000)
sc("sorry", "Sorry! I'll buy you a new one!", "main_street",
   [A("max", "talk", "center", facing="camera", look=RICHL)],
   [cam("close_up", "max")],
   voice=MAXV, hud=1000000)
e6, s6 = sneeze("giant", power=3.5, text="ACHOOOOO!")
sc("launch", "Then one giant sneeze launched him into the sky!", "main_street",
   [A("max", "idle", "center", facing="camera", look=RICHL)],
   [cam("medium", "max"), path([0, 6, 22], [0, 20, 30], [0, 6, 0], look_to=[0, 40, -10], fov=55, at=1.6)],
   effects=e6 + [fx("blow_away", "launched", target="max", dir=[0, 26, -8], spin=3)],
   sfx=s6 + [snd("whoosh", "launched", volume=0.8)], hud=1000000)
sc("tissue", "Somebody get me a tissue!", "main_street",
   [A("max", "float", "center", offset=[0, 38, -10], facing="camera", look={**RICHL, "face": "shocked"})],
   [path([2, 44, 2], [1, 43, 0], [0, 41, -10], fov=48)],
   sfx=[snd("whoosh", at=0, volume=0.5)], voice={**MAXV, "tag": "[fear]"}, hud=1000000)

# ======================= 4: DER ARZT =======================
sc("land", "He crash-landed right in front of a doctor.", "town_square",
   [A("max", "kneel", "center", facing=30, look=RICHL), A("doctor", "shocked", "right", facing=-60)],
   [cam("wide"), cam("medium", "doctor", at=1.8)],
   effects=[fx("fall_in", at=0.2, target="max", height=30, duration=0.8), {"type": "shake", "at": 1.0}],
   sfx=[snd("whoosh", at=0.1), snd("impact", at=1.0, volume=0.8)], hud=1000000, music="break")
sc("help", "Doctor, please, you have to help me!", "town_square",
   [A("max", "talk", "center", facing=60, look=RICHL), A("doctor", "idle", "right", facing=-60)],
   [path([3.0, 5.0, 5.2], [2.6, 4.9, 4.5], [0, 4.6, 0], fov=46)],
   voice={**MAXV, "tag": "[fear]"}, hud=1000000)
sc("doctor", "Take this pill, and you will never sneeze again.", "town_square",
   [A("doctor", "talk", "right", facing=-45), A("max", "idle", "center", facing=60, look=RICHL)],
   [path([0.2, 5.0, 5.4], [0.6, 4.9, 4.7], [3.1, 4.6, 0], fov=46)],
   voice=DOCV, hud=1000000)
sc("pill", "Max swallowed it. No more sneezing, but he still kept his millions.", "town_square",
   [A("max", "cheer", "center", facing="camera", look=RICHL), A("doctor", "wave", "right", facing=-40)],
   [cam("medium", "max"), cam("low_angle", "max", at=2.3)],
   effects=[ct("CURED!", word="sneezing", color="#3dff7a", size=6, star=True, y=0.3)],
   sfx=[snd("pop", word="swallowed", volume=0.6), snd("level_up", word="millions", volume=0.5)], hud=1000000, music="build")
CAT2 = {"type": "cat", "id": "kitty", "position": "center", "offset": [1.4, 0, 1.4], "rotation": -40}
sc("phew", "Phew. Finally, a normal life.", "house_interior",
   [A("max", "idle", "center", facing="camera", look=RICHL)],
   [cam("medium", "max")],
   props=[CAT2],
   voice={**MAXV, "tag": "[sigh]"}, hud=1000000, pause=0.3)

# ======================= 5: TWIST =======================
sc("twist", "Then his cat looked up at him, wiggled its little nose... and sneezed.", "house_interior",
   [A("max", "idle", "center", facing=40, look=RICHL)],
   [path([6.0, 4.4, 11.0], [5.3, 4.0, 9.8], [0.2, 2.6, 0.8], fov=50, fov_to=44)],
   props=[CAT2],
   effects=[fx("sneeze", "sneezed", offset=-W, prop="kitty", power=2.0, gold=True, windup=W), {"type": "shake", "on_word": "sneezed"},
            ct("ACHOO!", word="sneezed", color="#ffd60a", size=6, star=True, y=0.3, dur=0.9)],
   sfx=[snd("inhale", "sneezed", volume=0.4, offset=-W), snd("pop", "sneezed", volume=0.8), snd("bling", "sneezed", offset=0.2)],
   hud=1000000, music="tension")
sc("gold", "Out came solid gold bars!", "house_interior",
   [A("max", "shocked", "center", facing=40, look=RICHL)],
   [cam("close_up", "max"), path([4, 3, 7], [3.5, 2.6, 6], [1.4, 1.0, 1.4], fov=48, at=1.0)],
   props=[CAT2, {"type": "gold_bars", "id": "gb", "position": "center", "offset": [2.8, 0, 3.2]}],
   effects=[fx("sneeze", at=0.6, prop="kitty", power=3.0, gold=True, windup=0.3),
            ct("+$1,000,000,000", word="gold", color="#ffd60a", size=6, star=True, y=0.3, dur=1.6)],
   sfx=[snd("pop", at=0.9, volume=0.8), snd("coin_pile", word="gold", volume=0.7)], hud=1000000)
sc("final", "Wait... my CAT is richer than me?!", "house_interior",
   [A("max", "shocked", "center", facing="camera", look=RICHL)],
   [cam("punch_in", "max")],
   props=[CAT2],
   effects=[{"type": "shake", "on_word": "richer"}, {"type": "blackout", "on_word": "me", "offset_s": 0.8}],
   sfx=[snd("vine_boom", word="richer"), snd("boing", word="me", offset=0.4, volume=0.6), snd("final_hit", word="me", offset=0.8, volume=0.9)],
   voice=MAXV, hud=1000000, music="silence", pause=1.3)

LONG = {"never": 0.2, "genius": 0.2, "tissue": 0.2, "phew": 0.3, "first": 0.4, "ten": 0.6, "hundred": 0.8, "stronger": 0.4, "launch": 0.5, "twist": 0.5, "gold": 0.4, "rich": 0.2, "hook": 0.3}
for d in S:
    d.setdefault("pause_after", LONG.get(d["id"], 0.05))
json.dump(ep, open(os.path.join(EP, "episode.json"), "w"), indent=1, ensure_ascii=False)
print("ok", len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter", "(QUICK)" if QUICK else "")
