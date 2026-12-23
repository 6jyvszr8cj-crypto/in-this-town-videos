"""Musik und Soundeffekte per Synthese – kostenlos, lizenzfrei, reproduzierbar.

Musik: dramatischer Trap/Epic-Beat (140 BPM). Stile: "dramatic" (a-Moll, Am–F–Dm–E, Glocken)
und "cyber" (c-Moll, Cm–Ab–Eb–Bb, Synth-Arpeggio in Sechzehnteln). Abschnitte pro Szene:
  intro · build · drop · tension · break · reveal  (Feld "music" in einer Szene; gilt bis zur nächsten Angabe)
Soundeffekte: siehe SFX unten. Alles 48 kHz Stereo, float32.
"""
from __future__ import annotations

import numpy as np
from scipy import signal

SR = 48000
BPM = 140
STEP = 60 / BPM / 4          # Sechzehntel
BAR = STEP * 16
RNG = np.random.default_rng(7)

A4 = 440.0


def note(n: str) -> float:
    names = {"C": -9, "C#": -8, "Db": -8, "D": -7, "D#": -6, "Eb": -6, "E": -5, "F": -4, "F#": -3, "Gb": -3,
             "G": -2, "G#": -1, "Ab": -1, "A": 0, "A#": 1, "Bb": 1, "B": 2}
    name, octave = n[:-1], int(n[-1])
    return A4 * 2 ** ((names[name] + (octave - 4) * 12) / 12)


# Am – F – Dm – E (harmonisch Moll: dramatisch)
PROGRESSION = [
    ("A1", ["A3", "C4", "E4"]),
    ("F1", ["F3", "A3", "C4"]),
    ("D2", ["D3", "F3", "A3"]),
    ("E1", ["E3", "G#3", "B3"]),
]

CYBER_PROGRESSION = [
    ("C2", ["C4", "Eb4", "G4"]),
    ("Ab1", ["Ab3", "C4", "Eb4"]),
    ("Eb2", ["Eb3", "G3", "Bb3"]),
    ("Bb1", ["Bb3", "D4", "F4"]),
]

# C – G – Am – F (Dur: fröhlich, Comedy/Party)
FUN_PROGRESSION = [
    ("C2", ["C4", "E4", "G4"]),
    ("G1", ["G3", "B3", "D4"]),
    ("A1", ["A3", "C4", "E4"]),
    ("F1", ["F3", "A3", "C4"]),
]

# ---------------- Grundbausteine ----------------

def t_axis(dur: float) -> np.ndarray:
    return np.arange(int(dur * SR)) / SR


def env_exp(n: int, decay: float, attack: float = 0.002) -> np.ndarray:
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    return a * np.exp(-t / decay)


def lowpass(x, cutoff, order=2):
    b, a = signal.butter(order, min(cutoff / (SR / 2), 0.99), "low")
    return signal.lfilter(b, a, x)


def highpass(x, cutoff, order=2):
    b, a = signal.butter(order, min(cutoff / (SR / 2), 0.99), "high")
    return signal.lfilter(b, a, x)


def bandpass(x, lo, hi, order=2):
    b, a = signal.butter(order, [lo / (SR / 2), min(hi / (SR / 2), 0.99)], "band")
    return signal.lfilter(b, a, x)


def saw(freq, t, detune=0.0):
    ph = (freq * (1 + detune) * t) % 1.0
    return 2 * ph - 1


def sweep_phase(f0, f1, dur, curve="exp"):
    n = int(dur * SR)
    if curve == "exp":
        f = f0 * (f1 / f0) ** (np.arange(n) / max(n - 1, 1))
    else:
        f = np.linspace(f0, f1, n)
    return 2 * np.pi * np.cumsum(f) / SR, f


def reverb(x, seconds=0.8, mix=0.18):
    n = int(seconds * SR)
    ir = RNG.standard_normal(n) * np.exp(-np.arange(n) / SR * (6.9 / seconds))
    ir = lowpass(ir, 6000)
    ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
    wet = signal.fftconvolve(x, ir)[: len(x)]
    return (1 - mix) * x + mix * wet


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) + 1e-9
    return x * (peak / m)


def place(buf, clip, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf) or i + len(clip) <= 0:
        return
    j = min(len(buf), i + len(clip))
    s = max(0, -i)
    buf[max(i, 0):j] += clip[s: j - i] * gain


# ---------------- Schlagzeug ----------------

def kick():
    dur = 0.45
    ph, _ = sweep_phase(160, 42, dur)
    x = np.sin(ph) * env_exp(len(ph), 0.18)
    click = highpass(RNG.standard_normal(int(0.004 * SR)), 2000) * 0.4
    x[: len(click)] += click
    return np.tanh(x * 1.6) * 0.9


def clap():
    n = int(0.25 * SR)
    noise = bandpass(RNG.standard_normal(n), 900, 6000)
    e = np.zeros(n)
    for off in (0, 0.011, 0.022):  # mehrere Hände
        i = int(off * SR)
        e[i:] += env_exp(n - i, 0.03 if off < 0.02 else 0.12)
    return norm(noise * e, 0.8)


def hat(open_=False):
    n = int((0.22 if open_ else 0.05) * SR)
    x = highpass(RNG.standard_normal(n), 7000, 4) * env_exp(n, 0.07 if open_ else 0.012)
    return norm(x, 0.5)


def tom(freq=90):
    ph, _ = sweep_phase(freq * 1.6, freq, 0.5)
    return np.tanh(np.sin(ph) * env_exp(len(ph), 0.22) * 2) * 0.8


# ---------------- Melodisches ----------------

def bell(freq, dur=0.6):
    t = t_axis(dur)
    x = (np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2.0 * t) + 0.15 * np.sin(2 * np.pi * freq * 3.01 * t))
    return x * env_exp(len(t), 0.18) * 0.5


