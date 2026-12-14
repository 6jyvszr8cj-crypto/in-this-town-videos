"""Sprecherstimme mit Kokoro (lokal, kostenlos) erzeugen.

Jeder Satz wird einzeln vertont. Daraus ergeben sich exakte Satz- und
Szenenzeiten; Wortzeiten werden innerhalb eines Satzes nach Silben geschätzt.
Ergebnis: build/voice.wav und build/timings.json
"""
import json
import re
from pathlib import Path

import numpy as np
import soundfile as sf

from .paths import KOKORO_MODEL, KOKORO_VOICES, SAMPLE_RATE, build_dir

LEAD_IN = 0.3          # Stille am Anfang des Videos
SENTENCE_GAP = 0.22    # Pause zwischen Sätzen derselben Szene
DEFAULT_SCENE_PAUSE = 0.35
EDGE_PAD = 0.04        # Rand, der beim Stille-Trimmen stehen bleibt

_kokoro = None


def _engine():
    global _kokoro
    if _kokoro is None:
        if not KOKORO_MODEL.exists():
            raise SystemExit("Kokoro-Modell fehlt. Bitte zuerst scripts/setup.sh ausführen.")
        from kokoro_onnx import Kokoro
        _kokoro = Kokoro(str(KOKORO_MODEL), str(KOKORO_VOICES))
    return _kokoro


def split_sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.!?])\s+", text.strip())
    return [p for p in parts if p]


def _syllables(word: str) -> int:
    w = re.sub(r"[^a-z0-9]", "", word.lower())
    if not w:
        return 0
    if w.isdigit():
        return 2 * len(w)
    groups = re.findall(r"[aeiouy]+", w)
    n = len(groups)
    if w.endswith("e") and not w.endswith(("le", "ee")) and n > 1:
        n -= 1
    return max(1, n)


def _word_timings(sentence: str, start: float, end: float) -> list[dict]:
    words = sentence.split()
    weights = []
    for w in words:
        wt = _syllables(w) + 0.3
        if re.search(r"[,;:]$", w):
            wt += 0.8  # Komma-Pause gehört zum Wort davor
        weights.append(wt)
    total = sum(weights) or 1.0
    out, t = [], start
    for w, wt in zip(words, weights):
        d = (end - start) * wt / total
        out.append({"text": w, "start": round(t, 3), "end": round(t + d, 3)})
        t += d
    return out


def _trim(samples: np.ndarray, thresh: float = 0.008) -> np.ndarray:
    idx = np.where(np.abs(samples) > thresh)[0]
    if len(idx) == 0:
        return samples
    pad = int(EDGE_PAD * SAMPLE_RATE)
    return samples[max(0, idx[0] - pad): min(len(samples), idx[-1] + pad)]


def synthesize(episode: dict, episode_dir: Path, speed: float | None = None) -> dict:
    v = episode["voice"]
    speed = speed if speed is not None else v["speed"]
    k = _engine()
    out = build_dir(episode_dir)

    chunks = [np.zeros(int(LEAD_IN * SAMPLE_RATE), dtype=np.float32)]
    t = LEAD_IN
    scenes = []
    for scene in episode["scenes"]:
        s_start = t
        sentences = []
        parts = split_sentences(scene["narration"])
        for i, sent in enumerate(parts):
            audio, sr = k.create(sent, voice=v["name"], speed=speed, lang=v["lang"])
            assert sr == SAMPLE_RATE, sr
            audio = _trim(np.asarray(audio, dtype=np.float32))
            dur = len(audio) / SAMPLE_RATE
            sentences.append({
                "text": sent,
                "start": round(t, 3),
                "end": round(t + dur, 3),
                "words": _word_timings(sent, t + EDGE_PAD, t + dur - EDGE_PAD),
            })
            chunks.append(audio)
            t += dur
            gap = SENTENCE_GAP if i < len(parts) - 1 else scene.get("pause_after", DEFAULT_SCENE_PAUSE)
            chunks.append(np.zeros(int(gap * SAMPLE_RATE), dtype=np.float32))
            t += gap
        scenes.append({"id": scene["id"], "start": round(s_start, 3), "end": round(t, 3), "sentences": sentences})

    wav = np.concatenate(chunks)
    duration = len(wav) / SAMPLE_RATE
    sf.write(out / "voice.wav", wav, SAMPLE_RATE, subtype="PCM_16")
    timings = {
        "episode": episode["id"],
        "voice": {**v, "speed": round(speed, 3)},
        "sample_rate": SAMPLE_RATE,
        "duration": round(duration, 3),
        "scenes": scenes,
    }
    (out / "timings.json").write_text(json.dumps(timings, indent=2), encoding="utf-8")
    return timings


def _fixed_pauses(episode: dict) -> float:
    return LEAD_IN + sum(
        (len(split_sentences(s["narration"])) - 1) * SENTENCE_GAP + s.get("pause_after", DEFAULT_SCENE_PAUSE)
        for s in episode["scenes"]
    )


def synthesize_fit(episode: dict, episode_dir: Path, rounds: int = 3) -> dict:
    """Vertont und passt das Sprechtempo an, bis die Länge in [duration.min, duration.max] liegt.

    Liegt die Länge schon im Bereich, bleibt das Tempo aus episode.json unverändert.
    Das Tempo bleibt im natürlichen Bereich 0.85–1.25; reicht das nicht, muss
    der Text gekürzt bzw. verlängert werden (Warnung).
    """
    lo, hi = episode["duration"]["min"], episode["duration"]["max"]
    speed = episode["voice"]["speed"]
    timings = synthesize(episode, episode_dir, speed)
    pauses = _fixed_pauses(episode)
    for _ in range(rounds):
        dur = timings["duration"]
        if lo <= dur <= hi:
            break
        # knapp innerhalb der Grenze zielen, damit Rundungen nicht wieder herausfallen
        target = hi - 1.0 if dur > hi else lo + 1.0
        new_speed = speed * (dur - pauses) / max(1.0, target - pauses)
        new_speed = min(1.25, max(0.85, new_speed))
        if abs(new_speed - speed) < 0.005:
            break
        speed = new_speed
        timings = synthesize(episode, episode_dir, speed)
    dur = timings["duration"]
    if not lo <= dur <= hi:
        hint = "kürzen" if dur > hi else "verlängern"
        print(f"⚠️  Länge {dur:.1f}s liegt außerhalb {lo}–{hi}s – Text {hint}.")
    return timings
