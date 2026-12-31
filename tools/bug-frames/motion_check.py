#!/usr/bin/env python3
"""Check a screen recording against the CodeX motion rules.

Every frame is read with its own timestamp, and the changes on screen are
split into episodes (one animation, one scroll, one screen change). Each
episode is measured and checked:

  - slow: a transition takes longer than --max-ms (default 250 ms);
  - overshoot: something moves past where it ends and comes back (bounce,
    spring);
  - fast loop: a loop repeats faster than --min-period (default 0.8 s);
  - flash: an area of the screen gets brighter and darker again (or the
    reverse) within half a second;
  - animated: with --reduced (a recording made with Reduce motion on), any
    change that is gradual (a fade, a slide), and any loop. Several instant
    changes in a row, like a button that dims and then the new screen, pass.

Loops, and changes that last longer than a second without repeating
(scrolling, the keyboard, typing), are listed to check by eye.

Usage:
  python3 tools/bug-frames/motion_check.py chat-motion-on.mp4
  python3 tools/bug-frames/motion_check.py chat-motion-off.mp4 --reduced

It writes, in the output folder (default bug-frames-out/<input name>-motion):
  episodes/*.png   each episode as a strip of frames, the moving area boxed
  report.md        every episode with its duration, and what broke a rule
  report.json      the same, for scripts

Exits with 1 when a rule is broken, so it can gate a check.
"""

import argparse
import json
import os
import sys

import cv2
import numpy as np

from bug_frames import annotate, contact_sheet, prepare

# A pixel counts as changed above this difference (0-255). Lower than
# bug_frames.py so that soft fades are seen; the blur in prepare() keeps
# compression noise under it.
PIXEL_CHANGE = 4
# A transition lasts while some pixels differ from its first and last frame
# by more than this: the end of an ease-out is too soft to see frame to frame.
SETTLED = 3
# Fraction of the screen that must change for a frame to count as moving.
MOVING_AREA = 0.0005
# Still time that ends an episode. Long enough that a pulse, which nearly
# stops at its brightest and dimmest, stays one episode.
GAP_SECONDS = 0.25
# Phone recorders write a frame only when the screen changes: after a pause,
# a change is taken to start one frame (at 60 fps) before the frame showing it.
FRAME_GUESS = 1 / 60
# No frame at all for this long means nothing changed: it ends an episode
# sooner than GAP_SECONDS, which waits out a pulse's slow moments.
NO_FRAMES_SECONDS = 0.1
# Episodes at least this long are loops or long changes, not transitions.
LONG_SECONDS = 1.0
# Work frames kept per episode for the overshoot and loop checks.
MAX_EPISODE_FRAMES = 600
# Flash: a cell's brightness (relative luminance, 0-1) swings by this much
# and back within FLASH_SECONDS, with the darker state under 0.8 (WCAG 2.3.1).
FLASH_SWING = 0.1
FLASH_SECONDS = 0.5
FLASH_GRID = (3, 6)

# Gradual change, for --reduced. A fade takes a pixel through several levels:
# within FADE_SECONDS it moves by at least FADE_CHANGE, and no single frame
# makes more than FADE_STEP of that. An instant change makes all of it in one
# frame, and two in a row make at least half in one.
FADE_SECONDS = 0.15
FADE_CHANGE = 6
FADE_STEP = 0.45
# A slide or a scroll changes each pixel at once, but other pixels in every
# frame: this many frames running, no further apart than RUN_SECONDS, with a
# change stronger than what compression leaves.
SLIDE_FRAMES = 3
SLIDE_CHANGE = 16
RUN_SECONDS = 0.04
# Pixels of the small working frame that must take part, in either case.
MIN_PIXELS = 40

# sRGB gray level to relative luminance.
LINEAR = ((np.arange(256) / 255.0) ** 2.2).astype(np.float32)


