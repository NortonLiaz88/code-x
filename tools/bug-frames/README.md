# Bug frames

Turns a tester's screen recording of a bug (or a folder of screenshots) into the few frames that matter, so a bug can be read at a glance instead of scrubbing a video.

```sh
python3 -m pip install -r tools/bug-frames/requirements.txt
python3 tools/bug-frames/bug_frames.py recording.mp4
```

It keeps one frame per screen state, boxes in red what changed since the previous one, and flags:

- **blank**: the screen is a single color (white or black screen, a view that never rendered);
- **stuck**: for a few seconds only a small area moves (a spinner that never finishes);
- **frozen**: nothing moves until the recording ends (a hang).

Output goes to `bug-frames-out/<name>/`: `sheet.png` (all key frames side by side), `frames/`, `report.md` (timeline and flags) and `report.json`. Run with `--help` for the thresholds.

## Asking testers for a recording

On Android, testers record with the screen recorder in quick settings. Turning on **Developer options > Show taps** makes each tap visible in the video. Ask them to start a few seconds before the bug and stop a few seconds after it.
