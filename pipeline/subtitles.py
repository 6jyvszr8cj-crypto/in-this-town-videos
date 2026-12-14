"""Untertitel im Shorts-Stil (.ass) aus build/timings.json erzeugen.

- Großbuchstaben, fette Schrift, dicke Kontur
- 1–3 Wörter gleichzeitig, das gesprochene Wort ist gelb hervorgehoben
- Position etwas unterhalb der Mitte (frei von TikTok-/Shorts-Bedienelementen)
"""
import json
from pathlib import Path

from .paths import HEIGHT, WIDTH, build_dir

MAX_WORDS = 3
MAX_CHARS = 16
HOLD_GAP = 0.35  # kurze Lücken überbrücken, damit Untertitel nicht flackern

WHITE = "&H00FFFFFF"
HIGHLIGHT = "&H0000E5FF"  # Gelb (#FFE500) im BGR-Format von ASS

HEADER = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {WIDTH}
PlayResY: {HEIGHT}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Main,Inter ExtraBold,104,{WHITE},{WHITE},&H00000000,&H80000000,0,0,0,0,100,100,1,0,1,8,4,2,60,60,640,1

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


def _chunks(words: list[dict]) -> list[list[dict]]:
    out, cur = [], []
    for w in words:
        text = " ".join(x["text"] for x in cur + [w])
        if cur and (len(cur) >= MAX_WORDS or len(text) > MAX_CHARS):
            out.append(cur)
            cur = []
        cur.append(w)
        if w["text"].endswith((",", ";", ":")):  # an Kommas umbrechen
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return out


def build(episode_dir: Path) -> Path:
    out = build_dir(episode_dir)
    timings = json.loads((out / "timings.json").read_text(encoding="utf-8"))

    chunks = []
    for scene in timings["scenes"]:
        for sent in scene["sentences"]:
            chunks.extend(_chunks(sent["words"]))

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
                parts.append(f"{{\\c{HIGHLIGHT}}}{t}{{\\c{WHITE}}}" if j == wi else t)
            pop = "{\\fscx88\\fscy88\\t(0,80,\\fscx100\\fscy100)}" if wi == 0 else ""
            lines.append(f"Dialogue: 0,{_ts(start)},{_ts(end)},Main,,0,0,0,,{pop}{' '.join(parts)}")

    path = out / "subtitles.ass"
    path.write_text(HEADER + "\n".join(lines) + "\n", encoding="utf-8")
    return path
