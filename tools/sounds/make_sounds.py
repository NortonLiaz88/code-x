"""Writes the app's feedback sounds as small WAV files.

Calm rules: soft sine notes, quiet (peak at a quarter of full scale), no
clicks (every note fades in and out), short (at most 400 ms), and the same
sound every time. Run from the repository root:

    python3 tools/sounds/make_sounds.py
"""

import math
import struct
import sys
import wave
from pathlib import Path

RATE = 22050
PEAK = 0.25
OUT = Path("android/app/src/main/res/raw")

# Note frequencies in Hz.
C4, E4, G4, C5, E5, G5 = 261.63, 329.63, 392.00, 523.25, 659.25, 783.99

# Each sound is a list of (frequency, start ms, length ms).
SOUNDS = {
    # One light, high note.
    "feedback_message_sent": [(E5, 0, 90)],
    # Two gentle notes going up: the tutor answered.
    "feedback_message_received": [(C5, 0, 110), (E5, 90, 130)],
    # A soft rising third.
    "feedback_correct": [(E5, 0, 120), (G5, 110, 170)],
    # A low, quiet step down: not an alarm.
    "feedback_wrong": [(G4, 0, 140), (E4, 130, 200)],
    # One level note, neither up nor down: here is the answer.
    "feedback_answer_shown": [(C5, 0, 220)],
    # A short rising chord, played one note after another.
    "feedback_activity_done": [(C5, 0, 140), (E5, 110, 140), (G5, 220, 180)],
}

FADE_MS = 15


def note(freq, length_ms):
    count = int(RATE * length_ms / 1000)
    fade = int(RATE * FADE_MS / 1000)
    samples = []
    for i in range(count):
        # Fade in, then a slow decay with a fade out at the end.
        envelope = min(1.0, i / fade, (count - i) / fade)
        envelope *= math.exp(-2.5 * i / count)
        samples.append(envelope * math.sin(2 * math.pi * freq * i / RATE))
    return samples


def render(notes):
    total = max(int(RATE * (start + length) / 1000) for _, start, length in notes)
    mix = [0.0] * total
    for freq, start, length in notes:
        offset = int(RATE * start / 1000)
        for i, value in enumerate(note(freq, length)):
            mix[offset + i] += value
    loudest = max(abs(v) for v in mix) or 1.0
    return [v / loudest * PEAK for v in mix]


def write(path, samples):
    with wave.open(str(path), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes(
            b"".join(struct.pack("<h", int(v * 32767)) for v in samples)
        )


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, notes in SOUNDS.items():
        samples = render(notes)
        write(OUT / f"{name}.wav", samples)
        print(f"{name}.wav  {len(samples) * 1000 // RATE} ms")


if __name__ == "__main__":
    sys.exit(main())
