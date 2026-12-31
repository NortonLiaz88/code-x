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

## Motion check

`motion_check.py` checks a recording against the motion rules (150 to 250 ms, ease-out, no bounce, no flashing, easy to turn off):

```sh
python3 tools/bug-frames/motion_check.py chat-motion-on.mp4
python3 tools/bug-frames/motion_check.py chat-motion-off.mp4 --reduced
```

It reads every frame with its own timestamp, splits the changes on screen into episodes and flags:

- **slow**: a transition visible for longer than 250 ms (`--max-ms`). The tail of an ease-out moves too little to see and isn't counted, so a 250 ms cubic ease-out measures about 200 ms;
- **overshoot**: something moves past where it ends and comes back (bounce, spring);
- **fast loop**: a loop repeating faster than every 0.8 s (`--min-period`);
- **flash**: part of the screen gets brighter and darker again within half a second;
- **animated** (with `--reduced`): anything that changes little by little (a fade, a slide), or loops, with Reduce motion on. Instant changes close together, like a button that dims and then the new screen, are fine. A fade of only a few grey levels, like a very pale button cut short by the next screen, is too faint to tell from video compression, and text typed by adb is flagged: look at the frames.

Loops and long changes (scrolling, the keyboard, typing) are listed under "Check by eye": a loop is fine only if it is the calm loading pulse. Output goes to `bug-frames-out/<name>-motion/`: `report.md`, `report.json` and a strip of frames per episode in `episodes/`. It exits with 1 when a rule is broken.

Record motion checks at the phone's full frame rate and with **Show taps** off: the tap circles count as motion. Android's scroll bar fades out after every scroll; it shows up as a small, slow change at the right edge and can be ignored. A flash can also be content jumping away and back, like a list that scrolls and then snaps back: look at the frames around it.

## Tests

```sh
python3 -m unittest discover tools/bug-frames
```

## Asking testers for a recording

On Android, testers record with the screen recorder in quick settings. Turning on **Developer options > Show taps** makes each tap visible in the video. Ask them to start a few seconds before the bug and stop a few seconds after it.
