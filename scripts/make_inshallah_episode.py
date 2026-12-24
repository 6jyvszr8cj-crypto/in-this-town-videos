"""Erzeugt episodes/inshallah-means-no/episode.json – Comedy-Geschichte im Stil von Referenz 5 (eigene, abgewandelte Fassung).

In meiner Stadt kennt jeder jeden – und "Inshallah" heißt nein. Omar schuldet Yusuf seit 2019 fünfzig Euro, sein BMW ist seit
2019 "in der Werkstatt". Lukas zieht neu ein und versteht nichts ("Salami... a-lie-come?"), glaubt, Inshallah heißt ja, wartet
Samstag allein mit seinen Kisten. Beim Schawarma prügeln sich alle ums Bezahlen – bis rauskommt, keiner hat Geld. Lukas zahlt,
Omar: "Ich zahl's dir zurück. Inshallah." Lukas öffnet sein Notizbuch: INSHALLAH = NEIN. Loop: "Und Yusufs fünfzig Euro? Inshallah morgen."
"""
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from pipeline.voice_presets import H_NIGHT_VOICE, H_FRIEND, H_MAX, H_MANAGER, KOKORO_ONLY

QUICK = os.environ.get("QUICK") == "1"
V = KOKORO_ONLY if QUICK else (lambda p: p)
EP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "inshallah-means-no")
os.makedirs(EP, exist_ok=True)

OMAR = {"skin": "#c68642", "hair": "#111111", "hair_style": "cap", "shirt": "#ffffff", "jacket": "#151515", "pants": "#151515",
        "shoes": "#ffffff", "beard": "#141414", "chain": "gold", "accessory": "none", "face": "smug"}
YUSUF = {"skin": "#a8754a", "hair": "#1a1a1a", "hair_style": "curly", "shirt": "#ffffff", "jacket": "#d62828", "pants": "#d62828",
         "shoes": "#ffffff", "chain": "gold", "accessory": "none", "face": "neutral"}
DENIZ = {"skin": "#d9a066", "hair": "#2b1b10", "hair_style": "spiky", "shirt": "#1b2a6b", "jacket": "#2541b2", "pants": "#2541b2",
         "shoes": "#ffffff", "beard": "#2b1b10", "accessory": "none", "face": "grin"}
ALI = {"skin": "#8d5524", "hair": "#0f0f0f", "hair_style": "messy", "shirt": "#f4a261", "jacket": "#3d3d3d", "pants": "#222222",
       "shoes": "#e9e9e9", "chain": "silver", "accessory": "none", "face": "happy"}
LUKAS = {"skin": "#ffe0bd", "hair": "#f4d35e", "hair_style": "messy", "shirt": "#f1f1f1", "pants": "#3a5a98", "shoes": "#8b5a2b",
         "tie": "#e63946", "accessory": "glasses", "face": "happy", "backpack": "#2a9d8f"}
WAITER = {"skin": "#e0ac69", "hair": "#555555", "hair_style": "bald", "shirt": "#ffffff", "pants": "#111111", "shoes": "#111111",
          "beard": "#555555", "accessory": "none", "face": "grumpy"}

NARR = V({**H_NIGHT_VOICE, "speed": 1.03, "max_speed": 1.15})
OMV, LUV, WAV = V(H_FRIEND), V(H_MAX), V(H_MANAGER)

EMO = {s: "funny" for s in ["hook", "omar", "since", "car", "lukas", "help", "happy", "dinner", "bill", "lukaspays", "notebook", "final"]}
EMO.update({"owes": "frustrated", "omarline": "funny", "greet": "excited", "salami": "surprised", "inshallah2": "excited",
            "saturday": "frustrated", "broke": "surprised", "waiter": "funny", "payback": "funny", "twist": "surprised"})

