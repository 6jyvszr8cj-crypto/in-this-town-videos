"""Prüft, ob alle Werkzeuge korrekt installiert sind:  python -m pipeline doctor"""
import hashlib
import importlib.metadata as md
import json
import re
import shutil
import subprocess

import numpy as np

from .paths import FONTS, KOKORO_MODEL, KOKORO_VOICES, ROOT, SAMPLE_RATE

# Prüfsummen der Kokoro-Dateien aus github.com/thewh1teagle/kokoro-onnx (Release model-files-v1.0)
MODEL_SHA256 = {
    KOKORO_MODEL: "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5",
    KOKORO_VOICES: "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}


def _run(cmd: list[str]) -> str:
    return subprocess.run(cmd, capture_output=True, text=True, cwd=ROOT).stdout


def _sha256(path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def check_ffmpeg():
    if not shutil.which("ffmpeg"):
        raise RuntimeError("ffmpeg nicht gefunden (macOS: brew install ffmpeg)")
    version = _run(["ffmpeg", "-version"]).splitlines()[0].split(" ")[2]
    filters, encoders = _run(["ffmpeg", "-hide_banner", "-filters"]), _run(["ffmpeg", "-hide_banner", "-encoders"])
    missing = [f for f in ("ass", "drawtext", "loudnorm", "acompressor") if not re.search(rf"\s{f}\s", filters)]
    missing += [e for e in ("libx264", "aac") if not re.search(rf"\s{e}\s", encoders)]
    if missing:
        raise RuntimeError(f"ffmpeg {version} ohne: {', '.join(missing)}")
    return f"ffmpeg {version} (libass, freetype, x264, aac)"


def check_python_packages():
    pkgs = ["kokoro-onnx", "onnxruntime", "soundfile", "numpy", "scipy", "jsonschema"]
    return ", ".join(f"{p} {md.version(p)}" for p in pkgs)


def check_models():
    for path, sha in MODEL_SHA256.items():
        if not path.exists():
            raise RuntimeError(f"{path.name} fehlt – scripts/setup.sh ausführen")
        if _sha256(path) != sha:
            raise RuntimeError(f"{path.name} beschädigt (Prüfsumme falsch) – Datei löschen und setup.sh erneut ausführen")
    return "kokoro-v1.0.onnx + voices-v1.0.bin, Prüfsummen ok"


def check_kokoro():
    from kokoro_onnx import Kokoro
    k = Kokoro(str(KOKORO_MODEL), str(KOKORO_VOICES))
    audio, sr = k.create("In this town, everything works.", voice="am_michael", speed=1.0, lang="en-us")
    audio = np.asarray(audio)
    dur, peak = len(audio) / sr, float(np.abs(audio).max())
    if sr != SAMPLE_RATE or dur < 1.0 or peak < 0.05:
        raise RuntimeError(f"Kokoro liefert unbrauchbares Audio (sr={sr}, {dur:.2f}s, peak={peak:.3f})")
    english = [v for v in k.get_voices() if v[:2] in ("am", "af", "bm", "bf")]
    return f"Testsatz {dur:.1f}s erzeugt, {len(english)} englische Stimmen"


def check_node_three():
    if not shutil.which("node"):
        raise RuntimeError("node nicht gefunden (macOS: brew install node)")
    node = _run(["node", "--version"]).strip()
    if int(node.lstrip("v").split(".")[0]) < 20:
        raise RuntimeError(f"Node {node} zu alt, mindestens v20 nötig")
    js = ("import * as T from 'three';"
          "const s=new T.Scene();s.add(new T.Mesh(new T.BoxGeometry(1,2,1),new T.MeshStandardMaterial()));"
          "console.log(JSON.stringify({r:T.REVISION,n:s.children.length}))")
    out = _run(["node", "--input-type=module", "-e", js]).strip()
    if not out:
        raise RuntimeError("Three.js lässt sich nicht laden – npm install ausführen")
    info = json.loads(out)
    return f"Node {node}, Three.js r{info['r']} (Testszene ok)"


def check_renderer():
    """Startet headless Chromium, baut eine Testszene mit WebGL und rendert ein Bild."""
    js = (
        "import { openPage } from './renderer/browser.mjs';"
        "const { browser, page } = await openPage({ width: 270, height: 480 });"
        "const r = await page.evaluate(() => { const u = window.__itt.lab('characters', 0.4);"
        "  const gl = document.querySelector('canvas').getContext('webgl2');"
        "  const ext = gl.getExtension('WEBGL_debug_renderer_info');"
        "  return { bytes: u.length, gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '?' }; });"
        "await browser.close(); console.log(JSON.stringify(r));"
    )
    res = subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True, cwd=ROOT, timeout=180)
    if res.returncode != 0 or not res.stdout.strip():
        raise RuntimeError((res.stderr or res.stdout).strip().splitlines()[-1] if (res.stderr or res.stdout).strip() else "kein Ergebnis")
    info = json.loads(res.stdout.strip().splitlines()[-1])
    if info["bytes"] < 50_000:
        raise RuntimeError("Testbild ist leer")
    gpu = info["gpu"]
    kind = "Software (SwiftShader)" if "SwiftShader" in gpu else "GPU"
    return f"Chromium + WebGL ok, Testbild gerendert – {kind}"


def check_fonts():
    font = FONTS / "Inter-ExtraBold.otf"
    if not font.exists():
        raise RuntimeError(f"{font} fehlt")
    return font.name


CHECKS = [
    ("ffmpeg", check_ffmpeg),
    ("Python-Pakete", check_python_packages),
    ("Kokoro-Modelle", check_models),
    ("Kokoro-Stimme", check_kokoro),
    ("Node + Three.js", check_node_three),
    ("3D-Renderer", check_renderer),
    ("Schrift", check_fonts),
]


def run() -> bool:
    ok = True
    for name, fn in CHECKS:
        try:
            print(f"✅ {name}: {fn()}")
        except Exception as e:  # jede Prüfung einzeln melden
            ok = False
            print(f"❌ {name}: {e}")
    print("Alles bereit." if ok else "Es gibt Probleme (siehe oben).")
    return ok
