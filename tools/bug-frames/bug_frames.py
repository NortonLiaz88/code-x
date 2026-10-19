#!/usr/bin/env python3
"""Turn a tester's bug recording (or a folder of screenshots) into key frames.

A screen recording of a bug is mostly frames where nothing changes. This
script keeps one frame per screen state, marks what changed between them,
and flags the moments that usually point at a bug:

  - blank: the screen is a single color (white or black screen, crash, a
    view that never rendered);
  - stuck: for a few seconds only a small area moves (a spinner that never
    finishes, a request that never returns);
  - frozen: nothing moves at all for a long stretch at the end of the video
    (the app hung or the tester was waiting on it).

Usage:
  python3 tools/bug-frames/bug_frames.py recording.mp4
  python3 tools/bug-frames/bug_frames.py shot1.png shot2.png ... -o out/
  python3 tools/bug-frames/bug_frames.py screenshots-folder/

It writes, in the output folder (default bug-frames-out/<input name>):
  sheet.png        all key frames side by side with their timestamps
  frames/*.png     each key frame, with the changed area boxed in red
  report.md        timeline of screen changes and flagged moments
  report.json      the same, for scripts
"""

import argparse
import json
import math
import os
import sys

import cv2
import numpy as np

IMAGE_EXTS = {'.png', '.jpg', '.jpeg', '.webp', '.bmp'}

# Frames are compared on a small grayscale copy: fast, and immune to
# compression noise that full-size pixels carry.
WORK_WIDTH = 270


def parse_args():
    p = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    p.add_argument('inputs', nargs='+', help='a video, image files, or a folder of images')
    p.add_argument('-o', '--out', help='output folder')
    p.add_argument('--fps', type=float, default=8, help='video frames sampled per second (default 8)')
    p.add_argument('--change', type=float, default=4.0,
                   help='mean pixel difference (0-255) that counts as a new screen (default 4)')
    p.add_argument('--status-bar', type=float, default=0.05,
                   help='top fraction of the screen to ignore: clock and notifications (default 0.05)')
    p.add_argument('--stuck-seconds', type=float, default=3.0,
                   help='how long only a small area may move before it is flagged as stuck (default 3)')
    return p.parse_args()


