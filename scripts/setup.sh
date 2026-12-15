#!/usr/bin/env bash
# Einrichtung der Produktionsumgebung (Linux-Cloud und macOS).
# Idempotent: kann beliebig oft ausgeführt werden.
set -euo pipefail
cd "$(dirname "$0")/.."

need() { command -v "$1" >/dev/null 2>&1 || { echo "❌ '$1' fehlt. $2"; exit 1; }; }
need ffmpeg "macOS: brew install ffmpeg"
need node   "macOS: brew install node"
need python3 "macOS: brew install python"

# 1) Python-Umgebung + Pakete
[ -d .venv ] || python3 -m venv .venv
./.venv/bin/pip install -q --upgrade pip
./.venv/bin/pip install -q -r requirements.txt

# 2) Kokoro-Stimmmodell (~350 MB, Apache-2.0) von GitHub-Releases
mkdir -p models
BASE=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -s "models/$f" ] || { echo "⬇️  $f"; curl -fL --retry 4 -o "models/$f.part" "$BASE/$f" && mv "models/$f.part" "models/$f"; }
done

# 3) Node-Pakete (Three.js)
npm install --silent

# 3b) Headless-Browser für den 3D-Renderer.
#     In der Cloud-Umgebung ist Playwright + Chromium vorinstalliert; auf dem Mac wird es hier geladen.
if ! node -e "require.resolve('playwright')" 2>/dev/null && [ ! -d /opt/node-tools/node_modules/playwright ]; then
  npm install --no-save --silent playwright
  npx --yes playwright install chromium
fi

# 3c) Natürliche Stimme: Chatterbox (MIT) + Whisper-Prüfung in eigener Umgebung tools/cbenv (~4 GB inkl. Modelle).
#     Braucht Zugriff auf huggingface.co (Modelle). Ohne diese Umgebung fällt die Pipeline nicht automatisch zurück –
#     Episoden mit engine "chatterbox" melden dann einen Fehler (bewusst: keine generische TTS-Stimme).
if [ "${SKIP_CHATTERBOX:-0}" != "1" ] && [ ! -x tools/cbenv/bin/python ]; then
  command -v uv >/dev/null || curl -LsSf https://astral.sh/uv/install.sh | sh
  uv venv -q -p 3.11 tools/cbenv
  uv pip install -q -p tools/cbenv/bin/python chatterbox-tts faster-whisper "setuptools<81"
fi

# 4) Alles prüfen
./.venv/bin/python -m pipeline doctor
echo "Test-Video: ./.venv/bin/python -m pipeline make episodes/laughing-costs-a-dollar"
