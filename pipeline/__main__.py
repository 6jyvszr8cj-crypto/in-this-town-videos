"""Kommandozeile der Pipeline.

  python -m pipeline doctor                     # Installation prüfen
  python -m pipeline make     episodes/<name>   # alles: prüfen, Stimme, Untertitel, MP4
  python -m pipeline validate episodes/<name>
  python -m pipeline voice    episodes/<name> [--no-fit]
  python -m pipeline subs     episodes/<name>
  python -m pipeline compose  episodes/<name>
"""
import argparse
import sys
import time

from . import compose, doctor, episode, subtitles, voice


def main() -> None:
    p = argparse.ArgumentParser(prog="pipeline", description="In-This-Town-Videos erzeugen")
    p.add_argument("command", choices=["doctor", "make", "validate", "voice", "subs", "compose"])
    p.add_argument("episode", nargs="?", help="Ordner der Episode (oder Pfad zur episode.json)")
    p.add_argument("--no-fit", action="store_true", help="Sprechtempo nicht an die Ziellänge anpassen")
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
    if a.command in ("make", "subs"):
        print(f"💬 Untertitel: {subtitles.build(ep_dir).relative_to(ep_dir)}")
    if a.command in ("make", "compose"):
        print(f"🎬 Video: {compose.render(ep, ep_dir)}")
    print(f"⏱️  {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
