"""Tonmischung: Stimme + Musik (unter der Stimme automatisch leiser) + Soundeffekte → build/mix.wav (-14 LUFS)."""
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

from . import sound
from .paths import build_dir

# Stimme wie im Studio aufgenommen: Wärme (180 Hz), weniger Mulm (420 Hz), Präsenz (3 kHz), Luft,
# sanftes Entzischen, ruhige Kompression und ein sehr kleiner Raum statt trockenem TTS-Klang
VOICE_CHAIN = ("highpass=f=75,equalizer=f=180:t=q:w=1:g=1.5,equalizer=f=420:t=q:w=1.4:g=-1.5,"
               "equalizer=f=3000:t=q:w=1.2:g=2,highshelf=f=7500:g=1.5,deesser=i=0.4,"
               "acompressor=threshold=-22dB:ratio=2.5:attack=8:release=150:knee=6,"
               "aecho=1.0:1.0:17|29|41:0.05|0.035|0.02")


def _rms_db(x: np.ndarray) -> float:
    return 20 * np.log10(np.sqrt(np.mean(np.square(x[np.abs(x) > 1e-4]))) + 1e-12)


def _ffmpeg(args, cwd):
    res = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], cwd=cwd)
    if res.returncode:
        raise SystemExit(f"ffmpeg (mix) fehlgeschlagen: {' '.join(args)}")


def _loudnorm_args(cwd: Path, wav: str, target: float) -> str:
    base = f"loudnorm=I={target}:TP=-1.0:LRA=11"
    res = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", wav, "-af", f"{base}:print_format=json", "-f", "null", "-"],
                         cwd=cwd, capture_output=True, text=True)
    m = json.loads(res.stderr[res.stderr.rindex("{"): res.stderr.rindex("}") + 1])
    return (f"{base}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
            f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")


def build(episode: dict, episode_dir: Path) -> Path:
    out = build_dir(episode_dir)
    cues = json.loads((out / "cues.json").read_text(encoding="utf-8"))
    total = cues["total"]
    n = int(total * sound.SR)

    # Musik
    mus_cfg = episode.get("music") or {}
    if mus_cfg.get("track", "").startswith("synth:") and cues["music"]:
        secs = cues["music"]
        ranges = [(s["t"], secs[i + 1]["t"] if i + 1 < len(secs) else total, s["section"]) for i, s in enumerate(secs)]
        m = sound.music(total, ranges, mus_cfg["track"].split(":", 1)[1])
        target = -27 + 20 * np.log10(max(mus_cfg.get("volume", 0.5), 0.05) / 0.5)   # 0.5 ≈ 11 dB unter der Stimme
        m *= 10 ** ((target - _rms_db(m)) / 20)
    else:
        m = np.zeros((n, 2), dtype=np.float32)
    sf.write(out / "music.wav", m[:n], sound.SR, subtype="FLOAT")

    # Soundeffekte
    fx = np.zeros(n)
    missing = set()
    for c in cues["sfx"]:
        clip = sound.sfx(c["name"])
        if clip is None:
            missing.add(c["name"])
            continue
        sound.place(fx, clip, c["t"], 0.42 * c.get("volume", 1.0))
    if missing:
        print(f"⚠️  Unbekannte Soundeffekte übersprungen: {', '.join(sorted(missing))}")
    sf.write(out / "sfx.wav", np.stack([fx, fx], axis=1).astype(np.float32), sound.SR, subtype="FLOAT")

    # Zusammenmischen: Stimme normalisieren, Musik per Sidechain ducken, Limiter
    vnorm = _loudnorm_args(out, "voice.wav", -15.0).replace("loudnorm", f"{VOICE_CHAIN},loudnorm", 1)
    graph = (
        f"[0:a]{vnorm},aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur={total:.3f}[v];"
        "[v]asplit=2[v1][vsc];"
        "[1:a][vsc]sidechaincompress=threshold=0.015:ratio=7:attack=20:release=380:makeup=1[md];"
        "[v1][md][2:a]amix=inputs=3:normalize=0:duration=longest,"
        f"atrim=0:{total:.3f},alimiter=limit=0.89:level=false[out]"
    )
    _ffmpeg(["-i", "voice.wav", "-i", "music.wav", "-i", "sfx.wav", "-filter_complex", graph, "-map", "[out]",
             "-ar", "48000", "-c:a", "pcm_s16le", "mix_raw.wav"], out)
    final = _loudnorm_args(out, "mix_raw.wav", -14.0)
    _ffmpeg(["-i", "mix_raw.wav", "-af", f"{final},aresample=48000", "-c:a", "pcm_s16le", "mix.wav"], out)
    return out / "mix.wav"