def pluck(freq, dur=0.18):
    t = t_axis(dur)
    x = saw(freq, t, 0.0) + 0.6 * np.sign(np.sin(2 * np.pi * freq * 1.005 * t))
    return lowpass(x, 3200, 2) * env_exp(len(t), 0.07) * 0.22


def pad_layer(total, chord_for_time):
    """Breite Fläche aus verstimmten Sägezähnen, Akkord pro Takt."""
    out = np.zeros(int(total * SR))
    nbars = int(np.ceil(total / BAR))
    for b in range(nbars):
        t0 = b * BAR
        _, chord = chord_for_time(t0)
        t = t_axis(BAR)
        seg = np.zeros(len(t))
        for n in chord:
            f = note(n)
            for d in (-0.006, 0.0, 0.007):
                seg += saw(f, t, d) * 0.12
        fade = np.minimum(1, np.minimum(t / 0.08, (BAR - t) / 0.08))
        place(out, seg * fade, t0)
    return lowpass(out, 1400, 2)


def bass_layer(total, chord_for_time):
    """808-Bass: Grundton, Rhythmus auf Schritt 0, 6, 10 (Trap-typisch), leichte Sättigung."""
    out = np.zeros(int(total * SR))
    nbars = int(np.ceil(total / BAR))
    for b in range(nbars):
        root, _ = chord_for_time(b * BAR)
        f = note(root)
        for step, length in ((0, 6), (6, 4), (10, 6)):
            dur = length * STEP
            t = t_axis(dur)
            ph, _ = sweep_phase(f * 1.25, f, dur)
            x = np.sin(ph) * np.minimum(1, (dur - t) / 0.03) * np.exp(-t / 1.2)
            place(out, np.tanh(x * 2.2) * 0.8, b * BAR + step * STEP)
    return out


def brass_stab(chord, dur=0.32):
    t = t_axis(dur)
    x = sum(saw(note(n) / 2, t, d) for n in chord for d in (-0.004, 0.004))
    x = lowpass(x, 2200, 2) * env_exp(len(t), 0.16, 0.01)
    return norm(x, 0.8)


def drone(total, freq=55.0):
    t = t_axis(total)
    x = np.sin(2 * np.pi * freq * t) + 0.5 * np.sin(2 * np.pi * freq * 1.5 * t + 0.3) + 0.25 * saw(freq * 2, t, 0.003)
    x *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.15 * t)
    return lowpass(x, 500) * 0.5


# Horror: A-Moll mit Halbton-Reibung (Bb) und verminderter Dominante
HORROR_PROGRESSION = [
    ("A1", ["A3", "C4", "E4"]),
    ("Bb1", ["Bb3", "D4", "F4"]),
    ("A1", ["A3", "C4", "E4"]),
    ("G#1", ["G#3", "B3", "D4"]),
]

# Lautstärke der Spuren je Abschnitt
SECTIONS = {
    #          pad  bell  hat  kick clap bass brass drone
    "intro":   (0.55, 0.45, 0.0, 0.0, 0.0, 0.0, 0.0, 0.25),
    "build":   (0.5, 0.5, 0.55, 0.55, 0.3, 0.4, 0.0, 0.0),
    "drop":    (0.45, 0.55, 0.7, 1.0, 0.9, 1.0, 0.55, 0.0),
    "tension": (0.35, 0.0, 0.45, 0.6, 0.0, 0.5, 0.0, 0.55),
    "break":   (0.4, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.7),
    "reveal":  (0.25, 0.0, 0.3, 0.8, 0.4, 0.6, 0.85, 0.85),
    "silence": (0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0),
}
LAYERS = ["pad", "bell", "hat", "kick", "clap", "bass", "brass", "drone"]


def gain_curve(total, sections, layer_idx, smooth=0.12):
    n = int(total * SR)
    g = np.zeros(n)
    for (start, end, name) in sections:
        g[int(start * SR): int(end * SR)] = SECTIONS[name][layer_idx]
    k = int(smooth * SR)
    if k > 1:
        g = np.convolve(g, np.ones(k) / k, mode="same")
    return g


