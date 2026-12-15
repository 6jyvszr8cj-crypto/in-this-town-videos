"""Untertitel im Shorts-Stil (.ass) aus build/timings.json erzeugen.

- Großbuchstaben, fette Schrift, dicke Kontur
- 1–3 Wörter gleichzeitig; das gesprochene Wort springt kurz größer heraus
- wichtige Wörter (caption_keywords) sind immer gelb; ohne Liste wird das
  gesprochene Wort gelb (Karaoke-Stil)
- optionaler Abspann (end_card): großer Text auf Schwarz nach dem letzten Satz
- Position etwas unterhalb der Mitte (frei von TikTok-/Shorts-Bedienelementen)
"""
import json
import re
from pathlib import Path

from .paths import HEIGHT, WIDTH, build_dir

MAX_WORDS = 3
MAX_CHARS = 14
HOLD_GAP = 0.35  # kurze Lücken überbrücken, damit Untertitel nicht flackern

WHITE = "&H00FFFFFF"
HIGHLIGHT = "&H0000E5FF"  # Gelb (#FFE500) im BGR-Format von ASS
RED = "&H003B3BFF"  # Rot (#FF3B3B)

HEADER = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {WIDTH}
PlayResY: {HEIGHT}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Main,Inter ExtraBold,116,{WHITE},{WHITE},&H00000000,&H80000000,0,0,0,0,100,100,1,0,1,9,5,2,50,50,640,1
Style: End,Inter ExtraBold,150,{WHITE},{WHITE},&H00000000,&H00000000,0,0,0,0,100,100,2,0,1,6,0,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""


def _ts(t: float) -> str:
    cs = max(0, int(round(t * 100)))
    h, cs = divmod(cs, 360000)
    m, cs = divmod(cs, 6000)
    s, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def _clean(word: str) -> str:
    # Satzzeichen am Ende behalten wir nur bei ? und !
    w = word.upper().replace("{", "(").replace("}", ")")
    return w.rstrip(".,;:") if not w.endswith(("?", "!")) else w


def _chunks(words: list[dict], max_words: int = MAX_WORDS) -> list[list[dict]]:
    out, cur = [], []
    for w in words:
        text = " ".join(x["text"] for x in cur + [w])
        if cur and (len(cur) >= max_words or len(text) > MAX_CHARS):
            out.append(cur)
            cur = []
        cur.append(w)
        if w["text"].endswith((",", ";", ":")):  # an Kommas umbrechen
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return out


def _key(word: str) -> str:
    w = re.sub(r"[^a-z0-9']", "", word.lower())
    return re.sub(r"'s$", "", w).strip("'")


def build(episode_dir: Path, episode: dict | None = None) -> Path:
    out = build_dir(episode_dir)
    timings = json.loads((out / "timings.json").read_text(encoding="utf-8"))
    if episode is None:
        f = episode_dir / "episode.json"
        episode = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
    keywords = {_key(k) for k in episode.get("caption_keywords", [])}
    red = {_key(k) for k in episode.get("caption_keywords_red", [])}
    keywords |= red

    chunks = []
    for scene in timings["scenes"]:
        for sent in scene["sentences"]:
            # Stil-Leitfaden: wenige Wörter gleichzeitig (episode.captions.max_words, Standard 3)
            chunks.extend(_chunks(sent["words"], (episode.get("captions") or {}).get("max_words", MAX_WORDS)))

    lines = []
    for ci, chunk in enumerate(chunks):
        next_start = chunks[ci + 1][0]["start"] if ci + 1 < len(chunks) else None
        chunk_end = chunk[-1]["end"]
        if next_start is not None and next_start - chunk_end < HOLD_GAP:
            chunk_end = next_start
        for wi, word in enumerate(chunk):
            start = word["start"]
            end = chunk[wi + 1]["start"] if wi + 1 < len(chunk) else chunk_end
            parts = []
            for j, w in enumerate(chunk):
                t = _clean(w["text"])
                yellow = _key(w["text"]) in keywords if keywords else j == wi
                col = (RED if _key(w["text"]) in red else HIGHLIGHT) if yellow else WHITE
                if j == wi:  # gesprochenes Wort: kurzer Pop
                    t = f"{{\\c{col}\\fscx118\\fscy118\\t(0,120,\\fscx106\\fscy106)}}{t}{{\\c{WHITE}\\fscx100\\fscy100}}"
                elif yellow:
                    t = f"{{\\c{col}}}{t}{{\\c{WHITE}}}"
                parts.append(t)
            pop = ""
            lines.append(f"Dialogue: 0,{_ts(start)},{_ts(end)},Main,,0,0,0,,{pop}{' '.join(parts)}")

    card = episode.get("end_card")
    if card:
        t0 = timings["duration"]
        t1 = t0 + card.get("duration", 3.0)
        text = card.get("text", "").upper().replace("\n", "\\N")
        if text and card.get("mode") == "freeze":  # Text groß über dem Standbild (gelb, unten)
            lines.append(f"Dialogue: 1,{_ts(t0)},{_ts(t1)},Main,,0,0,0,,"
                         f"{{\\c{HIGHLIGHT}\\fscx150\\fscy150\\t(0,200,\\fscx120\\fscy120)}}{text}")
        elif text:
            lines.append(f"Dialogue: 1,{_ts(t0 + 0.35)},{_ts(t1)},End,,0,0,0,,"
                         f"{{\\fad(120,0)\\fscx140\\fscy140\\t(0,260,\\fscx100\\fscy100)}}{text}")

    path = out / "subtitles.ass"
    path.write_text(HEADER + "\n".join(lines) + "\n", encoding="utf-8")
    return path
