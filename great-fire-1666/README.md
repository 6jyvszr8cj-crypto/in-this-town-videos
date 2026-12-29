# Could You Stop the Great Fire of London If You Woke Up in 1666?

Original animated video, 1920x1080, 30 fps, English narration. Everything is generated from the code in this folder.

    cd src && npm install --prefix ..
    python ../audio/narration.py <tts lines>   # trim, pause, master -> build/voice, build/narration.json
    node render.js info                         # timeline + sound cues -> build/sfx.json
    python ../audio/sfx.py; python ../audio/music.py; python ../audio/mix.py
    node render.js seg out.mp4 <first> <last>   # frames

- `src/script.txt` final script; `src/scenes` all shots; `src/core.js`, `sets.js`, `kit.js` puppets, sets, props
- `audio/` original score, synthesised effects, mix
- `docs/` blueprint and fact sheet; `delivery/` finished files

## Licences
Voice: Chatterbox TTS (MIT), prompted with a synthetic Kokoro voice (Apache-2.0); no real person's voice was cloned.
Instruments: FluidR3 GM soundfont (MIT). Music, effects, drawings and script are original to this project. Fonts: Patrick Hand and IM Fell English (SIL OFL).
