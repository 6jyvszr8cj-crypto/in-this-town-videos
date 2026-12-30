# What If One Pill Made You the Smartest Person Alive?

Original animated video, 1920x1080, 30 fps, English narration. Everything is generated from the code in this folder.

    cd src && npm install --prefix .. @napi-rs/canvas
    python ../audio/tts.py 0 1; python ../audio/narration.py <tts lines>
    node render.js info                 # timeline + sound cues -> build/sfx.json
    python ../audio/sfx.py; python ../audio/music.py; python ../audio/mix.py
    node render.js jitter 0 26000       # finds puppets that jump between two frames
    ./render_all.sh

`src/script.txt` final script, `src/scenes` all shots, `docs/FACTS.md` fact sheet, `delivery/` finished files.

## Licences
Voice: Chatterbox TTS (MIT), prompted with a synthetic Kokoro voice (Apache-2.0); no real person's voice was cloned.
Instruments: FluidR3 GM soundfont (MIT). Music, effects, drawings and script are original to this project. Fonts: Patrick Hand and IM Fell English (SIL OFL).
