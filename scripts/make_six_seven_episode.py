import json, os
MAX = {"skin": "#eac086", "shirt": "#3a86ff", "pants": "#22223b", "hair": "#111111", "hair_style": "cap", "face": "neutral"}
RICH = {"shirt": "#7b2cbf", "pants": "#111111", "chain": "gold", "accessory": "sunglasses"}
ep = {
  "id": "every-time-i-say-six-seven-i-get-rich",
  "title": "In This Town, Every Time I Say Six Seven, I Get Rich",
  "premise": "Standalone: Max discovers that saying 'six seven' makes his money explode. He gets rich, the whole town copies him, and his biggest shout reveals the money was a loan all along.",
  "duration": {"min": 55.5, "max": 57.5},
  "voice": {"name": "am_adam", "speed": 1.1, "lang": "en-us", "pace": "fast"},
  "music": {"track": "synth:fun", "volume": 0.45},
  "caption_keywords": ["six", "seven", "money", "doubles", "dollar", "hundred", "thousand", "rich", "mansion", "sports", "cars",
                        "gold", "chain", "designer", "gary", "town", "flying", "crashed", "counting", "loudest", "minus", "infinity", "loan", "what"],
  "end_card": {"text": "WHAT?!", "duration": 2.4, "mode": "freeze"},
  "cast": [
    {"id": "max", "name": "Max", "role": "hero", "look": MAX},
    {"id": "kid", "name": "Kid", "role": "kid", "look": {"shirt": "#ffbe0b", "pants": "#3d405b", "hair_style": "spiky", "hair": "#7b4b2a", "face": "happy"}},
    {"id": "gary", "name": "Gary", "role": "neighbor", "look": {"skin": "#c68642", "shirt": "#2a9d8f", "pants": "#6c584c", "hair_style": "curly", "hair": "#2b1b10", "accessory": "glasses", "beard": "#2b1b10"}},
    {"id": "grandma", "name": "Grandma", "role": "grandma", "look": {"skin": "#f1c27d", "shirt": "#ff8fab", "pants": "#5e548e", "hair_style": "curly", "hair": "#e9ecef", "accessory": "glasses", "face": "happy"}},
    {"id": "townsfolk", "role": "crowd", "look": {}},
  ],
  "scenes": [],
}
S = ep["scenes"]
def sc(id, narration, setting, chars, shots, effects=None, sfx=None, voice=None, tod="day", music=None, props=None):
    d = {"id": id, "narration": narration, "setting": setting, "time_of_day": tod, "characters": chars, "shots": shots}
    if voice: d["voice"] = voice
    if effects: d["effects"] = effects
    if sfx: d["sfx"] = sfx
    if music: d["music"] = music
    if props: d["props"] = props
    S.append(d)

# 1 HOOK
sc("hook", "In this town, every time I say six seven, my money doubles.", "main_street",
   [{"id": "max", "action": "talk", "facing": "camera", "money": 1}],
   [{"camera": "medium", "focus": "max"}],
   effects=[{"type": "money_set", "target": "max", "value": 1, "low_below": 1000, "at": 0},
            {"type": "comic_text", "text": "SIX SEVEN", "screen": [0, 0.62], "on_word": "seven", "color": "#ffd60a", "size": 8, "duration": 1.2},
            {"type": "shake", "on_word": "doubles"}],
   sfx=[{"name": "whoosh", "at": 0}, {"name": "pop", "on_word": "six"}, {"name": "pop", "on_word": "seven"}, {"name": "vine_boom", "on_word": "doubles"}],
   music="drop")
sc("broke", "Problem is, I only had one dollar.", "main_street",
   [{"id": "max", "action": "sad", "facing": "camera", "money": 1}],
   [{"camera": "close_up", "focus": "max"}],
   effects=[{"type": "money_set", "target": "max", "value": 1, "low_below": 1000, "at": 0},
            {"type": "comic_text", "text": "$1", "screen": [0, 0.55], "on_word": "dollar", "color": "#ff3b3b", "size": 5, "duration": 1.2}],
   sfx=[{"name": "sad_trombone", "on_word": "dollar", "volume": 0.7}], music="break")