def prepare(frame, status_bar):
    """Small grayscale copy with the status bar blanked out."""
    h, w = frame.shape[:2]
    small = cv2.resize(frame, (WORK_WIDTH, max(1, round(h * WORK_WIDTH / w))),
                       interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    gray = cv2.GaussianBlur(gray, (3, 3), 0)
    cut = int(gray.shape[0] * status_bar)
    return gray[cut:]


def diff(a, b):
    """Mean difference and the bounding box (in a's scale) of what changed."""
    if a.shape != b.shape:
        b = cv2.resize(b, (a.shape[1], a.shape[0]))
    d = cv2.absdiff(a, b)
    mask = (d > 25).astype(np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    pts = cv2.findNonZero(mask)
    box = cv2.boundingRect(pts) if pts is not None else None
    return float(d.mean()), box, float(mask.mean())


def is_blank(gray):
    return float(gray.std()) < 6.0


def read_video(path, fps):
    cap = cv2.VideoCapture(path)
    if not cap.isOpened():
        sys.exit(f'Could not open video: {path}')
    src_fps = cap.get(cv2.CAP_PROP_FPS) or 30
    # Phone recordings have a variable frame rate: each frame's own timestamp
    # is the time, and frames are sampled by time, not by count.
    next_t = 0.0
    i = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        ms = cap.get(cv2.CAP_PROP_POS_MSEC)
        t = ms / 1000 if ms > 0 or i == 0 else i / src_fps
        if t >= next_t:
            yield t, frame
            next_t = t + 1 / fps - 0.5 / src_fps
        i += 1
    cap.release()


def read_images(paths):
    for n, path in enumerate(paths):
        frame = cv2.imread(path)
        if frame is None:
            print(f'Skipping unreadable image: {path}', file=sys.stderr)
            continue
        # Screenshots have no clock; their order stands in for time.
        yield float(n), frame, os.path.basename(path)


def stamp(t, video):
    if not video:
        return f'#{int(t) + 1}'
    m, s = divmod(t, 60)
    return f'{int(m)}:{s:04.1f}'


def scale_box(box, frame, work, status_bar):
    """Map a box on the small, status-bar-less copy back onto the frame."""
    if box is None:
        return None
    f = frame.shape[1] / work.shape[1]
    small_h = max(1, round(frame.shape[0] * WORK_WIDTH / frame.shape[1]))
    cut = int(small_h * status_bar)
    x, y, w, h = box
    return [int(x * f), int((y + cut) * f), int(math.ceil(w * f)), int(math.ceil(h * f))]


def analyze(frames, video, args):
    keys = []        # key frames: one per screen state
    events = []      # flagged moments
    last_key = None
    prev = None
    still_since = None
    small_since = None
    small_last = None
    small_flagged = False
    pending = None   # a new screen state still moving into place
    last_t = 0.0

    for item in frames:
        t, frame = item[0], item[1]
        name = item[2] if len(item) > 2 else None
        last_t = t
        work = prepare(frame, args.status_bar)

        if is_blank(work) and (not events or events[-1]['kind'] != 'blank'
                               or t - events[-1]['end'] > 1):
            events.append({'kind': 'blank', 'start': t, 'end': t,
                           'note': 'screen is a single color'})
        elif events and events[-1]['kind'] == 'blank' and is_blank(work):
            events[-1]['end'] = t

        settled = True
        if prev is not None and video:
            _, _, area = diff(work, prev)
            moving = area > 0.0002
            # A spinner or a pulse in a corner doesn't stop a screen state.
            settled = area < 0.03
            # Nothing moves at all.
            if not moving:
                still_since = still_since if still_since is not None else t
            else:
                still_since = None
            # Only a small area moves (spinner, blinking cursor, animation).
            # A pulse slows at its brightest and dimmest, so short pauses
            # don't end it.
            if moving and area < 0.03:
                small_last = t
                if small_since is None:
                    small_since, small_flagged = t, False
                elif not small_flagged and t - small_since >= args.stuck_seconds:
                    events.append({'kind': 'stuck', 'start': small_since, 'end': t,
                                   'note': 'only a small area keeps moving (loading that never ends?)'})
                    small_flagged = True
                elif small_flagged:
                    events[-1]['end'] = t
            elif moving or small_last is None or t - small_last > 1:
                small_since = None
        prev = work

        if last_key is None:
            change, box = None, None
        else:
            change, box, _ = diff(work, last_key['work'])
            if change < args.change:
                pending = None
                continue
        key = {'t': t, 'frame': frame, 'work': work, 'change': change,
               'box': scale_box(box, frame, work, args.status_bar), 'name': name}
        # Keep a new state once it stops moving, not half way through its
        # animation or a scroll.
        if not settled:
            pending = key
            continue
        pending = None
        keys.append(key)
        last_key = keys[-1]

    if pending is not None:
        keys.append(pending)

    if video and still_since is not None and last_t - still_since >= 5:
        events.append({'kind': 'frozen', 'start': still_since, 'end': last_t,
                       'note': 'nothing moves until the recording ends (hang?)'})
    return keys, events


def annotate(frame, box, label):
    """Box the changed area and add a caption strip under the frame."""
    out = frame.copy()
    thick = max(2, frame.shape[1] // 270)
    if box is not None:
        x, y, w, h = box
        cv2.rectangle(out, (x, y), (x + w, y + h), (0, 0, 255), thick)
    scale = frame.shape[1] / 400
    strip = np.full((int(50 * scale), frame.shape[1], 3), 30, np.uint8)
    cv2.putText(strip, label, (int(10 * scale), int(36 * scale)), cv2.FONT_HERSHEY_SIMPLEX,
                scale, (255, 255, 255), thick, cv2.LINE_AA)
    return np.vstack([out, strip])


def contact_sheet(images, cols=4, width=300):
    tiles = []
    for img in images:
        h = round(img.shape[0] * width / img.shape[1])
        tiles.append(cv2.resize(img, (width, h), interpolation=cv2.INTER_AREA))
    tile_h = max(t.shape[0] for t in tiles)
    rows = math.ceil(len(tiles) / cols)
    sheet = np.full((rows * (tile_h + 8) + 8, cols * (width + 8) + 8, 3), 40, np.uint8)
    for i, tile in enumerate(tiles):
        r, c = divmod(i, cols)
        y, x = 8 + r * (tile_h + 8), 8 + c * (width + 8)
        sheet[y:y + tile.shape[0], x:x + width] = tile
    return sheet


def main():
    args = parse_args()
    inputs = args.inputs
    if len(inputs) == 1 and os.path.isdir(inputs[0]):
        folder = inputs[0]
        inputs = sorted(os.path.join(folder, f) for f in os.listdir(folder)
                        if os.path.splitext(f)[1].lower() in IMAGE_EXTS)
        if not inputs:
            sys.exit(f'No images in {folder}')
        label = os.path.basename(os.path.normpath(folder))
    else:
        label = os.path.splitext(os.path.basename(inputs[0]))[0]

    video = len(inputs) == 1 and os.path.splitext(inputs[0])[1].lower() not in IMAGE_EXTS
    frames = read_video(inputs[0], args.fps) if video else read_images(inputs)
    keys, events = analyze(frames, video, args)
    if not keys:
        sys.exit('No frames could be read.')

    out = args.out or os.path.join('bug-frames-out', label)
    os.makedirs(os.path.join(out, 'frames'), exist_ok=True)

    annotated = []
    records = []
    for n, k in enumerate(keys, 1):
        when = stamp(k['t'], video)
        img = annotate(k['frame'], k['box'], f'{n}  {when}')
        file = f'frames/{n:02d}.png'
        cv2.imwrite(os.path.join(out, file), img)
        annotated.append(img)
        records.append({'n': n, 'time': round(k['t'], 2), 'stamp': when, 'file': file,
                        'source': k['name'], 'changed_box': k['box'],
                        'change': None if k['change'] is None else round(k['change'], 1),
                        'blank': is_blank(k['work'])})
    cv2.imwrite(os.path.join(out, 'sheet.png'), contact_sheet(annotated))

    for e in events:
        e['start_stamp'], e['end_stamp'] = stamp(e['start'], video), stamp(e['end'], video)

    with open(os.path.join(out, 'report.json'), 'w') as f:
        json.dump({'input': inputs if not video else inputs[0], 'video': video,
                   'frames': records, 'events': events}, f, indent=2)

    lines = [f'# Bug frames: {label}', '',
             f'{len(records)} key frames. Red boxes mark what changed since the previous one.', '']
    if events:
        lines += ['## Flagged', '']
        for e in events:
            span = e['start_stamp'] if e['start_stamp'] == e['end_stamp'] \
                else f"{e['start_stamp']} to {e['end_stamp']}"
            lines.append(f"- **{e['kind']}** at {span}: {e['note']}")
        lines.append('')
    lines += ['## Timeline', '']
    for r in records:
        what = 'first frame' if r['change'] is None else f"change {r['change']}"
        src = f" ({r['source']})" if r['source'] else ''
        flag = ' **blank**' if r['blank'] else ''
        lines.append(f"- {r['stamp']}{src}: [{r['file']}]({r['file']}), {what}{flag}")
    with open(os.path.join(out, 'report.md'), 'w') as f:
        f.write('\n'.join(lines) + '\n')

    print(f'{len(records)} key frames, {len(events)} flagged moments -> {out}')


if __name__ == '__main__':
    main()
