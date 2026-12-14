"""Episode laden und gegen das JSON-Schema prüfen."""
import json
from pathlib import Path

import jsonschema

from .paths import SCHEMA

DEFAULT_VOICE = {"name": "am_michael", "speed": 1.0, "lang": "en-us"}
DEFAULT_DURATION = {"min": 45, "max": 60}


def resolve_dir(arg: str) -> Path:
    """Akzeptiert einen Ordner oder den Pfad zu einer episode.json."""
    p = Path(arg).resolve()
    if p.is_file():
        p = p.parent
    if not (p / "episode.json").exists():
        raise SystemExit(f"Keine episode.json in {p}")
    return p


def load(episode_dir: Path) -> dict:
    data = json.loads((episode_dir / "episode.json").read_text(encoding="utf-8"))
    schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    validator = jsonschema.Draft202012Validator(schema)
    errors = sorted(validator.iter_errors(data), key=lambda e: list(e.path))
    if errors:
        msgs = "\n".join(f"  - {'/'.join(map(str, e.path)) or '(root)'}: {e.message}" for e in errors)
        raise SystemExit(f"episode.json ist ungültig:\n{msgs}")

    # Querverweise prüfen: Figuren in Szenen müssen in der Besetzung stehen
    cast_ids = {c["id"] for c in data.get("cast", [])}
    for scene in data["scenes"]:
        for ch in scene.get("characters", []):
            if cast_ids and ch["id"] not in cast_ids:
                raise SystemExit(f"Szene '{scene['id']}': Figur '{ch['id']}' fehlt in 'cast'")
    ids = [s["id"] for s in data["scenes"]]
    if len(ids) != len(set(ids)):
        raise SystemExit("Szenen-IDs müssen eindeutig sein")

    data["voice"] = {**DEFAULT_VOICE, **data.get("voice", {})}
    data["duration"] = {**DEFAULT_DURATION, **data.get("duration", {})}
    if data["duration"]["min"] > data["duration"]["max"]:
        raise SystemExit("duration.min darf nicht größer als duration.max sein")
    return data