# 2 DISCOVERY
sc("ask", "Then a kid asked how many push-ups I can do.", "main_street",
   [{"id": "kid", "action": "talk", "position": "right", "facing": "max"}, {"id": "max", "action": "idle", "position": "left", "facing": "kid", "money": 1}],
   [{"camera": "medium"}],
   effects=[{"type": "money_set", "target": "max", "value": 1, "low_below": 1000, "at": 0}],
   sfx=[{"name": "blip", "on_word": "kid"}], music="build")
sc("say", "Uh... six seven?", "main_street",
   [{"id": "kid", "action": "idle", "position": "right", "facing": "max"}, {"id": "max", "action": "talk", "position": "left", "facing": "kid", "money": 1}],
   [{"camera": "medium"}],
   effects=[{"type": "money_set", "target": "max", "value": 1, "low_below": 1000, "at": 0},
            {"type": "money_set", "target": "max", "value_to": 100000, "duration": 1.0, "on_word": "seven"},
            {"type": "flash", "on_word": "seven", "color": "#fff3b0", "duration": 0.3},
            {"type": "money_rain", "on_word": "seven", "duration": 3}],
   sfx=[{"name": "cha_ching", "on_word": "seven"}, {"name": "coin_pile", "on_word": "seven", "offset_s": 0.3, "volume": 0.7}])
sc("scream", "One hundred thousand dollars?!", "main_street",
   [{"id": "max", "action": "jump", "facing": "camera", "money": 100000}],
   [{"camera": "punch_in", "focus": "max"}],
   effects=[{"type": "money_set", "target": "max", "value": 100000, "low_below": 1000, "at": 0},
            {"type": "action", "target": "max", "action": "shocked", "at": 0}, {"type": "action", "target": "max", "action": "cheer", "on_word": "thousand"},
            {"type": "shake", "on_word": "hundred"}, {"type": "money_rain", "at": 0, "duration": 4}],
   sfx=[{"name": "airhorn", "on_word": "hundred"}], music="drop")
sc("notdouble", "That's not doubling. I wasn't complaining.", "main_street",
   [{"id": "max", "action": "laugh", "facing": "camera", "money": 100000}, {"id": "kid", "action": "shocked", "position": "right", "facing": "max"}],
   [{"camera": "low_angle", "focus": "max"}, {"camera": "close_up", "focus": "max"}],
   effects=[{"type": "money_set", "target": "max", "value": 100000, "low_below": 1000, "at": 0}],
   sfx=[{"name": "record_scratch", "on_word": "doubling", "volume": 0.6}])
# 3 BECOMING RICH (montage)
sc("mansion", "So I bought a mansion.", "mansion",
   [{"id": "max", "action": "cheer", "facing": "camera", "money": 100000, "look": {"accessory": "sunglasses"}}],
   [{"camera": "dolly_out", "focus": "max"}],
   effects=[{"type": "money_set", "target": "max", "value": 100000, "at": 0}, {"type": "money_set", "target": "max", "value": 40000, "on_word": "mansion"},
            {"type": "comic_text", "text": "SOLD!", "pos": [0, 14, -16], "on_word": "mansion", "star": True, "size": 12, "color": "#ff3b3b", "duration": 1.4}],
   sfx=[{"name": "cha_ching", "on_word": "mansion"}, {"name": "vine_boom", "on_word": "mansion", "volume": 0.6}], music="drop")
