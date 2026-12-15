"""Zentrale Pfade und Konstanten."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCHEMA = ROOT / "schema" / "episode.schema.json"
MODELS = ROOT / "models"
ASSETS = ROOT / "assets"
FONTS = ASSETS / "fonts"

KOKORO_MODEL = MODELS / "kokoro-v1.0.onnx"
KOKORO_VOICES = MODELS / "voices-v1.0.bin"

# Videoformat: 9:16 Hochformat
WIDTH, HEIGHT, FPS = 1080, 1920, 30
SAMPLE_RATE = 24000  # Kokoro gibt 24 kHz aus


def build_dir(episode_dir: Path) -> Path:
    d = episode_dir / "build"
    d.mkdir(parents=True, exist_ok=True)
    return d
