"""Bild, Ton und Untertitel mit ffmpeg zum fertigen 9:16-MP4 zusammenfügen.

Bildquelle:
- build/video.mp4 vom 3D-Renderer (renderer/render.mjs), oder
- ein Platzhalter: farbige Fläche pro Szene mit Ort/Kamera als Beschriftung
  (wenn noch nicht gerendert wurde oder das Rendering älter als die Stimme ist).

Ton: build/mix.wav (Stimme + Musik + Soundeffekte, von pipeline/mix.py), sonst
nur die Sprecherstimme, normalisiert auf -14 LUFS.
Abspann (end_card): das Bild wird nach dem letzten Satz schwarz verlängert;
der Text kommt aus den Untertiteln.
"""
import json
import os
import shutil
import subprocess
import textwrap
from pathlib import Path

from .paths import FONTS, FPS, HEIGHT, WIDTH, build_dir

FONT_FILE = FONTS / "Inter-ExtraBold.otf"

SETTING_COLORS = {
    "town_square": "0x7ec8e3",
    "town_hall": "0xc9a66b",
    "house_interior": "0xf4a261",
    "street": "0x8ecae6",
    "school": "0xe9c46a",
    "park": "0x80b918",
    "shop": "0xe5989b",
}
FALLBACK_COLOR = "0x9aa5b1"

# Sprach-Kompressor: glättet Spitzen, damit -14 LUFS ohne Übersteuern erreichbar sind
VOICE_CHAIN = "highpass=f=70,acompressor=threshold=-22dB:ratio=3:attack=5:release=120:knee=4"


def _ffmpeg(args: list[str], cwd: Path) -> None:
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args]
    res = subprocess.run(cmd, cwd=cwd)
    if res.returncode != 0:
        raise SystemExit(f"ffmpeg fehlgeschlagen ({res.returncode}): {' '.join(cmd)}")


def _placeholder_filter(episode: dict, timings: dict, out: Path, font_rel: str) -> str:
    """Farbfläche pro Szene + Beschriftung, solange es noch keine 3D-Bilder gibt."""
    labels = out / "labels"
    if labels.exists():
        shutil.rmtree(labels)
    labels.mkdir()
    scenes = {s["id"]: s for s in episode["scenes"]}
    steps = []
    for i, st in enumerate(timings["scenes"]):
        sc = scenes[st["id"]]
        a, b = st["start"] if i else 0, st["end"]
        color = SETTING_COLORS.get(sc.get("setting", ""), FALLBACK_COLOR)
        enable = f"enable='between(t,{a:.3f},{b:.3f})'"
        steps.append(f"drawbox=x=0:y=0:w=iw:h=ih:color={color}:t=fill:{enable}")
        label = f"{i + 1}/{len(timings['scenes'])}  {sc.get('setting', '?')}  ·  {sc.get('camera', '?')}"
        (labels / f"{i:02d}.txt").write_text(label, encoding="utf-8")
        steps.append(
            f"drawtext=fontfile={font_rel}:textfile=labels/{i:02d}.txt:fontsize=44:fontcolor=white@0.85:"
            f"x=(w-text_w)/2:y=170:box=1:boxcolor=black@0.35:boxborderw=18:{enable}"
        )
    title = "\n".join(textwrap.wrap(episode["title"].upper(), 20))
    (labels / "title.txt").write_text(title, encoding="utf-8")
    first_end = timings["scenes"][0]["end"]
    steps.append(
        f"drawtext=fontfile={font_rel}:textfile=labels/title.txt:fontsize=72:fontcolor=white:"
        f"text_align=C:line_spacing=12:borderw=6:bordercolor=black:x=(w-text_w)/2:y=330:enable='between(t,0,{first_end:.3f})'"
    )
    return ",".join(steps)


def _loudnorm_filter(out: Path, wav: str, target: float = -14.0) -> str:
    """Zwei Durchgänge: erst messen, dann linear auf das Ziel normalisieren (genauer als ein Durchgang)."""
    base = f"loudnorm=I={target}:TP=-1.5:LRA=11"
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", wav, "-af", f"{VOICE_CHAIN},{base}:print_format=json",
         "-f", "null", "-"],
        cwd=out, capture_output=True, text=True,
    )
    m = json.loads(res.stderr[res.stderr.rindex("{"):res.stderr.rindex("}") + 1])
    return (
        f"{base}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
        f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
    )


def render(episode: dict, episode_dir: Path) -> Path:
    out = build_dir(episode_dir)
    timings = json.loads((out / "timings.json").read_text(encoding="utf-8"))
    voice_end = timings["duration"]
    cues_file = out / "cues.json"
    cues = json.loads(cues_file.read_text(encoding="utf-8")) if cues_file.exists() else None
    duration = cues["total"] if cues and abs(cues["voice_end"] - voice_end) < 1e-3 else voice_end
    fonts_rel = os.path.relpath(FONTS, out)
    font_rel = os.path.relpath(FONT_FILE, out)

    rendered = out / "video.mp4"
    fresh = rendered.exists() and rendered.stat().st_mtime >= (out / "timings.json").stat().st_mtime
    if rendered.exists() and not fresh:
        print("⚠️  build/video.mp4 ist älter als die Stimme – Platzhalter wird verwendet. Bitte neu rendern.")
    if fresh:
        video_in = ["-i", "video.mp4"]
        vf = f"[0:v]scale={WIDTH}:{HEIGHT}:flags=lanczos,setsar=1,fps={FPS}"
        card = episode.get("end_card") or {}
        if duration > voice_end and card.get("mode") == "freeze":  # Standbild: letztes Bild halten
            vf += f",trim=end={voice_end:.3f},tpad=stop_mode=clone:stop_duration={duration - voice_end + 0.2:.3f}"
        elif duration > voice_end:  # Abspann: Schwarzbild anhängen
            vf += f",trim=end={voice_end:.3f},tpad=stop_mode=add:stop_duration={duration - voice_end + 0.2:.3f}:color=black"
    else:
        video_in = ["-f", "lavfi", "-i", f"color=c={FALLBACK_COLOR}:s={WIDTH}x{HEIGHT}:r={FPS}:d={duration:.3f}"]
        vf = "[0:v]" + _placeholder_filter(episode, timings, out, font_rel)

    vf += f",ass=subtitles.ass:fontsdir={fonts_rel},format=yuv420p[v]"
    mix = out / "mix.wav"
    if mix.exists() and mix.stat().st_mtime >= (out / "timings.json").stat().st_mtime:
        audio_in = "mix.wav"
        af = "[1:a]aresample=48000,aformat=channel_layouts=stereo[a]"
    else:
        audio_in = "voice.wav"
        af = (f"[1:a]{VOICE_CHAIN},aresample=48000,{_loudnorm_filter(out, 'voice.wav')},aresample=48000,"
              f"aformat=channel_layouts=stereo,apad[a]")
    (out / "filter.txt").write_text(vf + ";\n" + af, encoding="utf-8")

    final = out / "final.mp4"
    _ffmpeg([
        *video_in,
        "-i", audio_in,
        "-filter_complex_script", "filter.txt",
        "-map", "[v]", "-map", "[a]",
        "-t", f"{duration:.3f}",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", str(FPS),
        "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart",
        "final.mp4",
    ], cwd=out)
    return final
