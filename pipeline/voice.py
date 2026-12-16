"""Sprecherstimme mit Kokoro (lokal, kostenlos) erzeugen.

Jeder Satz wird einzeln vertont. Daraus ergeben sich exakte Satz- und
Szenenzeiten. Wortzeiten innerhalb eines Satzes: Jedes Wort wird zusätzlich
einzeln vertont (relative Länge), und Sprechpausen im Satz-Audio werden an
den Satzzeichen (Komma usw.) eingerastet.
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
PACES = {  # (Vorlauf, Satzpause, Szenenpause)
    "normal": (LEAD_IN, SENTENCE_GAP, DEFAULT_SCENE_PAUSE),
    "fast": (0.15, 0.1, 0.2),
    "natural": (0.2, 0.15, 0.28),   # wie ein YouTuber: fließend, Pausen leicht unregelmäßig
}
# Erzählhaltung je Szene (scene.emotion): (Tempo-Faktor, Tonhöhe in Halbtönen, Lautstärke dB, Pausen-Faktor)
EMOTIONS = {
    "neutral":    (1.00, 0.0, 0.0, 1.0),
    "warm":       (0.96, 0.0, -1.0, 1.1),
    "mysterious": (0.93, -0.6, -2.0, 1.25),
    "suspense":   (0.90, -0.8, -3.0, 1.4),
    "funny":      (1.05, 0.8, 0.0, 0.85),
    "excited":    (1.07, 1.2, 1.0, 0.75),
    "surprised":  (1.04, 1.5, 1.5, 0.9),
    "scared":     (1.05, 1.0, 0.0, 0.8),
    "confused":   (0.97, 0.6, -0.5, 1.1),
    "frustrated": (1.04, 0.4, 1.0, 0.9),
}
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


_styles: dict = {}


def _style(name: str):
    """Kokoro-Stimme oder Mischung, z. B. "am_fenrir*0.7+am_puck*0.3" (eigene, neue Stimme)."""
    if "+" not in name and "*" not in name:
        return name
    if name not in _styles:
        parts = [p.strip().split("*") for p in name.split("+")]
        total = sum(float(w) if len(p) > 1 else 1.0 for p in parts for w in [p[-1]])
        _styles[name] = sum((float(p[1]) if len(p) > 1 else 1.0) / total * _engine().get_voice_style(p[0]) for p in parts)
    return _styles[name]


def _shift(audio: np.ndarray, semitones: float) -> np.ndarray:
    """Tonhöhe ändern ohne Micky-Maus-Effekt (Formanten bleiben, Länge bleibt) – ffmpeg rubberband."""
    if abs(semitones) < 0.05 or len(audio) < 256:
        return audio
    import subprocess
    ratio = 2 ** (semitones / 12)
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "f32le", "-ar", str(SAMPLE_RATE), "-ac", "1", "-i", "pipe:0",
         "-af", f"rubberband=pitch={ratio:.5f}:formant=preserved:pitchq=quality", "-f", "f32le", "pipe:1"],
        input=np.asarray(audio, dtype=np.float32).tobytes(), capture_output=True)
    if res.returncode:
        raise SystemExit("ffmpeg rubberband fehlgeschlagen: " + res.stderr.decode()[-300:])
    out = np.frombuffer(res.stdout, dtype=np.float32)
    return out if len(out) else audio


def _jitter(*key) -> float:
    """Deterministische Zufallszahl in [-1, 1] (gleiche Episode → gleiche Stimme)."""
    import zlib
    return (zlib.crc32("|".join(map(str, key)).encode()) % 20001) / 10000 - 1


# ---------- Chatterbox (natürlichere Stimme, MIT-Lizenz, läuft lokal in tools/cbenv) ----------
CB_PY = Path(__file__).resolve().parent.parent / "tools" / "cbenv" / "bin" / "python"
CB_JOB = Path(__file__).resolve().parent.parent / "tools" / "chatterbox_job.py"
# Emotion → Ausdrucksstärke (exaggeration) und Führung (cfg_weight: niedriger = lockerer, lebendiger)
CB_EMOTION = {
    "neutral": (0.5, 0.5), "warm": (0.45, 0.5), "mysterious": (0.4, 0.5), "suspense": (0.35, 0.55),
    "funny": (0.7, 0.35), "excited": (0.8, 0.3), "surprised": (0.85, 0.3), "scared": (0.75, 0.35),
    "confused": (0.55, 0.45), "frustrated": (0.7, 0.35),
}


# Turbo-Modell: Emotions-Marken (vom Modell gelernt, klingen menschlicher als künstliche Tonhöhen-/Tempoänderung)
CB_TAG = {
    "excited": "[happy]", "funny": "[happy]", "warm": "[happy]", "surprised": "[surprised]", "scared": "[fear]",
    "frustrated": "[angry]", "suspense": "[dramatic]", "mysterious": "[dramatic]", "confused": "[surprised]",
}


def _cb_key(text: str, sv: dict, emotion: str) -> dict:
    import hashlib
    ex, cfg = CB_EMOTION.get(emotion, CB_EMOTION["neutral"])
    ex = sv.get("exaggeration", ex) if emotion == "neutral" else ex * sv.get("exaggeration_scale", 1.0)
    prompt = str((Path(__file__).resolve().parent.parent / sv["prompt"]).resolve()) if sv.get("prompt") else None
    job = {"text": text, "prompt": prompt, "exaggeration": round(min(1.2, ex), 3), "cfg_weight": cfg,
           "temperature": sv.get("temperature", 0.8), "seed": sv.get("seed", 7)}
    if sv.get("model") == "turbo":
        tag = sv.get("tag", CB_TAG.get(emotion, sv.get("default_tag", "")))
        if tag:
            job["tag"] = tag
    job["key"] = hashlib.sha1(json.dumps([job, sv.get("model", "standard")], sort_keys=True).encode()).hexdigest()[:16]
    return job


def _chatterbox_prepare(episode: dict, cache: Path) -> dict:
    """Alle Chatterbox-Sätze der Episode in einem Lauf erzeugen (Modell nur einmal laden). Ergebnis: key → Pfad."""
    import subprocess
    v = episode["voice"]
    jobs, models = {}, set()
    for scene in episode["scenes"]:
        sv = {**v, **scene.get("voice", {})}
        if sv.get("engine") != "chatterbox":
            continue
        emotion = scene.get("emotion") or sv.get("emotion") or "neutral"
        for sent in split_sentences(scene["narration"]):
            j = _cb_key(sent, sv, emotion)
            j["out"] = str(cache / f"{j['key']}.wav")
            jobs[j["key"]] = j
            models.add(sv.get("model", "standard"))
    if not jobs:
        return {}
    if not CB_PY.exists():
        raise SystemExit("Chatterbox fehlt: tools/cbenv einrichten (siehe README, Abschnitt Stimme).")
    cache.mkdir(parents=True, exist_ok=True)
    todo = [j for j in jobs.values() if not Path(j["out"]).exists()]
    if todo:
        print(f"🗣️  Chatterbox: {len(todo)} Sätze (CPU, kann einige Minuten dauern) …", flush=True)
        spec = cache / "job.json"
        spec.write_text(json.dumps({"model": sorted(models)[0], "jobs": todo}), encoding="utf-8")
        res = subprocess.run([str(CB_PY), str(CB_JOB), str(spec)])
        if res.returncode:
            raise SystemExit("Chatterbox fehlgeschlagen.")
    return {k: j["out"] for k, j in jobs.items()}


def _squeeze_silence(audio: np.ndarray, max_gap: float = 0.3) -> np.ndarray:
    """Lange Sprechpausen innerhalb eines Satzes (Chatterbox bei "…") auf max_gap kürzen."""
    hop = int(0.01 * SAMPLE_RATE)
    n = len(audio) // hop
    if n < 10:
        return audio
    rms = np.sqrt(np.mean(audio[: n * hop].reshape(n, hop) ** 2, axis=1))
    quiet = rms < max(2e-4, 0.05 * float(np.percentile(rms, 90)))
    keep = np.ones(len(audio), dtype=bool)
    i, lim = 0, int(max_gap / 0.01)
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            if j - i > lim:
                a = (i + lim // 2) * hop
                b = (j - lim // 2) * hop
                keep[a:b] = False
            i = j
        else:
            i += 1
    return audio[keep]


def _tempo(audio: np.ndarray, factor: float) -> np.ndarray:
    """Sprechtempo ändern, Tonhöhe bleibt (rubberband)."""
    if abs(factor - 1) < 0.01:
        return audio
    import subprocess
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "f32le", "-ar", str(SAMPLE_RATE), "-ac", "1", "-i", "pipe:0",
         "-af", f"rubberband=tempo={factor:.4f}:pitchq=quality:transients=smooth", "-f", "f32le", "pipe:1"],
        input=np.asarray(audio, dtype=np.float32).tobytes(), capture_output=True)
    out = np.frombuffer(res.stdout, dtype=np.float32)
    return out if res.returncode == 0 and len(out) else audio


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


_word_cache: dict = {}


def _clean_word(word: str) -> str:
    return re.sub(r"[^A-Za-z0-9']", "", word)


def _word_len(word: str, v: dict) -> float:
    """Länge des einzeln gesprochenen Wortes (Tempo 1.0) – Gewicht für die Verteilung."""
    w = _clean_word(word)
    if not w:
        return 0.05
    key = (w.lower(), v["name"], v["lang"])
    if key not in _word_cache:
        try:
            audio, _ = _engine().create(w, voice=_style(v["name"]), speed=1.0, lang=v["lang"])
            d = len(_trim(np.asarray(audio, dtype=np.float32), 0.01)) / SAMPLE_RATE
            _word_cache[key] = max(0.06, d - 0.08)  # Ein-/Ausschwingen des Einzelworts abziehen
        except Exception:
            _word_cache[key] = 0.07 * (_syllables(w) + 0.3)
    return _word_cache[key]


def _pauses(audio: np.ndarray, min_len: float = 0.11) -> list[tuple[float, float]]:
    """Stille Stellen innerhalb des (getrimmten) Satz-Audios in Sekunden."""
    hop = int(0.01 * SAMPLE_RATE)
    n = len(audio) // hop
    if n < 3:
        return []
    rms = np.sqrt(np.mean(audio[: n * hop].reshape(n, hop) ** 2, axis=1))
    quiet = rms < max(1e-4, 0.06 * float(np.percentile(rms, 90)))
    out, i = [], 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            a, b = i * 0.01, j * 0.01
            if b - a >= min_len and a > 0.15 and b < n * 0.01 - 0.15:
                out.append((a, b))
            i = j
        else:
            i += 1
    return out


def _spread(words: list[str], weights: list[float], start: float, end: float) -> list[dict]:
    total = sum(weights) or 1.0
    out, t = [], start
    for w, wt in zip(words, weights):
        d = (end - start) * wt / total
        out.append({"text": w, "start": round(t, 3), "end": round(t + d, 3)})
        t += d
    return out


def _word_timings(sentence: str, start: float, end: float, audio: np.ndarray | None = None, v: dict | None = None) -> list[dict]:
    words = sentence.split()
    if v is None or audio is None:
        weights = [_syllables(w) + 0.3 + (0.8 if re.search(r"[,;:]$", w) else 0) for w in words]
        return _spread(words, weights, start, end)
    weights = [_word_len(w, v) for w in words]
    # Wortgrenzen mit Satzzeichen, an denen eine Pause zu erwarten ist
    breaks = [i for i, w in enumerate(words[:-1]) if re.search(r"[,;:\u2014\-\"\u201d]$", w)]
    pauses = _pauses(audio)
    # jede Satzzeichen-Grenze nur an eine Pause in der Nähe der erwarteten Stelle einrasten
    span = end - start
    cum = np.cumsum(weights) / (sum(weights) or 1.0)
    matched, used = [], set()
    for bi in breaks:
        expect = cum[bi] * span + EDGE_PAD
        best = min(((abs((pa + pb) / 2 - expect), k) for k, (pa, pb) in enumerate(pauses) if k not in used), default=None)
        if best and best[0] < 0.22 * span:
            used.add(best[1])
            matched.append((bi, pauses[best[1]]))
    matched.sort(key=lambda m: m[1][0])
    if matched and all(a[0] < b[0] for a, b in zip(matched, matched[1:])):
        out, seg_start, wi = [], start, 0
        for bi, (pa, pb) in matched:
            out += _spread(words[wi: bi + 1], weights[wi: bi + 1], seg_start, start - EDGE_PAD + pa)
            seg_start, wi = start - EDGE_PAD + pb, bi + 1
        out += _spread(words[wi:], weights[wi:], seg_start, end)
        return out
    weights = [wt + (0.25 if re.search(r"[,;:]$", w) else 0) for w, wt in zip(words, weights)]
    return _spread(words, weights, start, end)


def _trim(samples: np.ndarray, thresh: float = 0.008) -> np.ndarray:
    idx = np.where(np.abs(samples) > thresh)[0]
    if len(idx) == 0:
        return samples
    pad = int(EDGE_PAD * SAMPLE_RATE)
    return samples[max(0, idx[0] - pad): min(len(samples), idx[-1] + pad)]


def _resample(x: np.ndarray, factor: float) -> np.ndarray:
    """Tonhöhe und Tempo gemeinsam ändern (factor < 1 → tiefer und langsamer)."""
    n = int(len(x) / factor)
    return np.interp(np.arange(n) * factor, np.arange(len(x)), x).astype(np.float32)


def _echo(x: np.ndarray, taps: list[tuple[float, float]]) -> np.ndarray:
    pad = int(max(d for d, _ in taps) * SAMPLE_RATE) + 1
    out = np.concatenate([x, np.zeros(pad, dtype=np.float32)])
    for d, g in taps:
        i = int(d * SAMPLE_RATE)
        out[i:i + len(x)] += x * g
    return out


def voice_fx(audio: np.ndarray, fx: str | None, pitch: float | None = None) -> np.ndarray:
    """Klangeffekte für Sprecher: radio (Durchsage), deep (dämonisch tief), whisper/ghost (verzerrtes Flüstern)."""
    if not fx:
        return audio
    from scipy import signal
    sr = SAMPLE_RATE
    x = audio.astype(np.float64)
    if fx == "radio":
        b, a = signal.butter(4, [380 / (sr / 2), 3300 / (sr / 2)], "band")
        x = signal.lfilter(b, a, x)
        x = np.tanh(x * 3.0) / np.tanh(3.0)
        x += np.random.default_rng(7).standard_normal(len(x)) * 0.004
        x = _echo(x.astype(np.float32), [(0.13, 0.28), (0.27, 0.12)])
    elif fx == "deep":
        x = _resample(x.astype(np.float32), pitch or 0.84).astype(np.float64)
        b, a = signal.butter(2, 4500 / (sr / 2), "low")
        x = signal.lfilter(b, a, x)
        x = _echo(x.astype(np.float32), [(0.09, 0.22), (0.21, 0.12)])
    elif fx in ("whisper", "ghost"):
        base = _resample(x.astype(np.float32), pitch or 0.92).astype(np.float64)
        t = np.arange(len(base)) / sr
        y = base * (0.75 + 0.25 * np.sin(2 * np.pi * 7.0 * t))
        y = np.round(y * 48) / 48  # leichte Bit-Zerstörung
        if fx == "ghost":  # dämonische, tiefere Zweitstimme
            low = _resample(x.astype(np.float32), (pitch or 0.92) * 0.78).astype(np.float64)[: len(y)]
            y[: len(low)] += low * 0.45
        b, a = signal.butter(2, [250 / (sr / 2), 5000 / (sr / 2)], "band")
        y = signal.lfilter(b, a, y)
        x = _echo(y.astype(np.float32), [(0.11, 0.38), (0.23, 0.22), (0.37, 0.12)])
    x = np.asarray(x, dtype=np.float32)
    peak = float(np.max(np.abs(x))) or 1.0
    return x * (0.85 / peak)


def synthesize(episode: dict, episode_dir: Path, speed: float | None = None) -> dict:
    v = episode["voice"]
    speed = speed if speed is not None else v["speed"]
    k = _engine()
    out = build_dir(episode_dir)

    lead, sgap, spause = PACES[v.get("pace", "normal")]
    natural = v.get("pace") == "natural"
    cb_files = _chatterbox_prepare(episode, out / "cb_cache")
    chunks = [np.zeros(int(lead * SAMPLE_RATE), dtype=np.float32)]
    t = lead
    scenes = []
    for scene in episode["scenes"]:
        s_start = t
        sentences = []
        parts = split_sentences(scene["narration"])
        # eigene Stimme für Dialog (z. B. eine zweite Figur): scene.voice = {name, lang, speed_factor, pitch_st}
        sv = {**v, **scene.get("voice", {})}
        e_speed, e_pitch, e_gain, e_gap = EMOTIONS.get(scene.get("emotion") or sv.get("emotion") or "neutral", EMOTIONS["neutral"])
        if sv.get("fx"):  # Effektstimmen (Telefon, Geist …) bleiben unverändert
            e_speed, e_pitch, e_gain = 1.0, 0.0, 0.0
        for i, sent in enumerate(parts):
            # kleine natürliche Schwankungen: kein Satz klingt wie der andere
            j_speed = 1 + 0.03 * _jitter(scene["id"], i, "s") if natural else 1.0
            j_pitch = 0.35 * _jitter(scene["id"], i, "p") if natural else 0.0
            if natural and sent.rstrip().endswith("?"):
                j_pitch += 0.4
            sspeed = speed * sv.get("speed_factor", 1.0) * e_speed * j_speed
            cb = sv.get("engine") == "chatterbox"
            if cb:  # natürliche Stimme: Emotion steckt schon im Modell → nur Tempo anpassen
                ckey = _cb_key(sent, sv, scene.get("emotion") or sv.get("emotion") or "neutral")["key"]
                audio, sr = sf.read(cb_files[ckey], dtype="float32")
                if sr != SAMPLE_RATE:
                    audio = _resample(audio, sr / SAMPLE_RATE); sr = SAMPLE_RATE
                audio = _squeeze_silence(_trim(audio, 0.006), sv.get("max_gap", 0.32))
                if sv.get("no_stretch"):
                    # menschlicher Klang: nur strecken, wenn die Episode sonst zu lang wird (und dann sanft)
                    fit = speed / v["speed"]
                    if fit > 1.02:
                        audio = _tempo(audio, min(fit, 1.15))
                else:
                    audio = _tempo(audio, sspeed / sv.get("base_speed", 1.0))
            elif sv.get("phonemes") and len(parts) == 1:  # Lautschrift (z. B. langgezogene Schreie)
                audio, sr = k.create(sv["phonemes"], voice=_style(sv["name"]), speed=sspeed, lang=sv["lang"], is_phonemes=True)
            else:
                audio, sr = k.create(sent, voice=_style(sv["name"]), speed=sspeed, lang=sv["lang"])
            assert sr == SAMPLE_RATE, sr
            audio = _trim(np.asarray(audio, dtype=np.float32))
            st = sv.get("pitch_st", 0.0) + e_pitch + j_pitch if not cb else sv.get("cb_pitch_st", 0.0)
            if st:
                audio = _shift(audio, st)
            if e_gain:
                audio = audio * 10 ** (e_gain / 20)
            if sv.get("fx"):
                audio = _trim(voice_fx(audio, sv["fx"], sv.get("pitch")), 0.004)
            dur = len(audio) / SAMPLE_RATE
            sentences.append({
                "text": sent,
                "start": round(t, 3),
                "end": round(t + dur, 3),
                "words": _word_timings(sent, t + EDGE_PAD, t + dur - EDGE_PAD, audio, sv),
            })
            chunks.append(audio)
            t += dur
            gap = sgap if i < len(parts) - 1 else scene.get("pause_after", spause)
            if natural and (i < len(parts) - 1 or "pause_after" not in scene):
                gap *= e_gap * (1 + 0.25 * _jitter(scene["id"], i, "g"))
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
    lead, sgap, spause = PACES[episode["voice"].get("pace", "normal")]
    return lead + sum(
        (len(split_sentences(s["narration"])) - 1) * sgap + s.get("pause_after", spause)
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
        target = hi - 2.0 if dur > hi else lo + 2.0
        new_speed = speed * (dur - pauses) / max(1.0, target - pauses)
        new_speed = min(episode["voice"].get("max_speed", 1.25), max(0.85, new_speed))
        if abs(new_speed - speed) < 0.005:
            break
        speed = new_speed
        timings = synthesize(episode, episode_dir, speed)
    dur = timings["duration"]
    if not lo <= dur <= hi:
        hint = "kürzen" if dur > hi else "verlängern"
        print(f"⚠️  Länge {dur:.1f}s liegt außerhalb {lo}–{hi}s – Text {hint}.")
    return timings
