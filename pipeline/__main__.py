"""Kommandozeile der Pipeline.

  python -m pipeline doctor                     # Installation prüfen
  python -m pipeline make     episodes/<name>   # alles: prüfen, Stimme, Untertitel, 3D, MP4
  python -m pipeline make     episodes/<name> --draft   # schnelle Vorschau (halbe Auflösung)
  python -m pipeline make     episodes/<name> --no-3d   # ohne 3D (Platzhalter-Bild)
  python -m pipeline render   episodes/<name>   # nur 3D-Bilder rendern
  python -m pipeline stills   episodes/<name>   # ein Standbild pro Szene (build/stills/)
  python -m pipeline validate episodes/<name>
  python -m pipeline voice    episodes/<name> [--no-fit]
  python -m pipeline cues     episodes/<name>   # Zeitpunkte für Effekte/Sounds/Musik (build/cues.json)
  python -m pipeline subs     episodes/<name>
  python -m pipeline mix      episodes/<name>   # Musik + Soundeffekte + Stimme → build/mix.wav
  python -m pipeline compose  episodes/<name>
"""
import argparse
import json
import subprocess
import sys
import time

from . import compose, cues, doctor, episode, mix, subtitles, voice
from .paths import ROOT


def main() -> None:
    p = argparse.ArgumentParser(prog="pipeline", description="In-This-Town-Videos erzeugen")
    p.add_argument("command", choices=["doctor", "make", "validate", "voice", "cues", "subs", "render", "stills", "mix", "compose"])
    p.add_argument("episode", nargs="?", help="Ordner der Episode (oder Pfad zur episode.json)")
    p.add_argument("--no-fit", action="store_true", help="Sprechtempo nicht an die Ziellänge anpassen")
    p.add_argument("--draft", action="store_true", help="3D-Vorschau in halber Auflösung (schneller)")
    p.add_argument("--no-3d", action="store_true", help="3D-Rendering überspringen (Platzhalter-Bild)")
    p.add_argument("--workers", type=int, help="Anzahl paralleler Render-Browser")
    a = p.parse_args()

    if a.command == "doctor":
        sys.exit(0 if doctor.run() else 1)
    if not a.episode:
        p.error("Episode-Ordner fehlt")

    ep_dir = episode.resolve_dir(a.episode)
    ep = episode.load(ep_dir)
    t0 = time.time()

    if a.command == "validate":
        print(f"✅ {ep['id']}: {len(ep['scenes'])} Szenen, gültig")
        return

    if a.command in ("make", "voice"):
        tm = voice.synthesize(ep, ep_dir) if a.no_fit else voice.synthesize_fit(ep, ep_dir)
        print(f"🎙️  Stimme: {tm['duration']:.1f}s (erlaubt {ep['duration']['min']}–{ep['duration']['max']}s, Tempo {tm['voice']['speed']})")
    if a.command in ("make", "cues"):
        c = cues.build(ep, ep_dir)
        print(f"🎯 Cues: {len(c['sfx'])} Sounds, {len(c['effects'])} Effekte, Gesamtlänge {c['total']:.1f}s")
    if a.command in ("make", "subs"):
        print(f"💬 Untertitel: {subtitles.build(ep_dir, ep).relative_to(ep_dir)}")
    if a.command == "render" or (a.command == "make" and not a.no_3d):
        cmd = ["node", str(ROOT / "renderer" / "render.mjs"), str(ep_dir)]
        if a.draft:
            cmd.append("--draft")
        if a.workers:
            cmd += ["--workers", str(a.workers)]
        if subprocess.run(cmd).returncode != 0:
            sys.exit("3D-Rendering fehlgeschlagen")
    if a.command == "stills":
        tm = json.loads((ep_dir / "build" / "timings.json").read_text())
        mids = ",".join(f"{(s['start'] + s['end']) / 2:.2f}" for s in tm["scenes"])
        sys.exit(subprocess.run(["node", str(ROOT / "renderer" / "render.mjs"), str(ep_dir), "--stills", mids]).returncode)
    if a.command in ("make", "mix"):
        print(f"🔊 Mischung: {mix.build(ep, ep_dir).relative_to(ep_dir)}")
    if a.command in ("make", "compose"):
        print(f"🎬 Video: {compose.render(ep, ep_dir)}")
    print(f"⏱️  {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
