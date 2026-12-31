"""Tests for bug_frames.py and motion_check.py on made-up recordings.

  python3 -m unittest discover tools/bug-frames
"""

import json
import math
import os
import subprocess
import sys
import tempfile
import unittest

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 360, 720, 30


def screen():
    """A chat-like screen: gray bubbles on a light background."""
    f = np.full((H, W, 3), 245, np.uint8)
    for i in range(4):
        cv2.rectangle(f, (20, 100 + i * 100), (260, 160 + i * 100), (200, 200, 200), -1)
    return f


def bubble(f, y, alpha=1.0):
    """Draws the new message bubble at y with the given opacity."""
    o = f.copy()
    cv2.rectangle(o, (100, y), (340, y + 80), (97, 183, 96), -1)
    return cv2.addWeighted(o, alpha, f, 1 - alpha, 0)


def ease_out(p):
    return 1 - (1 - p) ** 3


class Recording:
    def __init__(self, folder, name):
        self.path = os.path.join(folder, name + '.mp4')
        self.out = cv2.VideoWriter(self.path, cv2.VideoWriter_fourcc(*'mp4v'), FPS, (W, H))
        self.last = screen()

    def hold(self, seconds, frame=None):
        self.last = self.last if frame is None else frame
        for _ in range(round(seconds * FPS)):
            self.out.write(self.last)

    def animate(self, seconds, draw):
        """draw(p) for p from 0 to 1 over the given time."""
        n = max(1, round(seconds * FPS))
        for i in range(1, n + 1):
            self.last = draw(i / n)
            self.out.write(self.last)

    def pulse(self, seconds, period):
        base = self.last
        for i in range(round(seconds * FPS)):
            a = 0.5 + 0.5 * math.sin(2 * math.pi * i / (FPS * period))
            o = base.copy()
            cv2.circle(o, (40, 660), 12, (120, 120, 120), -1)
            self.out.write(cv2.addWeighted(o, a, base, 1 - a, 0))

    def close(self):
        self.out.release()
        return self.path


def run(script, *args):
    p = subprocess.run([sys.executable, os.path.join(HERE, script), *args],
                       capture_output=True, text=True)
    return p.returncode


class MotionCheckTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)

    def check(self, rec, *args):
        out = os.path.join(self.dir.name, 'out-' + os.path.basename(rec))
        code = run('motion_check.py', rec, '-o', out, *args)
        with open(os.path.join(out, 'report.json')) as f:
            return code, json.load(f)

    def recording(self, name):
        rec = Recording(self.dir.name, name)
        rec.hold(0.5)
        return rec

    def test_calm_fade_and_pulse_pass(self):
        rec = self.recording('calm')
        base = rec.last
        rec.animate(0.2, lambda p: bubble(base, 500 + round(8 * (1 - ease_out(p))), ease_out(p)))
        rec.hold(0.5)
        rec.pulse(4, 1.2)
        rec.hold(0.5)
        code, report = self.check(rec.close())
        self.assertEqual(code, 0, report)
        kinds = [e['kind'] for e in report['episodes']]
        self.assertEqual(kinds, ['transition', 'loop'])
        self.assertAlmostEqual(report['episodes'][0]['ms'], 200, delta=40)
        self.assertAlmostEqual(report['episodes'][1]['period'], 1.2, delta=0.15)

    def test_slow_transition_fails(self):
        rec = self.recording('slow')
        base = rec.last
        rec.animate(0.5, lambda p: bubble(base, 500, ease_out(p)))
        rec.hold(0.5)
        code, report = self.check(rec.close())
        self.assertEqual(code, 1)
        self.assertTrue(report['episodes'][0]['broken'][0].startswith('slow'))

    def test_spring_overshoot_fails(self):
        rec = self.recording('spring')
        base = rec.last

        # Rises from 540 to 40 px past its place (460), then settles back to
        # 500, in 250 ms.
        def spring(p):
            y = 540 - 80 * ease_out(p / 0.6) if p < 0.6 else 460 + 40 * (p - 0.6) / 0.4
            return bubble(base, round(y))
        rec.animate(0.25, spring)
        rec.hold(0.5)
        code, report = self.check(rec.close())
        self.assertEqual(code, 1)
        self.assertTrue(report['episodes'][0]['overshoot'])

    def test_flash_fails(self):
        rec = self.recording('flash')
        base = rec.last
        dark = np.full_like(base, 20)
        rec.hold(0.1, dark)
        rec.hold(0.1, base)
        rec.hold(0.5)
        code, report = self.check(rec.close())
        self.assertEqual(code, 1)
        self.assertTrue(any(not f['during_long'] for f in report['flashes']))

    def test_fast_loop_fails(self):
        rec = self.recording('fastloop')
        rec.pulse(3, 0.4)
        rec.hold(0.5)
        code, report = self.check(rec.close())
        self.assertEqual(code, 1)
        self.assertTrue(report['episodes'][0]['broken'][0].startswith('fast loop'))

    def test_reduced_instant_change_passes(self):
        rec = self.recording('instant')
        rec.hold(0.5, bubble(rec.last, 500))
        code, report = self.check(rec.close(), '--reduced')
        self.assertEqual(code, 0, report)
        self.assertEqual(len(report['episodes']), 1)

    def test_reduced_fade_fails(self):
        rec = self.recording('reducedfade')
        base = rec.last
        rec.animate(0.2, lambda p: bubble(base, 500, ease_out(p)))
        rec.hold(0.5)
        code, report = self.check(rec.close(), '--reduced')
        self.assertEqual(code, 1)
        self.assertTrue(report['episodes'][0]['broken'][0].startswith('animated'))

    def test_reduced_instant_changes_close_together_pass(self):
        # A button dims, the new screen comes, and the button comes back.
        rec = self.recording('steps')
        base = bubble(rec.last, 500)
        rec.hold(0.5, base)
        rec.hold(0.07, bubble(rec.last, 500, 0.3))
        other = cv2.flip(base, 1)
        rec.hold(0.07, bubble(other, 200, 0.7))
        rec.hold(0.5, bubble(other, 200))
        code, report = self.check(rec.close(), '--reduced')
        self.assertEqual(code, 0, report)

    def test_reduced_fade_cut_short_by_a_new_screen_fails(self):
        rec = self.recording('cutshort')
        base = rec.last
        rec.hold(0.5, bubble(base, 500))
        rec.animate(0.14, lambda p: bubble(base, 500, 1 - 0.35 * p))
        rec.hold(0.5, cv2.flip(base, 1))
        code, report = self.check(rec.close(), '--reduced')
        self.assertEqual(code, 1)
        self.assertTrue(report['episodes'][-1]['broken'][0].startswith('animated'))

    def test_reduced_slide_fails(self):
        rec = self.recording('slide')
        base = rec.last
        rec.animate(0.2, lambda p: bubble(base, 600 - round(100 * p)))
        rec.hold(0.5)
        code, report = self.check(rec.close(), '--reduced')
        self.assertEqual(code, 1)
        self.assertTrue(report['episodes'][0]['broken'][0].startswith('animated'))


class BugFramesTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)

    def test_key_frame_waits_for_the_animation_to_end(self):
        rec = Recording(self.dir.name, 'fade')
        rec.hold(1)
        base = rec.last
        rec.animate(0.3, lambda p: bubble(base, 500, ease_out(p)))
        rec.hold(1)
        out = os.path.join(self.dir.name, 'out')
        self.assertEqual(run('bug_frames.py', rec.close(), '-o', out), 0)
        with open(os.path.join(out, 'report.json')) as f:
            frames = json.load(f)['frames']
        self.assertEqual(len(frames), 2)
        self.assertGreaterEqual(frames[1]['time'], 1.3)

    def test_soft_pulse_is_flagged_stuck(self):
        rec = Recording(self.dir.name, 'pulse')
        rec.hold(0.5)
        rec.pulse(6, 1.2)
        out = os.path.join(self.dir.name, 'out')
        self.assertEqual(run('bug_frames.py', rec.close(), '-o', out), 0)
        with open(os.path.join(out, 'report.json')) as f:
            events = json.load(f)['events']
        self.assertIn('stuck', [e['kind'] for e in events])


if __name__ == '__main__':
    unittest.main()