def music(total: float, sections: list[tuple[float, float, str]], style: str = "dramatic") -> np.ndarray:
    """sections: Liste (start, ende, abschnitt). Gibt Stereo-Array (n, 2) zurück."""
    n = int(total * SR)
    prog = {"cyber": CYBER_PROGRESSION, "fun": FUN_PROGRESSION, "horror": HORROR_PROGRESSION, "spooky": HORROR_PROGRESSION}.get(style, PROGRESSION)
    horror = style == "horror"
    cyber = style == "cyber"
    fun = style in ("fun", "spooky")  # spooky: lustiger Beat über Grusel-Akkorden

    def chord_for_time(t):
        return prog[int(t // BAR) % len(prog)]

    layers = {k: np.zeros(n) for k in LAYERS}
    layers["pad"] = pad_layer(total, chord_for_time)[:n]
    layers["bass"] = bass_layer(total, chord_for_time)[:n]
    layers["drone"] = drone(total)[:n]
    K, C, H, HO = kick(), clap(), hat(), hat(True)
    steps = int(total / STEP)
    for s in range(steps):
        t = s * STEP
        st = s % 16
        bar = s // 16
        if horror:                                    # Herzschlag statt Beat, Uhr-Ticken als Hi-Hat, Spieluhr
            if st in (0, 3):
                place(layers["kick"], K, t, 0.75 if st == 0 else 0.5)
            if st % 4 == 0:
                place(layers["hat"], H, t, 0.9 if st % 8 == 0 else 0.6)
            if st % 2 == 0:
                _, chord = chord_for_time(t)
                pat = [0, 2, 1, 2, 0, 1, 2, 1]
                place(layers["bell"], bell(note(chord[pat[(st // 2) % 8]]) * 4, 0.9), t, 0.55)
            continue
        if fun:                                       # Four-on-the-floor, Clap auf 2 und 4
            if st % 4 == 0:
                place(layers["kick"], K, t)
            if st in (4, 12):
                place(layers["clap"], C, t)
            if st % 4 == 2:
                place(layers["hat"], HO, t, 0.35)
        else:
            if st in (0, 7, 10):                     # Trap-Kick
                place(layers["kick"], K, t)
            if st == 8:                               # Clap auf 3 (Half-Time)
                place(layers["clap"], C, t)
        if st % 2 == 0:
            place(layers["hat"], H, t, 0.8 if st % 4 == 0 else 0.55)
        if bar % 2 == 1 and st >= 12:                 # Hi-Hat-Rolls
            place(layers["hat"], H, t + STEP / 2, 0.4)
        if st == 14:
            place(layers["hat"], HO, t, 0.5)
        if fun:                                       # hüpfendes Pluck-Riff
            _, chord = chord_for_time(t)
            pat = [0, None, 2, 1, None, 2, 0, None, 1, None, 2, None, 1, 2, None, 0]
            if pat[st] is not None:
                f = note(chord[pat[st]]) * 2
                place(layers["bell"], pluck(f, 0.14), t, 0.8)
        elif cyber:                                   # Synth-Arpeggio in Sechzehnteln
            _, chord = chord_for_time(t)
            pat = [0, 1, 2, 1, 0, 2, 1, 2]
            f = note(chord[pat[st % 8]]) * (2 if st % 4 == 0 else 1)
            place(layers["bell"], pluck(f), t, 0.9)
        elif st % 2 == 0:                             # Glocken-Arpeggio
            _, chord = chord_for_time(t)
            pat = [0, 2, 1, 2, 0, 2, 1, 2]
            f = note(chord[pat[(st // 2) % 8]]) * 2
            place(layers["bell"], bell(f), t)
        if st in ((0, 6, 12) if fun else (0, 10)):
            _, chord = chord_for_time(t)
            place(layers["brass"], brass_stab(chord), t, 0.7 if fun else 1.0)
    mix = np.zeros(n)
    for i, k in enumerate(LAYERS):
        mix += layers[k][:n] * gain_curve(total, sections, i)
    mix = reverb(mix, 1.2, 0.15)
    mix = np.tanh(mix * 0.9)
    # leichte Stereobreite: rechts minimal verzögert
    d = int(0.011 * SR)
    right = np.concatenate([np.zeros(d), mix[:-d]])
    return np.stack([mix, 0.85 * mix + 0.15 * right], axis=1).astype(np.float32)


# ---------------- Soundeffekte ----------------

def sfx_vine_boom():
    dur = 1.6
    ph, _ = sweep_phase(70, 38, dur)
    x = np.sin(ph) * env_exp(len(ph), 0.5, 0.003)
    x += 0.5 * np.sin(ph * 2.02) * env_exp(len(ph), 0.25)
    thump = lowpass(RNG.standard_normal(int(0.08 * SR)), 300) * 2
    x[: len(thump)] += thump * env_exp(len(thump), 0.03)
    return reverb(np.tanh(x * 3.0), 1.2, 0.3)


def sfx_bling():
    out = np.zeros(int(0.9 * SR))
    for k, (f, at) in enumerate(((2637, 0.0), (3951, 0.07))):
        t = t_axis(0.8)
        x = sum(np.sin(2 * np.pi * f * m * t) * a for m, a in ((1, 1), (2.01, 0.4), (3.0, 0.2)))
        place(out, x * env_exp(len(t), 0.25) * 0.5, at)
    return reverb(out, 0.9, 0.35)


def sfx_coin():
    out = np.zeros(int(0.5 * SR))
    for f, at, d in ((988, 0.0, 0.07), (1319, 0.07, 0.35)):
        t = t_axis(d)
        x = np.sign(np.sin(2 * np.pi * f * t)) * 0.3 * env_exp(len(t), d * 0.6)
        place(out, lowpass(x, 6000), at)
    return out


def sfx_cha_ching():
    out = np.zeros(int(1.3 * SR))
    for at, f in ((0.0, 1800), (0.16, 2400)):
        t = t_axis(1.0)
        x = sum(np.sin(2 * np.pi * f * m * t) * a for m, a in ((1, 1), (2.76, 0.6), (5.4, 0.35), (8.9, 0.2)))
        place(out, x * env_exp(len(t), 0.22) * 0.35, at)
    rattle = bandpass(RNG.standard_normal(int(0.35 * SR)), 3000, 9000)
    rattle *= (np.sin(np.arange(len(rattle)) / SR * 2 * np.pi * 38) > 0.2) * env_exp(len(rattle), 0.12)
    place(out, rattle * 0.25, 0.02)
    return reverb(out, 0.7, 0.25)


def sfx_whoosh(dur=0.6):
    n = int(dur * SR)
    noise = RNG.standard_normal(n)
    out = np.zeros(n)
    block = 512
    centers = np.geomspace(400, 5000, n // block + 1)
    zi = None
    for i, c in enumerate(centers):
        seg = noise[i * block:(i + 1) * block]
        if not len(seg):
            break
        b, a = signal.butter(2, [c * 0.6 / (SR / 2), min(c * 1.6 / (SR / 2), 0.99)], "band")
        if zi is None:
            zi = signal.lfilter_zi(b, a) * 0
        y, zi = signal.lfilter(b, a, seg, zi=zi)
        out[i * block: i * block + len(y)] = y
    e = np.sin(np.pi * np.arange(n) / n) ** 2
    return norm(out * e, 0.6)


def sfx_riser(dur=2.0):
    ph, f = sweep_phase(120, 1200, dur)
    t = t_axis(dur)
    x = np.sign(np.sin(ph)) * 0.2 + np.sin(ph * 1.5) * 0.3
    noise = highpass(RNG.standard_normal(len(t)), 2000) * 0.25
    e = (t / dur) ** 2
    return reverb(lowpass(x + noise, 5000) * e, 0.8, 0.3)


def sfx_impact():
    x = sfx_vine_boom()[: int(1.4 * SR)] * 0.8
    crash = highpass(RNG.standard_normal(int(1.2 * SR)), 3000) * env_exp(int(1.2 * SR), 0.35) * 0.35
    x[: len(crash)] += crash
    return norm(reverb(x, 1.5, 0.35), 0.95)


def sfx_heartbeat(beats=3):
    out = np.zeros(int((beats * 0.9 + 0.5) * SR))
    for b in range(beats):
        for off, g in ((0.0, 1.0), (0.22, 0.7)):
            ph, _ = sweep_phase(70, 40, 0.25)
            x = np.sin(ph) * env_exp(len(ph), 0.07) * g
            place(out, x, b * 0.9 + off)
    return np.tanh(out * 2.5) * 0.9


def sfx_honk():
    out = np.zeros(int(0.9 * SR))
    for at in (0.0, 0.4):
        t = t_axis(0.3)
        f = 340 * (1 + 0.03 * np.sin(2 * np.pi * 9 * t))
        x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) + 0.6 * np.sign(np.sin(2 * np.pi * np.cumsum(f * 1.26) / SR))
        place(out, lowpass(x, 2500) * env_exp(len(t), 0.25, 0.01) * 0.25, at)
    return out


def sfx_sad_trombone():
    notes = [("A#3", 0.32), ("A3", 0.32), ("G#3", 0.32), ("G3", 1.1)]
    out = np.zeros(int(2.3 * SR))
    at = 0.0
    for n, d in notes:
        t = t_axis(d)
        vib = 1 + (0.02 * np.sin(2 * np.pi * 5.5 * t) if d > 1 else 0)
        f = note(n) * vib * np.ones_like(t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = sum(np.sin(ph * k) / k for k in range(1, 8))
        x *= np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.06)
        place(out, lowpass(x, 1800) * 0.35, at)
        at += d
    return out


def sfx_record_scratch():
    dur = 0.55
    t = t_axis(dur)
    speed = np.interp(t, [0, 0.12, 0.25, 0.4, 0.55], [1, -1.4, 1.2, -0.8, 0])
    ph = 2 * np.pi * np.cumsum(600 * speed) / SR
    x = np.sin(ph) * 0.4 + bandpass(RNG.standard_normal(len(t)), 800, 4000) * np.abs(speed) * 0.5
    return x * np.minimum(1, (dur - t) / 0.05)


def sfx_glitch():
    out = np.zeros(int(0.6 * SR))
    for i in range(10):
        d = RNG.uniform(0.015, 0.05)
        t = t_axis(d)
        f = RNG.uniform(200, 2500)
        place(out, np.sign(np.sin(2 * np.pi * f * t)) * 0.25, i * 0.055)
    return out


def sfx_bass_drop():
    dur = 2.2
    ph, _ = sweep_phase(110, 28, dur)
    t = t_axis(dur)
    x = np.tanh(np.sin(ph) * 3) * np.minimum(1, (dur - t) / 0.4)
    return reverb(x * 0.9, 1.5, 0.25)


def sfx_car_horn():
    t = t_axis(0.55)
    x = np.sign(np.sin(2 * np.pi * 415 * t)) + np.sign(np.sin(2 * np.pi * 523 * t))
    return lowpass(x, 3000) * np.minimum(1, np.minimum(t / 0.01, (0.55 - t) / 0.05)) * 0.22


def sfx_final_hit():
    out = np.zeros(int(4.0 * SR))
    place(out, sfx_impact(), 0)
    place(out, sfx_bass_drop(), 0.05, 0.8)
    t = t_axis(3.5)
    tail = lowpass(np.sin(2 * np.pi * 41 * t) + 0.4 * saw(82, t, 0.004), 300) * np.exp(-t / 1.6) * 0.5
    place(out, tail, 0.1)
    return out


def sfx_rank_up():
    """Aufsteigendes, glitzerndes Arpeggio (Rang-Aufstieg)."""
    out = np.zeros(int(1.4 * SR))
    for i, n in enumerate(["C5", "E5", "G5", "C6", "E6"]):
        t = t_axis(0.5)
        f = note(n)
        x = np.sin(2 * np.pi * f * t) + 0.5 * np.sign(np.sin(2 * np.pi * f * t)) * 0.4 + 0.3 * np.sin(2 * np.pi * f * 2 * t)
        place(out, x * env_exp(len(t), 0.16) * 0.35, i * 0.06)
    shimmer = highpass(RNG.standard_normal(int(0.9 * SR)), 6000) * env_exp(int(0.9 * SR), 0.3) * 0.12
    place(out, shimmer, 0.25)
    return reverb(out, 1.0, 0.3)


def sfx_power_down():
    dur = 1.1
    ph, _ = sweep_phase(900, 70, dur)
    t = t_axis(dur)
    x = np.sign(np.sin(ph)) * 0.35 + 0.5 * np.sin(ph * 0.5)
    x = np.round(x * 6) / 6  # Bitcrush
    return lowpass(x, 4000) * np.minimum(1, (dur - t) / 0.2)


def sfx_blip():
    t = t_axis(0.16)
    x = np.sin(2 * np.pi * 1760 * t) * (t < 0.06) + np.sin(2 * np.pi * 2637 * t) * (t >= 0.07)
    return x * np.minimum(1, (0.16 - t) / 0.02) * 0.4


def sfx_teleport():
    dur = 1.0
    ph, _ = sweep_phase(200, 2400, dur)
    t = t_axis(dur)
    x = np.sin(ph) * 0.5 + bandpass(RNG.standard_normal(len(t)), 1500, 9000) * 0.3
    x *= np.sin(np.pi * t / dur) ** 0.5
    out = np.zeros(int(1.8 * SR))
    place(out, x, 0)
    place(out, sfx_impact() * 0.6, dur * 0.9)
    return reverb(out, 1.3, 0.3)


def sfx_alarm():
    out = np.zeros(int(1.6 * SR))
    for i in range(4):
        t = t_axis(0.18)
        f = 880 if i % 2 == 0 else 660
        place(out, np.sign(np.sin(2 * np.pi * f * t)) * 0.18 * np.minimum(1, (0.18 - t) / 0.02), i * 0.2)
    return reverb(lowpass(out, 5000), 0.8, 0.2)


def sfx_explosion():
    dur = 2.2
    n = int(dur * SR)
    t = t_axis(dur)
    noise = RNG.standard_normal(n)
    body = lowpass(noise, 900, 2) * np.exp(-t / 0.5) * 1.6
    crack = highpass(noise, 2500) * np.exp(-t / 0.06) * 0.6
    ph, _ = sweep_phase(90, 30, dur)
    boom = np.sin(ph) * np.exp(-t / 0.7)
    return reverb(np.tanh((body + crack + boom) * 1.8), 1.6, 0.3)


def sfx_boing():
    """Cartoon-Feder: Ton mit schnell schwingender Tonhöhe."""
    dur = 0.7
    t = t_axis(dur)
    f = 180 + 120 * np.exp(-t * 4) * np.sin(2 * np.pi * 14 * t) + 60 * t
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 3.2) * 0.6


def sfx_crash():
    """Blech-Crash: Rauschknall + metallische Obertöne + Glasklirren."""
    out = np.zeros(int(1.6 * SR))
    t = t_axis(1.2)
    noise = RNG.standard_normal(len(t))
    place(out, bandpass(noise, 300, 4000) * np.exp(-t * 5) * 0.9, 0)
    for f in (233, 417, 691, 1103):
        place(out, np.sin(2 * np.pi * f * t + RNG.uniform(0, 6)) * np.exp(-t * 6) * 0.18, 0)
    for i in range(14):  # Glassplitter
        d = 0.05
        tt = t_axis(d)
        place(out, np.sin(2 * np.pi * RNG.uniform(3000, 7000) * tt) * np.exp(-tt * 60) * 0.25, 0.08 + i * RNG.uniform(0.02, 0.06))
    place(out, sfx_impact(), 0, 0.6)
    return norm(out, 0.9)


def sfx_airhorn():
    """Selbst gebautes Signalhorn (drei Stöße)."""
    out = np.zeros(int(1.3 * SR))
    for k, d in enumerate((0.16, 0.16, 0.55)):
        t = t_axis(d)
        x = sum(saw(f, t, 0.003) for f in (466, 554, 698)) / 3
        x = lowpass(x, 3500) * np.minimum(1, np.minimum(t / 0.01, (d - t) / 0.03))
        place(out, x * 0.5, k * 0.22)
    return out


def sfx_pop():
    t = t_axis(0.12)
    ph, _ = sweep_phase(900, 300, 0.12)
    return np.sin(ph) * np.exp(-t * 35) * 0.7


def sfx_slide_whistle(up=True):
    dur = 0.6
    t = t_axis(dur)
    ph, _ = sweep_phase(500 if up else 1600, 1600 if up else 500, dur)
    return np.sin(ph) * np.minimum(1, np.minimum(t / 0.03, (dur - t) / 0.08)) * 0.35


def sfx_buzz(dur=1.6):
    """Fliegensummen: schwankende Sägezahn-Frequenz, bandbegrenzt, lauter/leiser wie beim Vorbeifliegen."""
    t = t_axis(dur)
    f = 210 + 25 * np.sin(2 * np.pi * 7 * t) + 15 * np.sin(2 * np.pi * 2.3 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = ((ph / (2 * np.pi)) % 1.0) * 2 - 1
    x = bandpass(x, 300, 4000)
    e = (0.55 + 0.45 * np.sin(2 * np.pi * 1.1 * t)) * np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15)
    return norm(x * e, 0.45)


def sfx_tick(n=2, gap=0.5):
    out = np.zeros(int((n * gap + 0.2) * SR))
    for i in range(n):
        f = 2600 if i % 2 == 0 else 2100
        tt = t_axis(0.05)
        click = (np.sin(2 * np.pi * f * tt) + 0.5 * bandpass(RNG.standard_normal(len(tt)), 2000, 8000)) * env_exp(len(tt), 0.008)
        place(out, click * 0.7, i * gap)
    return reverb(out, 0.5, 0.2)


def sfx_lock():
    out = np.zeros(int(0.6 * SR))
    for at, f, d in ((0.0, 1500, 0.03), (0.09, 900, 0.06)):
        tt = t_axis(d)
        x = (np.sin(2 * np.pi * f * tt) * 0.6 + bandpass(RNG.standard_normal(len(tt)), 1000, 6000)) * env_exp(len(tt), d * 0.4)
        place(out, x * 0.8, at)
    return norm(reverb(out, 0.4, 0.2), 0.8)


def sfx_inhale(dur=2.2):
    n = int(dur * SR)
    t = t_axis(dur)
    x = bandpass(RNG.standard_normal(n), 500, 3500)
    sw = bandpass(RNG.standard_normal(n), 1500, 6000) * (t / dur)
    e = (t / dur) ** 1.5 * np.minimum(1, (dur - t) / 0.05)
    return norm((x + sw) * e, 0.6)


def sfx_rumble(dur=2.5):
    n = int(dur * SR)
    t = t_axis(dur)
    x = lowpass(RNG.standard_normal(n), 120) * 4 + np.sin(2 * np.pi * 38 * t) * 0.5
    e = np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.8)
    return norm(np.tanh(x * e * 1.5), 0.8)


def sfx_bloop():
    """Cartoon-Blinzeln: kurzes, tiefes "Blupp"."""
    ph, _ = sweep_phase(520, 180, 0.18)
    x = np.sin(ph) * env_exp(len(ph), 0.09)
    return norm(x, 0.7)


def sfx_sneeze_blast(dur=2.0):
    n = int(dur * SR)
    t = t_axis(dur)
    x = lowpass(RNG.standard_normal(n), 2500) * env_exp(n, 0.7, 0.01)
    boom = sfx_vine_boom()[:n] * 0.7
    x[: len(boom)] += boom
    return norm(reverb(x, 1.4, 0.3), 0.95)


def sfx_ring(rings=2):
    """Handy-Klingelton: zwei schnelle Doppeltöne pro Klingeln."""
    out = np.zeros(int((rings * 1.3 + 0.3) * SR))
    for k in range(rings):
        for j in range(8):
            tt = t_axis(0.07)
            f = 1320 if j % 2 == 0 else 1760
            x = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2 * tt)) * np.minimum(1, (0.07 - tt) / 0.01)
            place(out, x * 0.6, k * 1.3 + j * 0.075)
    return norm(reverb(out, 0.4, 0.15), 0.8)


def sfx_clock_bell():
    """Tiefer Glockenschlag (Mitternacht): Grundton + unharmonische Obertöne, langer Nachhall."""
    dur = 4.0
    t = t_axis(dur)
    f0 = 98
    x = np.zeros_like(t)
    for ratio, amp, dec in ((0.5, 0.6, 2.8), (1.0, 1.0, 2.2), (2.0, 0.55, 1.6), (2.4, 0.35, 1.1), (3.0, 0.3, 0.9), (4.2, 0.18, 0.6)):
        x += amp * np.sin(2 * np.pi * f0 * ratio * t) * np.exp(-t / dec)
    x[: int(0.01 * SR)] *= np.linspace(0, 1, int(0.01 * SR))
    hit = bandpass(RNG.standard_normal(len(t)), 800, 5000) * env_exp(len(t), 0.03) * 0.4
    return norm(reverb(x + hit, 2.5, 0.3), 0.95)


def sfx_lever():
    """Schwerer Metallhebel: Ratschen + dumpfer Schlag."""
    out = np.zeros(int(1.4 * SR))
    for i in range(6):
        tt = t_axis(0.03)
        click = bandpass(RNG.standard_normal(len(tt)), 1500, 7000) * env_exp(len(tt), 0.006)
        place(out, click * 0.6, i * 0.06)
    tt = t_axis(0.9)
    thud = (np.sin(2 * np.pi * 70 * tt) + 0.5 * np.sin(2 * np.pi * 143 * tt) + 0.3 * np.sin(2 * np.pi * 410 * tt)) * env_exp(len(tt), 0.18)
    place(out, thud, 0.38)
    return norm(reverb(out, 1.2, 0.25), 0.9)


def sfx_static(dur=1.2):
    n = int(dur * SR)
    t = t_axis(dur)
    x = bandpass(RNG.standard_normal(n), 900, 6000) * (0.6 + 0.4 * (RNG.random(n) > 0.97))
    e = np.minimum(1, t / 0.03) * np.minimum(1, (dur - t) / 0.1)
    return norm(x * e, 0.5)


def sfx_power_up(dur=1.6):
    ph, _ = sweep_phase(60, 520, dur)
    t = t_axis(dur)
    x = np.sin(ph) + 0.4 * np.sign(np.sin(ph * 2))
    return norm(lowpass(x, 2500) * np.minimum(1, t / 0.1) * np.minimum(1, (dur - t) / 0.2), 0.7)


def sfx_drone_hit():
    """Tiefer Horror-Stinger: Schlag + dissonanter Cluster, der ausklingt."""
    dur = 3.0
    t = t_axis(dur)
    x = sum(np.sin(2 * np.pi * f * t + i) for i, f in enumerate((55, 58.3, 82.4, 116.5, 123.5)))
    x = x * np.exp(-t / 1.3) * np.minimum(1, t / 0.005)
    boom = sfx_impact()[: len(t)]
    x[: len(boom)] += boom * 2
    return norm(reverb(np.tanh(x * 0.7), 2.0, 0.3), 0.95)


def sfx_old_phone(rings=3):
    """Altes Telefon: Klöppel schlägt schnell zwischen zwei Glocken, 1 s klingeln, 0.6 s Pause."""
    out = np.zeros(int((rings * 1.6 + 0.4) * SR))
    for k in range(rings):
        for j in range(20):
            tt = t_axis(0.12)
            f = 1180 if j % 2 == 0 else 1410
            x = (np.sin(2 * np.pi * f * tt) + 0.45 * np.sin(2 * np.pi * f * 2.76 * tt) + 0.2 * np.sin(2 * np.pi * f * 5.4 * tt)) * env_exp(len(tt), 0.05)
            place(out, x * 0.45, k * 1.6 + j * 0.05)
    return norm(reverb(out, 0.6, 0.2), 0.8)


def sfx_ding():
    """Aufzug-Gong: zwei weiche Glockentöne."""
    out = np.zeros(int(2.2 * SR))
    for at, f in ((0.0, 1046.5), (0.32, 830.6)):
        tt = t_axis(1.6)
        x = (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(2 * np.pi * f * 2 * tt) + 0.1 * np.sin(2 * np.pi * f * 3.01 * tt)) * env_exp(len(tt), 0.45)
        place(out, x * 0.6, at)
    return norm(reverb(out, 1.2, 0.25), 0.75)


def sfx_footsteps(n=6, gap=0.42):
    """Schritte auf Teppich/Marmor: dumpfer Absatz + kurzes Rascheln."""
    out = np.zeros(int((n * gap + 0.4) * SR))
    for i in range(n):
        tt = t_axis(0.12)
        thump = np.sin(2 * np.pi * (95 + 10 * (i % 2)) * tt) * env_exp(len(tt), 0.03)
        click = bandpass(RNG.standard_normal(len(tt)), 900, 4000) * env_exp(len(tt), 0.012) * 0.35
        place(out, (thump + click) * (0.8 if i % 2 else 0.65), i * gap)
    return norm(reverb(out, 0.7, 0.25), 0.7)


def sfx_creak(dur=1.4):
    """Knarrende Tür: reibende, langsam steigende Tonhöhe mit Rauigkeit."""
    t = t_axis(dur)
    f = 180 + 260 * (t / dur) ** 1.5 + 30 * np.sin(2 * np.pi * 3 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    grain = (np.sin(2 * np.pi * 38 * t) > 0.2).astype(float) * 0.6 + 0.4
    x = (((ph / (2 * np.pi)) % 1.0) * 2 - 1) * grain
    x = bandpass(x, 300, 3500)
    e = np.minimum(1, t / 0.1) * np.minimum(1, (dur - t) / 0.2)
    return norm(reverb(x * e, 0.6, 0.2), 0.55)


def sfx_shower(dur=3.0):
    """Rauschende Dusche: gefiltertes Rauschen mit leichtem Plätschern."""
    n = int(dur * SR)
    t = t_axis(dur)
    x = bandpass(RNG.standard_normal(n), 700, 7000)
    drops = bandpass(RNG.standard_normal(n) * (RNG.random(n) > 0.985), 1500, 5000) * 3
    e = np.minimum(1, t / 0.25) * np.minimum(1, (dur - t) / 0.4)
    return norm((x * (0.8 + 0.2 * np.sin(2 * np.pi * 3.1 * t)) + drops) * e, 0.45)


def sfx_vibrate(dur=0.9):
    """Handy vibriert: zwei kurze Brumm-Stöße."""
    t = t_axis(dur)
    x = np.sign(np.sin(2 * np.pi * 150 * t)) * 0.5 + np.sin(2 * np.pi * 300 * t) * 0.3
    gate = ((t % 0.45) < 0.3).astype(float)
    return norm(lowpass(x, 900) * gate * np.minimum(1, (dur - t) / 0.05), 0.6)


def sfx_engine(dur=2.2):
    """Sportwagen gibt Gas: Sägezahn mit steigender Drehzahl."""
    ph, _ = sweep_phase(70, 210, dur)
    t = t_axis(dur)
    x = (((ph / (2 * np.pi)) % 1.0) * 2 - 1) + 0.5 * np.sign(np.sin(ph * 0.5))
    x = lowpass(np.tanh(x * 2), 1800)
    e = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.5)
    return norm(x * e, 0.7)


def sfx_drain(dur=1.6):
    """Geld fließt ab: absteigendes Gluckern."""
    ph, _ = sweep_phase(900, 120, dur)
    t = t_axis(dur)
    x = np.sin(ph) * (0.6 + 0.4 * np.sin(2 * np.pi * 14 * t))
    return norm(x * np.minimum(1, (dur - t) / 0.2), 0.6)



def sfx_firework():
    """Pfeifende Rakete, dumpfer Knall, knisternder Funkenregen."""
    up = 0.55
    t = t_axis(up)
    ph, _ = sweep_phase(900, 2600, up)
    whistle = np.sin(ph) * np.minimum(1, t / 0.05) * 0.12
    tb = t_axis(1.6)
    boom = np.sin(2 * np.pi * 55 * tb * np.exp(-tb * 2)) * np.exp(-tb * 7) * 0.8 + RNG.normal(0, 1, len(tb)) * np.exp(-tb * 14) * 0.35
    crackle = np.zeros(len(tb))
    for _ in range(70):
        i = int(RNG.uniform(0.15, 1.5) * SR)
        n = int(0.004 * SR)
        if i + n < len(crackle):
            crackle[i:i + n] += RNG.normal(0, 1, n) * RNG.uniform(0.15, 0.4)
    return np.concatenate([whistle, boom + crackle]) * 0.8


def sfx_crowd(dur=2.4):
    """Jubelnde Menge: gefiltertes Rauschen mit Schwankungen + einzelne "Wuuh"-Rufe."""
    t = t_axis(dur)
    n = RNG.normal(0, 1, len(t))
    k = np.ones(18) / 18
    body = np.convolve(n, k, mode="same") - np.convolve(n, np.ones(90) / 90, mode="same")
    env = np.minimum(1, t / 0.25) * np.minimum(1, (dur - t) / 0.7) * (0.75 + 0.25 * np.sin(2 * np.pi * 3.1 * t) * np.sin(2 * np.pi * 1.3 * t))
    out = body * env * 2.2
    for _ in range(7):
        st = RNG.uniform(0.1, dur - 0.6); d = RNG.uniform(0.3, 0.5)
        i0 = int(st * SR); tt = t_axis(d)
        f0 = RNG.uniform(320, 620)
        ph = 2 * np.pi * np.cumsum(f0 * (1 + 0.35 * np.sin(np.pi * tt / d))) / SR
        v = (np.sin(ph) + 0.4 * np.sin(2 * ph)) * np.sin(np.pi * tt / d) * 0.12
        out[i0:i0 + len(v)] += v[: len(out) - i0]
    return out * 0.8


def sfx_whistle(far=False):
    """El-Silbón-Pfiff: sieben aufsteigende Töne (do re mi fa sol la si), gehaucht, mit Hall; far = leiser, dumpfer."""
    notes = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77]
    out = []
    for i, f in enumerate(notes):
        d = 0.34 if i < 6 else 0.9
        t = t_axis(d)
        vib = 1 + 0.012 * np.sin(2 * np.pi * 5.5 * t)
        ph = 2 * np.pi * np.cumsum(f * vib) / SR
        env = np.minimum(1, t / 0.04) * np.minimum(1, (d - t) / 0.08)
        tone = np.sin(ph) + 0.08 * np.sin(2 * ph)
        breath = RNG.normal(0, 1, len(t))
        breath = np.convolve(breath, np.ones(6) / 6, mode="same") * 0.18
        out.append((tone * 0.55 + breath * (0.5 + 0.5 * np.sin(ph))) * env)
        out.append(np.zeros(int(0.05 * SR)))
    x = np.concatenate(out)
    # einfacher Hall
    rev = np.zeros(len(x) + int(1.2 * SR))
    for k, (dl, g) in enumerate([(0.11, 0.5), (0.23, 0.35), (0.37, 0.25), (0.53, 0.18), (0.71, 0.12)]):
        i = int(dl * SR); rev[i:i + len(x)] += x * g
    rev[:len(x)] += x
    if far:
        rev = np.convolve(rev, np.ones(12) / 12, mode="same") * 0.45
    return rev * 0.45


def sfx_whistle_far():
    return sfx_whistle(far=True)


def sfx_bones():
    """Knochen klappern in einem Sack: hohle, holzige Klicks in Gruppen."""
    d = 1.6
    out = np.zeros(int(d * SR))
    for _ in range(14):
        st = RNG.uniform(0, d - 0.1)
        i = int(st * SR); n = int(0.05 * SR)
        tt = t_axis(0.05)
        f = RNG.uniform(500, 1100)
        click = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 90) + RNG.normal(0, 1, len(tt)) * np.exp(-tt * 160) * 0.4
        out[i:i + n] += click[: len(out) - i] * RNG.uniform(0.3, 0.8)
    return out * 0.7


def sfx_dog_bark():
    """Zwei Bellen: kurzer, rauer Formant-Stoß."""
    out = []
    for k in range(2):
        d = 0.22
        t = t_axis(d)
        f0 = 380 * np.exp(-t * 3)
        ph = 2 * np.pi * np.cumsum(f0) / SR
        src = np.sign(np.sin(ph)) * 0.5 + RNG.normal(0, 0.35, len(t))
        env = np.minimum(1, t / 0.01) * np.exp(-t * 9)
        y = np.convolve(src, np.ones(5) / 5, mode="same") * env
        out.append(y); out.append(np.zeros(int(0.16 * SR)))
    return np.concatenate(out) * 0.8


def sfx_crickets(dur=6.0):
    """Grillenzirpen-Teppich für Nachtszenen."""
    t = t_axis(dur)
    out = np.zeros(len(t))
    for _ in range(5):
        f = RNG.uniform(4200, 5200); rate = RNG.uniform(2.5, 4.0); ph = RNG.uniform(0, 6)
        gate = (np.sin(2 * np.pi * rate * t + ph) > 0.55).astype(float)
        trill = (np.sin(2 * np.pi * 45 * t) > 0).astype(float)
        out += np.sin(2 * np.pi * f * t) * gate * trill * RNG.uniform(0.02, 0.05)
    return out * np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 0.5)

SFX = {
    "shower": sfx_shower, "water": sfx_shower, "vibrate": sfx_vibrate, "engine": sfx_engine, "drain": sfx_drain,
    "old_phone": sfx_old_phone, "ding": sfx_ding, "elevator_ding": sfx_ding, "footsteps": sfx_footsteps, "creak": sfx_creak,
    "ring": sfx_ring, "phone_ring": sfx_ring, "clock_bell": sfx_clock_bell, "bell": sfx_clock_bell, "lever": sfx_lever,
    "static": sfx_static, "power_up": sfx_power_up, "stinger": sfx_drone_hit,
    "buzz": sfx_buzz, "fly": sfx_buzz, "tick": sfx_tick, "clock_tick": sfx_tick, "lock": sfx_lock,
    "inhale": sfx_inhale, "rumble": sfx_rumble, "bloop": sfx_bloop, "blink": sfx_bloop, "sneeze_blast": sfx_sneeze_blast,
    "boing": sfx_boing, "crash": sfx_crash, "car_crash": sfx_crash, "airhorn": sfx_airhorn, "pop": sfx_pop,
    "slide_up": sfx_slide_whistle, "slide_down": lambda: sfx_slide_whistle(False),
    "explosion": sfx_explosion,
    "rank_up": sfx_rank_up, "level_up": sfx_rank_up, "power_down": sfx_power_down, "blip": sfx_blip,
    "teleport": sfx_teleport, "alarm": sfx_alarm,
    "vine_boom": sfx_vine_boom, "bling": sfx_bling, "coin": sfx_coin, "cha_ching": sfx_cha_ching,
    "whoosh": sfx_whoosh, "riser": sfx_riser, "impact": sfx_impact, "heartbeat": sfx_heartbeat,
    "honk": sfx_honk, "sad_trombone": sfx_sad_trombone, "record_scratch": sfx_record_scratch,
    "glitch": sfx_glitch, "bass_drop": sfx_bass_drop, "car_horn": sfx_car_horn, "final_hit": sfx_final_hit,
    # Kompatibilität mit älteren Episoden
    "coin_pile": sfx_cha_ching, "crowd_cheer": sfx_crowd, "crowd": sfx_crowd, "firework": sfx_firework, "whistle": sfx_whistle, "whistle_far": sfx_whistle_far, "bones": sfx_bones, "dog_bark": sfx_dog_bark, "crickets": sfx_crickets, "fireworks": sfx_firework, "slip": sfx_whoosh, "wood_hit": sfx_heartbeat,
    "war_horn": sfx_riser, "metal_drop": sfx_impact,
}

_cache: dict[str, np.ndarray] = {}


def sfx(name: str) -> np.ndarray | None:
    fn = SFX.get(name)
    if fn is None:
        return None
    if name not in _cache:
        _cache[name] = norm(np.asarray(fn(), dtype=np.float64), 0.9)
    return _cache[name]