ep = {
  "id": "inshallah-means-no",
  "title": "In My Town, Inshallah Means No",
  "premise": "Comedy short: in my town everyone knows everyone and 'inshallah' means no. Omar owes Yusuf fifty euros since 2019, his BMW is 'at the workshop' since 2019. New guy Lukas thinks inshallah means yes - until he pays the shawarma bill for everyone and opens his street dictionary.",
  "duration": {"min": 65, "max": 100},
  "voice": NARR,
  "captions": {"max_words": 1},
  "music": {"track": "synth:fun", "volume": 0.36},
  "caption_keywords": ["inshallah", "salaam", "alaikum", "shawarma", "bmw", "lukas", "omar", "dictionary", "saturday", "loves"],
  "caption_keywords_red": ["no.", "no,", "2019.", "zero", "nobody", "money.", "tomorrow", "workshop,", "fighting", "never"],
  "cast": [
    {"id": "omar", "name": "Omar", "role": "hero", "look": OMAR},
    {"id": "yusuf", "name": "Yusuf", "role": "friend", "look": YUSUF},
    {"id": "deniz", "name": "Deniz", "role": "friend", "look": DENIZ},
    {"id": "ali", "name": "Ali", "role": "friend", "look": ALI},
    {"id": "lukas", "name": "Lukas", "role": "newcomer", "look": LUKAS},
    {"id": "waiter", "name": "Waiter", "role": "waiter", "look": WAITER},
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


ACT = lambda t, a, word=None, at=None, offset=0: ({"type": "action", "target": t, "action": a, "on_word": word, **({"offset_s": offset} if offset else {})}
                                                    if word else {"type": "action", "target": t, "action": a, "at": at or 0})
AMB = lambda kind="petals", n=60: fx("ambient", at=0, kind=kind, count=n, duration=30)
TRUCK = {"type": "moving_truck", "id": "truck", "position": "center", "offset": [5, 0, -8], "rotation": 0}
BOXES = {"type": "boxes", "id": "boxes", "position": "center", "offset": [-2.2, 0, 4]}
CAR = {"type": "car", "id": "car", "position": "center", "offset": [4.5, 0, -2], "rotation": 90, "color": "#1c1c1c"}
GOLD = "#ffd23f"
ST = "main_street"
# Restaurant: Tisch 2 steht bei (0, -7); die Jungs stehen davor in einer Reihe
ROW = {"omar": [-1.5, 0, -3.6], "yusuf": [-4.5, 0, -3.6], "deniz": [1.5, 0, -3.6], "ali": [4.5, 0, -3.6]}
BOYS = lambda act="idle", face=0, **kw: [A(k, kw.get(k, act), "center", offset=v, facing=face) for k, v in ROW.items()]
RCAM = lambda at=None: path([0, 6, 10], [0, 5.6, 8.5], [0, 3.2, -4], fov=50, at=at)

# ======================= 1: DIE STADT =======================
sc("hook", "In my town, everyone knows everyone. And inshallah... means no.", ST,
   [A("omar", "wave", "center", offset=[-1.6, 0, 6], facing=0), A("yusuf", "idle", "center", offset=[1.6, 0, 6], facing=0),
    A("townsfolk", "walk", count=12)],
   [path([0, 14, 34], [0, 6, 18], [0, 3.5, 4], fov=50), cam("medium", "omar", at=2.6)],
   effects=[AMB("petals", 60), ct("INSHALLAH = NO", word="no.", color=GOLD, size=6, star=True, dur=1.4, y=0.55)],
   sfx=[snd("whoosh", at=0, volume=0.5), snd("vine_boom", word="no.", volume=0.7)], music="intro")
sc("omar", "This is Omar. Gold chain, fresh beard, and zero euros in his bank account.", ST,
   [A("omar", "flex", "center", offset=[0, 0, 5], facing=0), A("townsfolk", "walk", count=8)],
   [cam("close_up", "omar"), cam("punch_in", "omar", at=2.4)],
   effects=[AMB(), ct("€0.00", word="zero", color="#ff3b3b", size=7, star=True, dur=1.4)],
   sfx=[snd("bling", word="chain,", volume=0.6), snd("sad_trombone", word="zero", volume=0.5)], music="build")
sc("owes", "His friend Yusuf asks: Omar, when do I get my fifty euros back?", ST,
   [A("yusuf", "talk", "center", offset=[1.4, 0, 5], facing=-15), A("omar", "idle", "center", offset=[-1.4, 0, 5], facing=60)],
   [cam("medium", "yusuf"), cam("close_up", "yusuf", at=1.8)],
   effects=[AMB(), ct("€50?", word="fifty", color=GOLD, size=6, dur=1.2, y=0.5)], sfx=[snd("coin", word="fifty", volume=0.6)])
sc("omarline", "Inshallah tomorrow, bro!", ST,
   [A("omar", "talk", "center", offset=[-1.4, 0, 5], facing=20), A("yusuf", "idle", "center", offset=[1.4, 0, 5], facing=-60)],
   [cam("close_up", "omar")],
   effects=[AMB(), ct("INSHALLAH TOMORROW", at=0.2, color=GOLD, size=6, dur=1.6, y=0.55)], voice=OMV)
sc("since", "He's been saying that since 2019.", ST,
   [A("yusuf", "sad", "center", offset=[1.4, 0, 5], facing=0), A("omar", "idle", "center", offset=[-1.4, 0, 5], facing=0)],
   [cam("medium", "yusuf")],
   effects=[AMB(), fx("day_card", "since", text="2019", sub="STILL WAITING", color="#ff6a1f", duration=1.8, y=0.25)],
   sfx=[snd("whoosh", word="since", volume=0.5), snd("sad_trombone", word="2019.", volume=0.4)])
sc("car", "And his BMW? It's at the workshop, bro, it's coming. Also since 2019.", ST,
   [A("omar", "phone", "center", offset=[0, 0, 5], facing=0), A("townsfolk", "walk", count=6)],
   [cam("medium", "omar"), cam("close_up", "omar", at=2.6)],
   effects=[AMB(), ct("WORKSHOP 🔧", word="workshop,", color="#4cc9f0", size=5, dur=1.4, y=0.5),
            ct("2019", word="Also", color="#ff3b3b", size=7, star=True, dur=1.4)],
   sfx=[snd("phone_ring", at=0, volume=0.4), snd("vine_boom", word="Also", volume=0.6)])

# ======================= 2: LUKAS ZIEHT EIN =======================
sc("lukas", "Then Lukas moves in. The only guy on the street who has never heard that word.", ST,
   [A("lukas", "walk", "center", move=[[3, -4], [0, 4]]), A("townsfolk", "idle", count=8)],
   [path([-4, 4.5, 16], [-3, 4.2, 13], [1, 3, -2], fov=48), cam("close_up", "lukas", at=3.0)],
   props=[TRUCK, BOXES],
   effects=[AMB(), ct("NEW GUY", word="Lukas", color="#2ec4b6", size=6, dur=1.2, y=0.55)],
   sfx=[snd("engine", at=0, volume=0.3), snd("pop", word="Lukas", volume=0.6)], music="break")
sc("greet", "The whole street shouts: Salaam alaikum!", ST,
   [A("lukas", "idle", "center", offset=[0, 0, 4], facing=0), A("omar", "wave", "center", offset=[-3, 0, 2], facing=40),
    A("yusuf", "wave", "center", offset=[3, 0, 2], facing=-40), A("townsfolk", "wave", count=10)],
   [cam("wide"), cam("medium", "omar", at=1.6)],
   props=[TRUCK, BOXES],
   effects=[AMB(), ct("SALAAM ALAIKUM!", word="Salaam", color=GOLD, size=6, star=True, dur=1.6, y=0.5)],
   sfx=[snd("crowd_cheer", word="shouts:", volume=0.6)], music="build")
sc("salami", "Salami... a-lie-come? Is that a sandwich?", ST,
   [A("lukas", "shocked", "center", offset=[0, 0, 4], facing=0)],
   [cam("close_up", "lukas"), cam("punch_in", "lukas", at=1.6)],
   props=[BOXES],
   effects=[AMB(), ct("🥪?", word="sandwich?", color="#ffffff", size=7, dur=1.2, y=0.5)],
   sfx=[snd("record_scratch", at=0, volume=0.5), snd("boing", word="sandwich?", volume=0.5)], voice=LUV)
sc("help", "Lukas asks Omar: can you help me carry my boxes on Saturday?", ST,
   [A("lukas", "talk", "center", offset=[1.3, 0, 4], facing=-60), A("omar", "idle", "center", offset=[-1.3, 0, 4], facing=60)],
   [cam("over_shoulder", "lukas"), cam("medium", "omar", at=2.2)],
   props=[BOXES], effects=[AMB()])
sc("inshallah2", "Inshallah, brother!", ST,
   [A("omar", "talk", "center", offset=[-1.3, 0, 4], facing=25), A("lukas", "idle", "center", offset=[1.3, 0, 4], facing=-60)],
   [cam("close_up", "omar")],
   props=[BOXES], effects=[AMB(), ct("INSHALLAH!", at=0.1, color=GOLD, size=6, star=True, dur=1.2, y=0.55)], voice=OMV)
sc("happy", "Lukas is so happy. He thinks that means yes.", ST,
   [A("lukas", "cheer", "center", offset=[1.3, 0, 4], facing=0), A("omar", "idle", "center", offset=[-1.3, 0, 4], facing=60)],
   [cam("medium", "lukas")],
   props=[BOXES], effects=[AMB(), ct("YES?!", word="yes.", color="#7ed957", size=7, star=True, dur=1.2)],
   sfx=[snd("level_up", word="happy.", volume=0.5)])
sc("saturday", "Saturday. Lukas waits. And waits. Nobody comes.", ST,
   [A("lukas", "sad", "center", offset=[0, 0, 4], facing=0)],
   [path([0, 16, 26], [0, 12, 20], [0, 2, 3], fov=46), cam("close_up", "lukas", at=2.6)],
   props=[BOXES, TRUCK],
   effects=[fx("day_card", at=0, text="SATURDAY", sub="10:00 AM", color="#4cc9f0", duration=1.4, y=0.25),
            ct("...", word="Nobody", color="#ffffff", size=8, dur=1.2, y=0.5)],
   sfx=[snd("crickets", at=1.4, volume=0.6), snd("sad_trombone", word="Nobody", volume=0.5)], music="silence")

# ======================= 3: SCHAWARMA =======================
sc("dinner", "That evening, the boys take him out for shawarma.", "restaurant",
   BOYS("laugh") + [A("lukas", "sit", "seat2a", facing=90)],
   [path([6, 8, 14], [4, 6.5, 10], [0, 3, -5], fov=50)],
   effects=[ct("SHAWARMA TIME 🌯", word="shawarma.", color="#ffb703", size=5, dur=1.4, y=0.55)],
   sfx=[snd("crowd", at=0, volume=0.3), snd("pop", word="shawarma.", volume=0.6)], music="build", tod="evening", grade="warm")
sc("bill", "Then the bill comes. And suddenly four guys are fighting over who gets to pay.", "restaurant",
   BOYS("fight") + [A("lukas", "sit", "seat2a", facing=90), A("waiter", "idle", "center", offset=[7, 0, -2], facing=-90)],
   [cam("medium", "waiter"), RCAM(at=1.6)],
   effects=[ct("I PAY!", word="fighting", color=GOLD, size=6, x=-0.25, y=0.45, dur=1.0),
            ct("NO, I PAY!", word="who", color="#ff6b6b", size=6, x=0.2, y=0.3, dur=1.0),
            ct("MOVE!", word="pay.", color="#4cc9f0", size=6, y=0.5, dur=1.0), fx("shake", "fighting", duration=1.2)],
   sfx=[snd("ding", word="bill", volume=0.6), snd("wood_hit", word="fighting", volume=0.6), snd("impact", word="who", volume=0.6),
        snd("crash", word="pay.", volume=0.4)], music="drop", tod="evening", grade="warm")
sc("broke", "Until it turns out... nobody actually has any money.", "restaurant",
   BOYS("still") + [A("lukas", "sit", "seat2a", facing=90)],
   [RCAM(), cam("close_up", "omar", at=2.0)],
   effects=[ct("€0", word="nobody", color="#ff3b3b", size=8, star=True, dur=1.4)],
   sfx=[snd("record_scratch", word="Until", volume=0.6), snd("crickets", word="money.", volume=0.5)], music="silence", tod="evening", grade="warm")
sc("waiter", "Inshallah tomorrow, my friend!", "restaurant",
   [A("omar", "talk", "center", offset=[-1.3, 0, -1], facing=30), A("waiter", "angry", "center", offset=[1.6, 0, -1], facing=-30)],
   [cam("close_up", "omar"), cam("close_up", "waiter", at=1.3)],
   effects=[ct("INSHALLAH TOMORROW", at=0.1, color=GOLD, size=6, dur=1.2, y=0.55), ct("😐", at=1.5, color="#ffffff", size=7, dur=1.0, y=0.5)],
   voice=OMV, tod="evening", grade="warm")
sc("lukaspays", "So Lukas pays for everyone. And now the whole street loves him.", "restaurant",
   BOYS("cheer") + [A("lukas", "flex", "center", offset=[0, 0, 0], facing=0)],
   [cam("medium", "lukas"), RCAM(at=2.0)],
   effects=[fx("money_rain", "pays", duration=2.0), fx("hearts", "loves", target="lukas", duration=2.0)],
   sfx=[snd("cha_ching", word="pays", volume=0.7), snd("crowd_cheer", word="loves", volume=0.6)], music="reveal", tod="evening", grade="warm")
sc("payback", "Bro, I swear, I'll pay you back. Inshallah.", "restaurant",
   [A("omar", "talk", "center", offset=[-1.3, 0, 0], facing=25), A("lukas", "idle", "center", offset=[1.3, 0, 0], facing=-40)],
   [cam("close_up", "omar")],
   effects=[ct("INSHALLAH 🙏", word="Inshallah.", color=GOLD, size=6, dur=1.2, y=0.55)], voice=OMV, tod="evening", grade="warm")

# ======================= 4: TWIST =======================
sc("notebook", "Lukas slowly opens his notebook.", "restaurant",
   [A("lukas", "idle", "center", offset=[1.3, 0, 0], facing=-30), A("omar", "idle", "center", offset=[-1.3, 0, 0], facing=60)],
   [cam("close_up", "lukas")],
   effects=[fx("note_card", "notebook.", offset=-0.4, duration=4.2, title="STREET DICTIONARY",
               lines=["Wallah = I swear", "Yalla = let's go", "Habibi = my friend", "Inshallah = NO"])],
   sfx=[snd("slide_up", word="opens", volume=0.5), snd("vine_boom", word="notebook.", offset=2.4, volume=0.7)],
   music="tension", tod="evening", grade="warm", pause=2.4)
sc("twist", "Inshallah means no... right?", "restaurant",
   [A("lukas", "point", "center", offset=[1.3, 0, 0], facing=-40), A("omar", "shocked", "center", offset=[-1.3, 0, 0], facing=60)],
   [cam("close_up", "lukas"), cam("punch_in", "omar", at=1.4)],
   effects=[ct("😳", at=1.4, color="#ffffff", size=8, dur=1.0, y=0.5)],
   sfx=[snd("vine_boom", at=1.4, volume=0.8)], voice=LUV, tod="evening", grade="warm")
sc("final", "Two weeks in town, and he speaks it better than all of us. And Yusuf's fifty euros? Inshallah tomorrow.", ST,
   [A("lukas", "cheer", "center", offset=[0, 0, 5], facing=0), A("omar", "laugh", "center", offset=[-2.6, 0, 4], facing=20),
    A("yusuf", "sad", "center", offset=[2.6, 0, 4], facing=-20), A("townsfolk", "cheer", count=10)],
   [cam("medium", "lukas"), cam("close_up", "yusuf", at=3.2)],
   effects=[AMB("petals", 60), fx("title_card", "Inshallah", offset=0.2, text="INSHALLAH", sub="MEANS NO", duration=2.6, y=0.3)],
   sfx=[snd("crowd_cheer", at=0, volume=0.5), snd("sad_trombone", word="fifty", volume=0.5), snd("final_hit", word="tomorrow.", volume=0.6)],
   music="reveal", pause=1.4)

LONG = {"hook": 0.4, "omar": 0.3, "since": 0.5, "car": 0.4, "lukas": 0.3, "salami": 0.4, "happy": 0.3, "saturday": 0.6,
        "bill": 0.3, "broke": 0.5, "lukaspays": 0.3, "payback": 0.5, "twist": 0.4}
for d in S:
    d.setdefault("pause_after", LONG.get(d["id"], 0.2))
json.dump(ep, open(os.path.join(EP, "episode.json"), "w"), indent=1, ensure_ascii=False)
print("ok", len(S), "Szenen,", sum(len(s["narration"].split()) for s in S), "Wörter", "(QUICK)" if QUICK else "")