sc("cars", "Two sports cars.", "boutique",
   [{"id": "max", "action": "point", "position": "left", "facing": "camera", "money": 40000, "look": {"accessory": "sunglasses"}}],
   [{"camera": "orbit"}],
   props=[{"type": "sports_car", "position": "car_stage", "color": "#e63946", "rotation": 25}],
   effects=[{"type": "money_set", "target": "max", "value": 40000, "at": 0}, {"type": "money_set", "target": "max", "value": 15000, "on_word": "cars"},
            {"type": "comic_text", "text": "SOLD!", "pos": [11, 6, 1], "on_word": "cars", "star": True, "size": 7, "color": "#ff3b3b", "duration": 1.2}],
   sfx=[{"name": "car_horn", "on_word": "sports"}, {"name": "cha_ching", "on_word": "cars"}])
sc("chain", "A gold chain so heavy I could barely stand.", "boutique",
   [{"id": "max", "action": "kneel", "facing": "camera", "money": 15000, "look": {"accessory": "sunglasses", "chain": "gold"}}],
   [{"camera": "close_up", "focus": "max"}, {"camera": "wide"}],
   effects=[{"type": "money_set", "target": "max", "value": 15000, "at": 0}, {"type": "money_set", "target": "max", "value": 3000, "on_word": "chain"},
            {"type": "comic_text", "text": "BLING", "screen": [0, 0.55], "on_word": "gold", "color": "#ffd60a", "size": 6, "duration": 1.1}],
   sfx=[{"name": "bling", "on_word": "gold"}, {"name": "boing", "on_word": "heavy"}])
sc("outfit", "And a designer outfit.", "boutique",
   [{"id": "max", "action": "flex", "facing": "camera", "money": 3000, "look": RICH}],
   [{"camera": "low_angle", "focus": "max"}],
   effects=[{"type": "money_set", "target": "max", "value": 3000, "at": 0}, {"type": "money_set", "target": "max", "value": 12, "on_word": "outfit"},
            {"type": "comic_text", "text": "DRIP", "target": "max", "on_word": "designer", "color": "#4cc9f0", "size": 4, "duration": 1.2}],
   sfx=[{"name": "whoosh", "at": 0.05}, {"name": "cha_ching", "on_word": "outfit"}])
sc("refill", "Running low? I just said six seven.", "mansion_interior",
   [{"id": "max", "action": "idle", "facing": "camera", "money": 12, "look": RICH}],
   [{"camera": "medium", "focus": "max"}, {"camera": "punch_in", "focus": "max"}],
   effects=[{"type": "money_set", "target": "max", "value": 12, "low_below": 1000, "at": 0},
            {"type": "action", "target": "max", "action": "cheer", "on_word": "seven"},
            {"type": "money_set", "target": "max", "value_to": 9000000, "duration": 1.0, "on_word": "seven"},
            {"type": "money_rain", "on_word": "seven", "duration": 3}, {"type": "flash", "on_word": "seven", "color": "#fff3b0", "duration": 0.25}],
   sfx=[{"name": "cha_ching", "on_word": "seven"}, {"name": "coin_pile", "on_word": "seven", "offset_s": 0.25, "volume": 0.7}])
# 4 CHAOS
sc("gary", "But my neighbor Gary heard everything.", "main_street",
   [{"id": "gary", "action": "shocked", "position": "sidewalk_right", "facing": "camera"}],
   [{"camera": "close_up", "focus": "gary"}],
   sfx=[{"name": "vine_boom", "on_word": "gary"}], music="build")
sc("garysays", "Six seven!", "main_street",
   [{"id": "gary", "action": "cheer", "position": "center", "facing": "camera"}],
   [{"camera": "low_angle", "focus": "gary"}],
   voice={"name": "am_michael", "speed_factor": 1.0},
   effects=[{"type": "money_rain", "on_word": "seven", "duration": 3}, {"type": "flash", "on_word": "seven", "color": "#fff3b0", "duration": 0.25},
            {"type": "comic_text", "text": "$$$", "target": "gary", "on_word": "seven", "color": "#7CFF4F", "size": 4, "duration": 1.0}],
   sfx=[{"name": "cha_ching", "on_word": "seven"}])