def parse_args():
    p = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    p.add_argument('video', help='a screen recording')
    p.add_argument('-o', '--out', help='output folder')
    p.add_argument('--reduced', action='store_true',
                   help='the recording was made with Reduce motion on: nothing may animate')
    p.add_argument('--max-ms', type=float, default=250,
                   help='longest a transition may take (default 250)')
    p.add_argument('--min-period', type=float, default=0.8,
                   help='shortest period a loop may have, in seconds (default 0.8)')
    p.add_argument('--status-bar', type=float, default=0.05,
                   help='top fraction of the screen to ignore: clock and notifications (default 0.05)')
    return p.parse_args()


def read_frames(path):
    """Yields (index, seconds, frame), using each frame's own timestamp:
    phone recordings have a variable frame rate."""
    cap = cv2.VideoCapture(path)
    if not cap.isOpened():
        sys.exit(f'Could not open video: {path}')
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    i = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        ms = cap.get(cv2.CAP_PROP_POS_MSEC)
        yield i, (ms / 1000 if ms > 0 or i == 0 else i / fps), frame
        i += 1
    cap.release()


def grab(path, indexes):
    """The full-size frames at the given indexes."""
    wanted, found = set(indexes), {}
    for i, _, frame in read_frames(path):
        if i in wanted:
            found[i] = frame
        if len(found) == len(wanted):
            break
    return found


