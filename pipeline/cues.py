"""Zeitpunkte auflösen: "on_word" (an einem gesprochenen Wort) oder "at" (Sekunden ab Szenenbeginn)
→ absolute Sekunden. Ergebnis build/cues.json wird von Renderer (Effekte) und Mix (SFX, Musik) gelesen.
"""
import json
import re
from pathlib import Path

from .paths import build_dir


def _clean(w: str) -> str:
    w = w.lower().strip()
    w = re.sub(r"[^a-z0-9']", "", w)
    return re.sub(r"'s$", "", w).strip("'")


def word_time(scene_t: dict, word: str, nth: int = 1, edge: str = "start") -> float | None:
    """Zeit des n-ten Vorkommens von `word` in der Szene (auch Präfix: "mog" passt auf "mogged")."""
    target = _clean(word)
    hits = []
    for sent in scene_t["sentences"]:
        for w in sent["words"]:
            if _clean(w["text"]) == target:
                hits.append(w)
    if not hits:  # Präfix-Treffer als Rückfall
        for sent in scene_t["sentences"]:
            hits += [w for w in sent["words"] if _clean(w["text"]).startswith(target)]
    if len(hits) < nth:
        return None
    return hits[nth - 1][edge]


def resolve(item: dict, scene_t: dict, visual_start: float) -> float:
    if "on_word" in item:
        t = word_time(scene_t, item["on_word"], item.get("nth", 1))
        if t is None:
            raise SystemExit(f"Szene '{scene_t['id']}': Wort '{item['on_word']}' kommt im Text nicht vor")
        return t + item.get("offset_s", 0.0)
    return visual_start + item.get("at", 0.0)


def build(episode: dict, episode_dir: Path) -> dict:
    out = build_dir(episode_dir)
    timings = json.loads((out / "timings.json").read_text(encoding="utf-8"))
    ts = {s["id"]: s for s in timings["scenes"]}
    voice_end = timings["duration"]
    end_card = episode.get("end_card")
    total = voice_end + (end_card["duration"] if end_card else 0.0)

    sfx, effects, music = [], [], []
    current = None
    for i, sc in enumerate(episode["scenes"]):
        st = ts[sc["id"]]
        vstart = 0.0 if i == 0 else st["start"]
        nxt = episode["scenes"][i + 1] if i + 1 < len(episode["scenes"]) else None
        vend = ts[nxt["id"]]["start"] if nxt else voice_end
        for s in sc.get("sfx", []):
            sfx.append({"name": s["name"], "t": round(resolve(s, st, vstart), 3), "volume": s.get("volume", 1.0)})
        for e in sc.get("effects", []):
            t0 = max(vstart, resolve(e, st, vstart))
            effects.append({**e, "scene": sc["id"], "t": round(t0, 3), "end": round(vend, 3)})
        sec = sc.get("music")
        if sec and sec != current:
            music.append({"t": round(vstart, 3), "section": sec})
            current = sec
        # Schnitte: pro Satz eine Einstellung (wenn "shots" angegeben)
    if episode.get("music", {}).get("track") and not music:
        music.append({"t": 0.0, "section": "drop"})
    if end_card:
        music.append({"t": round(voice_end, 3), "section": "silence"})
        if end_card.get("mode") != "freeze":
            sfx.append({"name": "final_hit", "t": round(voice_end, 3), "volume": 1.0})

    cues = {"voice_end": voice_end, "total": round(total, 3), "sfx": sorted(sfx, key=lambda x: x["t"]),
            "effects": effects, "music": music, "end_card": end_card}
    (out / "cues.json").write_text(json.dumps(cues, indent=2), encoding="utf-8")
    return cues