sc("whole", "By lunch, the whole town was screaming it.", "main_street",
   [{"id": "townsfolk", "action": "six_seven", "count": 18}, {"id": "gary", "action": "six_seven", "position": "right", "facing": "camera"}, {"id": "max", "action": "shocked", "position": "front", "facing": "camera", "look": RICH}],
   [{"camera": "drone"}],
   sfx=[{"name": "airhorn", "on_word": "town"}], music="drop")
sc("chant", "Six seven! Six seven! Six seven!", "main_street",
   [{"id": "townsfolk", "action": "six_seven", "count": 18}, {"id": "gary", "action": "six_seven", "position": "center", "facing": "camera"}],
   [{"camera": "dutch"}],
   voice={"name": "am_puck", "speed_factor": 1.15},
   effects=[{"type": "money_rain", "at": 0, "duration": 4, "wind": 3, "count": 220}],
   sfx=[{"name": "pop", "on_word": "six"}, {"name": "pop", "on_word": "six", "nth": 2}, {"name": "pop", "on_word": "six", "nth": 3}])
sc("flying", "Money was flying through the streets.", "main_street",
   [{"id": "townsfolk", "action": "cheer", "count": 16}, {"id": "max", "action": "shocked", "facing": "camera", "look": RICH}],
   [{"camera": "tracking", "focus": "max"}],
   effects=[{"type": "money_rain", "at": 0, "duration": 4, "wind": 5, "count": 260}],
   sfx=[{"name": "whoosh", "at": 0.1}, {"name": "coin_pile", "on_word": "flying", "volume": 0.6}])
sc("grandma", "Grandma bought a helicopter.", "main_street",
   [{"id": "grandma", "action": "cheer", "position": "left", "facing": "camera"}, {"id": "townsfolk", "action": "six_seven", "count": 12}],
   [{"camera": "low_angle", "focus": "grandma"}],
   props=[{"type": "helicopter", "id": "heli", "position": "back", "offset": [4, 0, -6]}],
   effects=[{"type": "land", "target": "heli", "at": 0, "duration": 2.2, "height": 22},
            {"type": "comic_text", "text": "YOLO", "target": "grandma", "on_word": "helicopter", "color": "#ff006e", "size": 4, "duration": 1.1}],
   sfx=[{"name": "whoosh", "on_word": "grandma"}, {"name": "airhorn", "on_word": "helicopter", "volume": 0.7}])
sc("crash", "Two drivers crashed because they were busy counting.", "main_street",
   [{"id": "max", "action": "shocked", "position": "front_left", "facing": "camera", "look": RICH}],
   [{"camera": "wide"}],
   effects=[{"type": "car_crash", "pos": [0, 0, -14], "on_word": "crashed", "offset_s": -1.3, "duration": 1.3, "colors": ["#ffbe0b", "#3a86ff"]},
            {"type": "comic_text", "text": "CRASH!", "pos": [0, 9, -14], "on_word": "crashed", "star": True, "size": 12, "color": "#ff3b3b", "duration": 1.6},
            {"type": "shake", "on_word": "crashed"}],
   sfx=[{"name": "car_horn", "at": 0.3}, {"name": "crash", "on_word": "crashed"}, {"name": "boing", "on_word": "crashed", "offset_s": 0.35}])
sc("chaos", "The whole town lost its mind.", "main_street",
   [{"id": "townsfolk", "action": "run", "count": 14}, {"id": "max", "action": "shocked", "facing": "camera", "look": RICH}],
   [{"camera": "dolly_out", "focus": "max"}],
   effects=[{"type": "money_rain", "at": 0, "duration": 3, "wind": 4, "count": 200}, {"type": "shake", "on_word": "mind"}],
   sfx=[{"name": "honk", "at": 0.2}, {"name": "alarm", "on_word": "mind", "volume": 0.5}])
# 5 THE BIGGEST MISTAKE
sc("roof", "So I climbed onto my mansion and said it louder than ever.", "mansion_roof",
   [{"id": "max", "action": "idle", "facing": "camera", "look": RICH, "money": 9000000}],
   [{"camera": "drone"}, {"camera": "low_angle", "focus": "max"}],
   effects=[{"type": "money_set", "target": "max", "value": 9000000, "at": 0}],
   sfx=[{"name": "riser", "on_word": "louder"}], tod="evening", music="tension")
