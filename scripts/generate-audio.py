#!/usr/bin/env python3
# Lokální WAV smyčky pro hru. Bez ElevenLabs: čistý Python, ať Dia má co přehrát přes <audio>.
import math
import os
import random
import struct
import wave

ROOT = os.path.join(os.path.dirname(__file__), "..", "assets", "audio")
SR = 22050


def write_wav(name, samples):
    os.makedirs(ROOT, exist_ok=True)
    path = os.path.join(ROOT, name)
    with wave.open(path, "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        frames = b"".join(struct.pack("<h", max(-32767, min(32767, int(x * 32767)))) for x in samples)
        w.writeframes(frames)
    print(path, round(len(samples) / SR, 3), "s")


def clamp(x):
    return max(-1.0, min(1.0, x))


def engine_loop(rpm, seconds, rasp, seed):
    rnd = random.Random(seed)
    firing = rpm / 60.0 * 4.0
    n_cycles = max(8, int(round(firing * seconds)))
    n = int(round(n_cycles * SR / firing))
    out = [0.0] * n
    for i in range(n):
        t = i / SR
        phase = (t * firing) % 1.0
        pulse = math.exp(-phase * (14 + rasp * 10))
        fund = firing
        v = pulse * (
            0.55 * math.sin(2 * math.pi * fund * t)
            + 0.28 * math.sin(4 * math.pi * fund * t)
            + 0.14 * math.sin(6 * math.pi * fund * t)
            + 0.08 * math.sin(8 * math.pi * fund * t)
        )
        v += rasp * pulse * 0.12 * math.sin(2 * math.pi * fund * 5.15 * t)
        v += (0.03 + 0.05 * rasp) * (rnd.random() * 2 - 1)
        # nízký hukot klikové skříně
        v += 0.08 * math.sin(2 * math.pi * (rpm / 60.0) * t)
        out[i] = clamp(v * (0.55 + 0.2 * rasp))
    peak = max(abs(x) for x in out) or 1.0
    return [x / peak * 0.85 for x in out]


def tone(freq, dur, kind="square", vol=0.35):
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        env = min(1.0, i / (0.008 * SR)) * min(1.0, (n - i) / (0.04 * SR))
        ph = (t * freq) % 1.0
        if kind == "square":
            s = 1.0 if ph < 0.5 else -1.0
        elif kind == "sine":
            s = math.sin(2 * math.pi * freq * t)
        else:
            s = 2 * ph - 1
        out.append(clamp(s * env * vol))
    return out


def thud():
    n = int(SR * 0.28)
    rnd = random.Random(3)
    out = []
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 14)
        s = 0.7 * math.sin(2 * math.pi * (110 - t * 250) * t) + 0.35 * (rnd.random() * 2 - 1)
        out.append(clamp(s * env * 0.9))
    return out


def main():
    write_wav("engine-idle.wav", engine_loop(900, 1.2, 0.25, 11))
    write_wav("engine-on.wav", engine_loop(3200, 1.0, 0.85, 23))
    write_wav("beep.wav", tone(520, 0.16, "square", 0.28))
    write_wav("go.wav", tone(880, 0.42, "square", 0.32))
    write_wav("hit.wav", thud())
    write_wav("gate.wav", tone(740, 0.12, "sine", 0.22) + tone(980, 0.10, "sine", 0.18))


if __name__ == "__main__":
    main()