def changed(a, b):
    """Fraction of the screen that changed, and the mask of where."""
    mask = (cv2.absdiff(a, b) > PIXEL_CHANGE).astype(np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return float(mask.mean()), mask


def small(crop, size=64):
    """Crops for the loop check, at most size x size."""
    h, w = crop.shape[:2]
    f = min(1.0, size / max(h, w))
    return cv2.resize(crop, (max(1, round(w * f)), max(1, round(h * f))),
                      interpolation=cv2.INTER_AREA).astype(np.float32)


def overshoots(crops):
    """True when the region moves away from its final state after getting
    closer to it: a bounce or a spring. An ease-out only gets closer."""
    final = crops[-1].astype(np.float32)
    dist = [float(np.abs(c.astype(np.float32) - final).mean()) for c in crops]
    lowest = dist[0]
    for d in dist[1:]:
        if d - lowest > max(4.0, 0.2 * dist[0]):
            return True
        lowest = min(lowest, d)
    return False


def settled_span(crops):
    """Index of the last frame still like the first one and of the first
    frame already like the last one."""
    # Compression leaves a few pixels off for a while after a change; under
    # 1% of the whole change counts as settled.
    whole = int((cv2.absdiff(crops[0], crops[-1]) > SETTLED).sum())

    def differs(a, b):
        return int((cv2.absdiff(a, b) > SETTLED).sum()) > max(4, 0.01 * whole)
    first = 0
    while first + 1 < len(crops) and not differs(crops[first + 1], crops[0]):
        first += 1
    final = len(crops) - 1
    while final - 1 > first and not differs(crops[final - 1], crops[-1]):
        final -= 1
    return first, final


def fades(crops, ts):
    """True when enough of the screen passes through levels in between."""
    frames = [c.astype(np.int16) for c in crops]
    steps = [np.abs(b - a) for a, b in zip(frames, frames[1:])]
    for a in range(len(frames) - 3):
        biggest = np.maximum(steps[a], steps[a + 1])
        for b in range(a + 3, len(frames)):
            if ts[b] - ts[a] > FADE_SECONDS:
                break
            biggest = np.maximum(biggest, steps[b - 1])
            whole = np.abs(frames[b] - frames[a])
            mask = ((whole >= FADE_CHANGE) & (biggest <= FADE_STEP * whole)).astype(np.uint8)
            mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
            if mask.sum() > MIN_PIXELS:
                return True
    return False


def slides(crops, ts):
    """True when something strong changes in every frame for a while."""
    run = 0
    for k in range(1, len(crops)):
        mask = (cv2.absdiff(crops[k], crops[k - 1]) > SLIDE_CHANGE).astype(np.uint8)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        if mask.sum() <= MIN_PIXELS:
            run = 0
        elif run and ts[k] - ts[k - 1] <= RUN_SECONDS:
            run += 1
        else:
            run = 1
        if run >= SLIDE_FRAMES:
            return True
    return False


def loop_period(crops, ts):
    """The period in seconds when the frames repeat, else None."""
    # Up to 4 s of frames, about 30 per second, is enough to see a repeat.
    dt = (ts[-1] - ts[0]) / max(1, len(ts) - 1)
    step = max(1, round((1 / 30) / dt)) if dt > 0 else 1
    frames = [small(c) for c in crops[::step]][:120]
    dt *= step
    n = len(frames)
    first = max(1, round(0.25 / dt))
    if n < 2 * first + 2:
        return None
    lags = range(first, n // 2 + 1)
    diffs = [np.mean([np.abs(frames[k] - frames[k + lag]).mean() for k in range(n - lag)])
             for lag in lags]
    peak = max(diffs)
    if peak < 1:
        return None
    best = int(np.argmin(diffs))
    # A repeat: frames one period apart look alike, half a period apart don't.
    if diffs[best] < 0.35 * peak and best < len(diffs) - 1:
        return lags[best] * dt
    return None


def find_episodes(path, status_bar):
    """Splits the recording into episodes of change. Also returns per frame
    the brightness of a grid of cells, for the flash check."""
    episodes, cells, thumbs, times = [], [], [], []
    prev = cur = None
    for i, t, frame in read_frames(path):
        work = prepare(frame, status_bar)
        cells.append(cv2.resize(LINEAR[work], FLASH_GRID, interpolation=cv2.INTER_AREA))
        thumbs.append(cv2.resize(work, (FLASH_GRID[0] * 8, FLASH_GRID[1] * 8),
                                 interpolation=cv2.INTER_AREA))
        times.append(t)
        if prev is not None:
            # No frames for a while: the screen was still.
            if cur is not None and t - prev[1] > NO_FRAMES_SECONDS:
                episodes.append(cur)
                cur = None
            area, mask = changed(prev[2], work)
            if area > MOVING_AREA:
                if cur is None:
                    paused = t - prev[1] > NO_FRAMES_SECONDS
                    start = t - FRAME_GUESS if paused else prev[1]
                    cur = {'idx': [prev[0]], 'ts': [start], 'work': [prev[2]],
                           'union': np.zeros_like(mask), 'steps': 0, 'last': 0}
                cur['union'] |= mask
                cur['steps'] += 1
            if cur is not None:
                cur['idx'].append(i)
                cur['ts'].append(t)
                if len(cur['work']) < MAX_EPISODE_FRAMES:
                    cur['work'].append(work)
                if area > MOVING_AREA:
                    cur['last'] = len(cur['idx']) - 1
                elif t - cur['ts'][cur['last']] > GAP_SECONDS:
                    episodes.append(cur)
                    cur = None
        prev = (i, t, work)
    if cur is not None:
        cur['unfinished'] = True
        episodes.append(cur)
    return episodes, np.array(cells), np.array(thumbs), np.array(times)


def measure(ep):
    """Duration, region and kind of an episode."""
    last = ep['last']
    pts = cv2.findNonZero(ep['union'])
    x, y, w, h = cv2.boundingRect(pts)
    period = None
    if ep['ts'][last] - ep['ts'][0] >= LONG_SECONDS:
        crops = [f[y:y + h, x:x + w] for f in ep['work'][:last + 1]]
        period = loop_period(crops, ep['ts'][:len(crops)])
        kind = 'loop' if period else 'long'
        first, final, frames = 0, last, ep['steps']
    else:
        # The still frames after the last big step hold the soft end of an
        # ease-out, and the state it settles in.
        crops = [f[y:y + h, x:x + w] for f in ep['work']]
        kind = 'transition'
        first, final = settled_span(crops)
        crops = crops[first:final + 1]
        frames = final - first
    ts, idx = ep['ts'], ep['idx']
    # The first frame's time can be a guess, which only matters for the first
    # step: a real animation has more.
    gradual = kind == 'transition' and (
        fades(crops, ts[first:final + 1]) or slides(crops, ts[first:final + 1]))
    return {
        'start': ts[first], 'end': ts[final], 'ms': round((ts[final] - ts[first]) * 1000),
        'frames': frames, 'kind': kind,
        'period': None if period is None else round(period, 2),
        'area': round(float(ep['union'].mean()), 4),
        'box': [x, y, w, h],
        'overshoot': kind == 'transition' and len(crops) > 2 and overshoots(crops),
        'gradual': gradual,
        'unfinished': ep.get('unfinished', False),
        'first': idx[first], 'final': idx[final],
        'all': idx[first:final + 1],
    }


def find_flashes(cells, thumbs, times):
    """Moments where a cell gets brighter and darker again (or the reverse)
    within FLASH_SECONDS and ends up as it was. Returns [start, end, cells]
    per flash."""
    found = []
    rows, cols = cells.shape[1:]
    for r in range(rows):
        for c in range(cols):
            series = cells[:, r, c]
            patch = thumbs[:, r * 8:(r + 1) * 8, c * 8:(c + 1) * 8].astype(np.float32)
            extreme, direction, swings = series[0], 0, []
            for i, v in enumerate(series):
                if (direction >= 0 and v < extreme or direction <= 0 and v > extreme) \
                        and abs(v - extreme) >= FLASH_SWING and min(v, extreme) < 0.8:
                    swings.append(i)
                    direction = 1 if v > extreme else -1
                    extreme = v
                elif direction > 0 and v > extreme or direction < 0 and v < extreme:
                    extreme = v
            for a, b in zip(swings, swings[1:]):
                # A flash comes back to what was there; a scroll moves on to
                # other content.
                back = np.abs(patch[a - 1] - patch[b]).mean() < 12 if a > 0 else True
                if times[b] - times[a] <= FLASH_SECONDS and back:
                    found.append((times[a], times[b]))
    # One flash often covers several cells.
    found.sort()
    merged = []
    for a, b in found:
        if merged and a <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], b)
            merged[-1][2] += 1
        else:
            merged.append([a, b, 1])
    return merged