sc("shout", "Siiiix... seveeeen!", "mansion_roof",
   [{"id": "max", "action": "cheer", "facing": "camera", "look": RICH}],
   [{"camera": "low_angle", "focus": "max"}, {"camera": "wide"}],
   voice={"speed_factor": 0.8, "phonemes": "sˈɪɪɪɪks... sˈɛɛɛɛvən!"},
   effects=[{"type": "explosion", "pos": [0, 30, -70], "scale": 5, "color": "#ffcc33", "on_word": "seveeeen"},
            {"type": "flash", "on_word": "seveeeen", "color": "#ffe08a", "duration": 0.6},
            {"type": "shake", "on_word": "seveeeen"}, {"type": "money_rain", "on_word": "seveeeen", "duration": 3, "count": 200}],
   sfx=[{"name": "explosion", "on_word": "seveeeen"}, {"name": "bass_drop", "on_word": "seveeeen", "volume": 0.8}], tod="evening", music="drop")
# 6 TWIST
sc("check", "Then I checked my bank account.", "mansion_roof",
   [{"id": "max", "action": "idle", "facing": "camera", "look": RICH, "money": 9000000}],
   [{"camera": "rank_shot", "focus": "max"}],
   effects=[{"type": "money_set", "target": "max", "value": 9000000, "at": 0}],
   sfx=[{"name": "blip", "on_word": "checked"}], tod="evening", music="break")
sc("minus", "Minus infinity dollars.", "mansion_roof",
   [{"id": "max", "action": "shocked", "facing": "camera", "look": RICH, "money": 9000000}],
   [{"camera": "rank_shot", "focus": "max"}],
   effects=[{"type": "money_set", "target": "max", "value": 9000000, "at": 0}, {"type": "money_set", "target": "max", "mode": "minus_infinite", "on_word": "minus"},
            {"type": "glitch", "on_word": "minus", "duration": 0.4}, {"type": "shake", "on_word": "infinity"}],
   sfx=[{"name": "alarm", "on_word": "minus"}, {"name": "vine_boom", "on_word": "infinity"}], tod="evening", music="reveal")
sc("loan", "Turns out it was never free money. It was a loan.", "mansion_roof",
   [{"id": "max", "action": "sad", "facing": "camera", "look": RICH, "money": 9000000}],
   [{"camera": "medium", "focus": "max"}, {"camera": "close_up", "focus": "max"}],
   effects=[{"type": "money_set", "target": "max", "mode": "minus_infinite", "at": 0},
            {"type": "comic_text", "text": "LOAN", "screen": [0, 0.5], "on_word": "loan", "star": True, "color": "#ff3b3b", "size": 8, "duration": 1.3}],
   sfx=[{"name": "sad_trombone", "on_word": "loan"}], tod="evening", music="break")
sc("what", "Wait... WHAT?!", "mansion_roof",
   [{"id": "max", "action": "shocked", "facing": "camera", "look": RICH, "money": 9000000}],
   [{"camera": "close_up", "focus": "max"}],
   voice={"speed_factor": 1.0},
   effects=[{"type": "money_set", "target": "max", "mode": "minus_infinite", "at": 0},
            {"type": "freeze", "on_word": "what", "offset_s": 0.15}, {"type": "flash", "on_word": "what", "offset_s": 0.15, "duration": 0.3}],
   sfx=[{"name": "record_scratch", "on_word": "what", "offset_s": 0.15}, {"name": "vine_boom", "on_word": "what", "offset_s": 0.2}], tod="evening", music="silence")
json.dump(ep, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "every-time-i-say-six-seven-i-get-rich", "episode.json"), "w"), indent=2, ensure_ascii=False)
print(len(S), sum(len(s["narration"].split()) for s in S))