def check(ep, args, frame_dt):
    """The rules this episode breaks."""
    broken = []
    if args.reduced:
        if ep['kind'] == 'loop':
            broken.append('animated: loops with Reduce motion on')
        elif ep['gradual']:
            broken.append(f"animated: changes little by little over {ep['ms']} ms "
                          'with Reduce motion on')
        return broken
    # Visible time: the last ~quarter of an ease-out changes too little to
    # see, so it is not counted. One frame of slack for where frames fall.
    if ep['kind'] == 'transition' and ep['ms'] > args.max_ms + frame_dt * 1000:
        broken.append(f"slow: {ep['ms']} ms, over {args.max_ms:.0f} ms")
    if ep['overshoot']:
        broken.append('overshoot: moves past where it ends and comes back')
    if ep['kind'] == 'loop' and ep['period'] < args.min_period:
        broken.append(f"fast loop: repeats every {ep['period']} s, under {args.min_period} s")
    return broken


def stamp(t):
    m, s = divmod(t, 60)
    return f'{int(m)}:{s:06.3f}'


def main():
    args = parse_args()
    label = os.path.splitext(os.path.basename(args.video))[0]
    out = args.out or os.path.join('bug-frames-out', f'{label}-motion')
    os.makedirs(os.path.join(out, 'episodes'), exist_ok=True)

    raw, cells, thumbs, times = find_episodes(args.video, args.status_bar)
    if len(times) < 2:
        sys.exit('No frames could be read.')
    frame_dt = float(np.median(np.diff(times)))
    episodes = [measure(e) for e in raw]

    long_spans = [(e['start'], e['end']) for e in episodes if e['kind'] == 'long']
    flashes = []
    for a, b, n in find_flashes(cells, thumbs, times):
        # Scrolling past light and dark content swings brightness too; flashes
        # inside a long change are left to check by eye.
        during_long = any(s <= a and b <= e for s, e in long_spans)
        flashes.append({'start': a, 'end': b, 'cells': n, 'during_long': during_long})

    # Frames for the strips: start, middle and end of each episode, plus the
    # frames between for short ones, up to 6.
    picks = {}
    for n, e in enumerate(episodes):
        idx = e['all']
        if len(idx) > 6:
            idx = [idx[round(k * (len(idx) - 1) / 5)] for k in range(6)]
        picks[n] = sorted(set(idx))
    frames = grab(args.video, [i for p in picks.values() for i in p])
    tmap = dict(zip(range(len(times)), times))

    violations = 0
    records = []
    for n, e in enumerate(episodes, 1):
        e['broken'] = check(e, args, frame_dt)
        violations += len(e['broken'])
        sample = next(iter(frames.values()))
        f = sample.shape[1] / 270
        cut = int(round(sample.shape[0] * 270 / sample.shape[1]) * args.status_bar)
        x, y, w, h = e['box']
        box = [int(x * f), int((y + cut) * f), int(w * f), int(h * f)]
        strip = [annotate(frames[i], box, f'+{max(0, round((tmap[i] - e["start"]) * 1000))} ms')
                 for i in picks[n - 1] if i in frames]
        file = f'episodes/{n:02d}.png'
        cv2.imwrite(os.path.join(out, file), contact_sheet(strip, cols=6, width=200))
        records.append({k: v for k, v in e.items() if k not in ('all',)} | {'n': n, 'file': file})

    flash_broken = [fl for fl in flashes if not fl['during_long']]
    violations += len(flash_broken)

    with open(os.path.join(out, 'report.json'), 'w') as fh:
        json.dump({'input': args.video, 'reduced': args.reduced,
                   'frame_ms': round(frame_dt * 1000, 1), 'violations': violations,
                   'episodes': records, 'flashes': flashes}, fh, indent=2, default=float)

    mode = 'Reduce motion on' if args.reduced else 'motion on'
    lines = [f'# Motion check: {label} ({mode})', '',
             f'{len(records)} episodes of change, one frame every {frame_dt * 1000:.0f} ms. ',
             f'**{violations} broken rules.**' if violations else '**No rule broken.**', '']
    broken = [r for r in records if r['broken']]
    if broken or flash_broken:
        lines += ['## Broken', '']
        for r in broken:
            for b in r['broken']:
                lines.append(f"- {stamp(r['start'])}: [episode {r['n']}]({r['file']}), {b}")
        for fl in flash_broken:
            lines.append(f"- {stamp(fl['start'])}: flash, brighter and darker again "
                         f"within {round((fl['end'] - fl['start']) * 1000)} ms")
        lines.append('')
    look = [r for r in records if r['kind'] in ('loop', 'long') and not r['broken']]
    look_flashes = [fl for fl in flashes if fl['during_long']]
    if look or look_flashes:
        lines += ['## Check by eye', '',
                  'Loops must be a calm loading pulse; long changes are usually a scroll, '
                  'the keyboard or typing.', '']
        for r in look:
            what = f"loop every {r['period']} s" if r['kind'] == 'loop' else 'long change'
            lines.append(f"- {stamp(r['start'])}: [episode {r['n']}]({r['file']}), "
                         f"{what} for {r['ms']} ms")
        for fl in look_flashes:
            lines.append(f"- {stamp(fl['start'])}: brightness swings during a long change")
        lines.append('')
    lines += ['## Episodes', '']
    for r in records:
        extra = ' (still moving when the recording ends)' if r['unfinished'] else ''
        lines.append(f"- {stamp(r['start'])}: [episode {r['n']}]({r['file']}), {r['kind']}, "
                     f"{r['ms']} ms over {r['frames']} frames, {r['area'] * 100:.1f}% of the "
                     f"screen{extra}")
    with open(os.path.join(out, 'report.md'), 'w') as fh:
        fh.write('\n'.join(lines) + '\n')

    print(f'{len(records)} episodes, {violations} broken rules -> {out}')
    sys.exit(1 if violations else 0)


if __name__ == '__main__':
    main()
