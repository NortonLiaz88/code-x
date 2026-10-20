#!/usr/bin/env python3
"""Read a React DevTools profile and point at what to make faster.

Export the profile from React DevTools (Profiler tab > Save profile) and run:

  python3 tools/render-profile/render_profile.py profiling-data.json
  python3 tools/render-profile/render_profile.py profiling-data.json --root Chat

It names every component (also the ones mounted while profiling), and
reports for the subtree under --root (default: the whole app):

  - commits: how many, how long, which ones miss a frame (over 16 ms),
    and what started them (the "updaters");
  - components: renders, self time and total time, by name;
  - lists: items that render together, many at a time, which usually
    means the whole list re-renders when one item changes;
  - possibilities: what to try first, from the patterns above.

Turn on "Record why each component rendered while profiling" in the
Profiler settings and the report also says why each component rendered.
No dependencies: standard library only.
"""

import argparse
import json
import re
import statistics
import sys
from collections import Counter, defaultdict

FRAME_MS = 1000 / 60

# DevTools tree operations.
ADD, REMOVE, REORDER, BASE_DURATION, ERRORS, REMOVE_ROOT, SUBTREE_MODE = 1, 2, 3, 4, 5, 6, 7
ROOT_TYPE = 11
MEMO_TYPE = 8
TYPE_NAMES = {1: 'class', 2: 'context', 5: 'function', 6: 'forwardRef', 7: 'host',
              8: 'memo', 9: 'other', 10: 'profiler', 11: 'root', 12: 'suspense'}

# Components from React Native and libraries: they show up but are not
# where the app's code can change much. Exact names, then name prefixes.
LIBRARY_NAMES = {
    'View', 'Text', 'Image', 'TextInput', 'InternalTextInput', 'ScrollView', 'FlatList',
    'VirtualizedList', 'CellRenderer', 'SectionList', 'VirtualizedSectionList',
    'ItemWithSeparator', 'KeyboardAvoidingView', 'Pressable',
    'TouchableOpacity', 'TouchableHighlight', 'TouchableWithoutFeedback', 'Modal',
    'ActivityIndicator', 'Switch', 'RefreshControl', 'PressabilityDebugView',
    'TextAncestor', 'StaticContainer', 'StaticRenderer', 'DebugContainer', 'Suspender',
    'Freeze', 'DelayedFreeze', 'MaybeNestedStack', 'SceneView', 'Unknown', 'Anonymous',
    'Root',
    # react-native-svg
    'Svg', 'G', 'Path', 'Rect', 'Circle', 'Ellipse', 'Line', 'Polygon', 'Polyline',
    'Defs', 'ClipPath', 'Mask', 'LinearGradient', 'RadialGradient', 'Stop', 'Use',
    'Symbol', 'TSpan', 'TextPath', 'SvgText',
    # iconsax-react-native draws each icon with one of these
    'Linear', 'Bold', 'Outline', 'Broken', 'Bulk', 'TwoTone',
}
LIBRARY_PREFIX = re.compile(
    r'^(Animated\(|AnimatedComponent|Styled\(|styled\.|RCT|RNS|RNC|VirtualizedList|'
    r'ScrollView|Context\.|.*\.Provider$|.*\.Consumer$|withDevTools|SafeArea|'
    r'Navigation|NativeStack|BottomTab|Header|Screen|Scene|Route|Pressability|'
    r'LogBox|ForwardRef|TextInput|Touchable|Keyboard)')


def is_library(name):
    return name in LIBRARY_NAMES or bool(LIBRARY_PREFIX.match(name))


def parse_args():
    p = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    p.add_argument('profile', help='a profile saved from the React DevTools Profiler')
    p.add_argument('--root', help='only the subtree under the first component with this name')
    p.add_argument('--top', type=int, default=15, help='rows per table (default 15)')
    p.add_argument('--json', help='also write the numbers to this file')
    return p.parse_args()


class Tree:
    """Every component the profile mentions, with its name and parent."""

    def __init__(self):
        self.name, self.parent, self.type = {}, {}, {}
        self._owner = {}

    def add(self, fid, name, parent, ftype):
        self.name[fid] = name or ('Root' if ftype == ROOT_TYPE else 'Anonymous')
        self.parent[fid] = parent
        self.type[fid] = ftype

    def ancestors(self, fid):
        seen = set()
        while fid in self.parent and fid not in seen:
            seen.add(fid)
            fid = self.parent[fid]
            if fid is None:
                return
            yield fid

    def owner(self, fid):
        """The nearest app component at or above fid: library components
        (list cells, views, icons) render on its behalf."""
        if fid not in self._owner:
            name = self.name.get(fid, '?')
            if not is_library(name):
                self._owner[fid] = name
            else:
                self._owner[fid] = next((self.name[a] for a in self.ancestors(fid)
                                         if not is_library(self.name.get(a, '?'))), name)
        return self._owner[fid]

    def path(self, fid, depth=4):
        names = [self.name.get(a, '?') for a in self.ancestors(fid)]
        own = [n for n in names if not is_library(n)][:depth]
        return ' < '.join([self.name.get(fid, '?')] + own)


def read_snapshot(tree, snapshots):
    for fid, node in snapshots:
        tree.add(fid, node.get('displayName'), None, node.get('type'))
    for fid, node in snapshots:
        for child in node.get('children', []):
            tree.parent[child] = fid


def decode(ops, name_prop):
    """Yields ('add', id, type, parent, name) and ('remove', id) from one
    commit's operations. name_prop: the DevTools version sends one more
    string id per added node."""
    i = 2
    size = ops[i]
    i += 1
    strings = [None]
    end = i + size
    while i < end:
        n = ops[i]
        strings.append(''.join(map(chr, ops[i + 1:i + 1 + n])))
        i += 1 + n
    while i < len(ops):
        op = ops[i]
        if op == ADD:
            fid, ftype = ops[i + 1], ops[i + 2]
            i += 3
            if ftype == ROOT_TYPE:
                i += 4
                yield ('add', fid, ftype, None, 'Root')
            else:
                parent, name_id = ops[i], ops[i + 2]
                i += 5 if name_prop else 4
                yield ('add', fid, ftype, parent, strings[name_id])
        elif op == REMOVE:
            n = ops[i + 1]
            for fid in ops[i + 2:i + 2 + n]:
                yield ('remove', fid)
            i += 2 + n
        elif op == REORDER:
            i += 3 + ops[i + 2]
        elif op == BASE_DURATION:
            i += 3
        elif op == ERRORS:
            i += 4
        elif op == REMOVE_ROOT:
            i += 1
        elif op == SUBTREE_MODE:
            i += 3
        else:
            raise ValueError(f'unknown operation {op} at {i}')


def read_operations(tree, all_ops):
    """Adds the components mounted while profiling. Returns per commit the
    number of mounts and unmounts."""
    for name_prop in (False, True):
        try:
            changes = []
            trial = Tree()
            for ops in all_ops:
                mounts = unmounts = 0
                for change in decode(ops, name_prop):
                    if change[0] == 'add':
                        _, fid, ftype, parent, name = change
                        trial.add(fid, name, parent, ftype)
                        mounts += 1
                    else:
                        unmounts += 1
                changes.append((mounts, unmounts))
            for fid in trial.name:
                tree.add(fid, trial.name[fid], trial.parent[fid], trial.type[fid])
            return changes
        except (ValueError, IndexError, TypeError):
            continue
    sys.exit('Could not read the tree operations: unknown DevTools version.')


def ms(x):
    return f'{x:.1f}'


def table(headers, rows):
    out = ['| ' + ' | '.join(headers) + ' |', '|' + '---|' * len(headers)]
    out += ['| ' + ' | '.join(str(c) for c in r) + ' |' for r in rows]
    return out


def analyze(root_data, args):
    tree = Tree()
    read_snapshot(tree, root_data['snapshots'])
    changes = read_operations(tree, root_data['operations'])

    scope = None
    if args.root:
        roots = [f for f, n in tree.name.items() if n == args.root]
        if not roots:
            return None
        scope = set(roots)

    def in_scope(fid):
        if scope is None:
            return True
        return fid in scope or any(a in scope for a in tree.ancestors(fid))

    commits = root_data['commitData']
    per_name = defaultdict(lambda: {'renders': 0, 'self': 0.0, 'total': 0.0, 'max': 0.0,
                                    'instances': set(), 'commits': 0, 'reasons': Counter()})
    rows = []
    together = defaultdict(list)   # name -> instances rendered per commit
    triggers = defaultdict(lambda: {'commits': 0, 'ms': 0.0})
    # Self time of each app component plus the library components under it.
    owners = defaultdict(lambda: {'ms': 0.0, 'commits': 0, 'max': 0.0})
    # Per provider: the commits it started, and the ones each app component
    # rendered in.
    by_provider = defaultdict(lambda: {'commits': [], 'renders': defaultdict(list)})
    for n, c in enumerate(commits):
        self_ms = dict(map(tuple, c.get('fiberSelfDurations') or []))
        actual = dict(map(tuple, c.get('fiberActualDurations') or []))
        reasons = c.get('changeDescriptions') or []
        reasons = dict(map(tuple, reasons)) if reasons else {}
        touched = [f for f in actual if in_scope(f)]
        scope_self = sum(self_ms.get(f, 0) for f in touched)
        names = Counter()
        for f in touched:
            name = tree.name.get(f, f'#{f}')
            s = per_name[name]
            s['renders'] += 1
            s['self'] += self_ms.get(f, 0)
            s['total'] += actual.get(f, 0)
            s['max'] = max(s['max'], self_ms.get(f, 0))
            s['instances'].add(f)
            names[name] += 1
            why = reasons.get(f)
            if why:
                if why.get('isFirstMount'):
                    s['reasons']['mount'] += 1
                elif why.get('props'):
                    s['reasons']['props: ' + ', '.join(sorted(why['props']))] += 1
                elif why.get('state'):
                    s['reasons']['state'] += 1
                elif why.get('hooks'):
                    s['reasons']['hooks'] += 1
                elif why.get('context'):
                    s['reasons']['context'] += 1
                elif why.get('didHooksChange') is False or not any(why.values()):
                    s['reasons']['parent rendered'] += 1
        for name in names:
            per_name[name]['commits'] += 1
            together[name].append(names[name])
        updaters = [u.get('displayName') or 'Anonymous' for u in c.get('updaters') or []]
        commit_owners = Counter()
        for f in touched:
            commit_owners[tree.owner(f)] += self_ms.get(f, 0)
        for o, t in commit_owners.items():
            owners[o]['ms'] += t
            owners[o]['commits'] += 1
            owners[o]['max'] = max(owners[o]['max'], t)
        for u in set(updaters):
            if u.endswith('Provider'):
                by_provider[u]['commits'].append(n)
                for name in names:
                    if not is_library(name) and name != u:
                        by_provider[u]['renders'][name].append(n)
        for u in set(updaters) or {'(none)'}:
            triggers[u]['commits'] += 1
            triggers[u]['ms'] += c.get('duration') or 0
        rows.append({'n': n + 1, 't': c.get('timestamp', 0), 'ms': c.get('duration') or 0,
                     'scope_ms': scope_self, 'rendered': len(touched),
                     'mounts': changes[n][0] if n < len(changes) else 0,
                     'updaters': updaters,
                     'top': sorted(touched, key=lambda f: -self_ms.get(f, 0))[:3],
                     'owners': commit_owners.most_common(3),
                     'self': self_ms})
    return tree, rows, per_name, together, triggers, owners, by_provider


def possibilities(rows, per_name, together, triggers, tree, has_reasons, owners, by_provider):
    """Plain suggestions from the patterns in the numbers."""
    out = []
    app = {k: v for k, v in per_name.items() if not is_library(k)}
    span = (rows[-1]['t'] - rows[0]['t']) / 1000 if len(rows) > 1 else 0

    slow = [r for r in rows if r['ms'] > FRAME_MS]
    if slow:
        worst = max(slow, key=lambda r: r['ms'])
        names = ', '.join(f'{o} ({ms(t)} ms)' for o, t in worst['owners'])
        out.append(f"**{len(slow)} commits miss a frame** (over {FRAME_MS:.0f} ms). The worst, "
                   f"#{worst['n']} at {worst['t'] / 1000:.1f} s, took {ms(worst['ms'])} ms; most of "
                   f"it in {names}. Start there.")

    # Many commits close together: one state update per event.
    if span > 0:
        per_second = len(rows) / span
        busiest = Counter(int(r['t'] // 1000) for r in rows).most_common(1)
        if busiest and busiest[0][1] >= 20:
            sec, n = busiest[0]
            out.append(f"**{n} commits in one second** (at {sec} s; {per_second:.1f}/s overall). "
                       "Something sets state on every event, such as each scroll event or each "
                       "streamed chunk. Batch the updates, set state only when the value changes, "
                       "or keep what doesn't need a render in a ref.")

    for name, t in sorted(triggers.items(), key=lambda kv: -kv[1]['commits'])[:3]:
        if t['commits'] >= max(10, len(rows) // 5) and name != '(none)':
            out.append(f"**{name} started {t['commits']} of {len(rows)} commits** "
                       f"({ms(t['ms'])} ms). Check which of its state updates run that often, "
                       "and whether each one changes what is shown.")

    # Lists: several instances rendering in the same commit, again and again.
    for name, counts in together.items():
        if is_library(name) or len(counts) < 5:
            continue
        s = per_name[name]
        many = [c for c in counts if c >= 3]
        if len(s['instances']) >= 3 and len(many) >= len(counts) / 2:
            memo = tree.type.get(next(iter(s['instances']))) == MEMO_TYPE
            fix = ('It is already memo, so a prop changes every time: an inline function or '
                   'object (renderItem, onPress, style) made on each render. Make it stable '
                   'with useCallback or useMemo.' if memo else
                   'Wrap it in React.memo and pass it stable props (useCallback for handlers, '
                   'no inline objects), so only the item that changed renders.')
            out.append(f"**{name}: {statistics.median(counts):.0f} instances render together** "
                       f"in {len(many)} commits ({len(s['instances'])} instances seen). "
                       f"Looks like the whole list re-renders when one item changes. {fix}")

    for provider, p in by_provider.items():
        flagged = set()
        # Parents first, so a component under one already flagged is skipped.
        def depth(name):
            return sum(1 for _ in tree.ancestors(next(iter(per_name[name]['instances']))))
        for name in sorted(p['renders'], key=depth):
            seen = p['renders'][name]
            # Measured over the provider's commits while the component was there.
            while_there = [c for c in p['commits'] if seen[0] <= c <= seen[-1]]
            if len(seen) < 5 or len(seen) < 0.8 * len(while_there) \
                    or len(per_name[name]['instances']) > 2:
                continue
            fid = next(iter(per_name[name]['instances']))
            if any(tree.name.get(a) in flagged for a in tree.ancestors(fid)):
                continue
            flagged.add(name)
            out.append(f"**{name} renders on every {provider} update** ({len(seen)} of "
                       f"{len(while_there)} while it was there; {ms(owners[name]['ms'])} ms with "
                       f"what it draws). If it reads {provider}'s context, any change to it "
                       "renders it and everything under it: give the provider a value built "
                       "with useMemo and stable functions (useCallback), split what changes "
                       "often (a draft, a stream) into its own context, and wrap what doesn't "
                       "need it in React.memo.")

    for name, o in sorted(owners.items(), key=lambda kv: -kv[1]['ms'])[:6]:
        avg = o['ms'] / max(1, o['commits'])
        if avg >= 3 and o['commits'] >= 3 and not is_library(name):
            out.append(f"**{name} costs {ms(avg)} ms per commit** with what it draws "
                       f"({o['commits']} commits, {ms(o['ms'])} ms in all, up to "
                       f"{ms(o['max'])} ms). Memoize what it works out from its props "
                       "(parsing, highlighting, date formatting: Intl is slow on Hermes) "
                       "with useMemo, or once where the data arrives.")

    mounts = [r for r in rows if r['mounts'] >= 50]
    if mounts:
        r = max(mounts, key=lambda r: r['mounts'])
        out.append(f"**{len(mounts)} commits mount 50 components or more** (up to {r['mounts']} "
                   f"in #{r['n']}). If that is a list, lower initialNumToRender or windowSize; "
                   "if it is a screen, mount the hidden parts later.")

    if not has_reasons:
        out.append('Turn on "Record why each component rendered while profiling" in the '
                   'Profiler settings and profile again: the report then says which props or '
                   'state made each component render.')
    return out


def report(root_data, args):
    result = analyze(root_data, args)
    if result is None:
        return None
    tree, rows, per_name, together, triggers, owners, by_provider = result
    has_reasons = any(c.get('changeDescriptions') for c in root_data['commitData'])
    scope = f' under {args.root}' if args.root else ''
    total = sum(r['ms'] for r in rows)
    durations = [r['ms'] for r in rows] or [0]
    slow = [r for r in rows if r['ms'] > FRAME_MS]
    span = (rows[-1]['t'] - rows[0]['t']) / 1000 if len(rows) > 1 else 0

    lines = [f"## {root_data.get('displayName', 'Root')}{scope}", '',
             f"{len(rows)} commits over {span:.1f} s, {ms(total)} ms rendering in all. "
             f"Median commit {ms(statistics.median(durations))} ms, longest "
             f"{ms(max(durations))} ms, {len(slow)} over {FRAME_MS:.0f} ms.", '']

    lines += ['### Possibilities', '']
    lines += [f'{i}. {p}' for i, p in
              enumerate(possibilities(rows, per_name, together, triggers, tree, has_reasons,
                                      owners, by_provider), 1)]
    lines.append('')

    lines += ['### Slowest commits', '']
    lines += table(['#', 'at', 'ms', f'self ms{scope}', 'rendered', 'mounted', 'started by',
                    'most time in'],
                   [[r['n'], f"{r['t'] / 1000:.2f} s", ms(r['ms']), ms(r['scope_ms']),
                     r['rendered'], r['mounts'], ', '.join(sorted(set(r['updaters']))) or '-',
                     ', '.join(f'{o} {ms(t)}' for o, t in r['owners'])]
                    for r in sorted(rows, key=lambda r: -r['ms'])[:args.top]])
    lines.append('')

    lines += ['### What started the commits', '']
    lines += table(['updater', 'commits', 'ms'],
                   [[k, v['commits'], ms(v['ms'])] for k, v in
                    sorted(triggers.items(), key=lambda kv: -kv[1]['commits'])[:args.top]])
    lines.append('')

    def comp_rows(items):
        return [[k, v['renders'], len(v['instances']), v['commits'], ms(v['self']),
                 ms(v['self'] / max(1, v['renders'])), ms(v['max']),
                 ', '.join(f'{r} {n}' for r, n in v['reasons'].most_common(2)) or '-']
                for k, v in items]

    lines += ['### Time by app component', '',
              'Self time of each app component plus the library components it draws '
              '(views, list cells, icons).', '']
    lines += table(['component', 'commits', 'ms', 'ms per commit', 'max ms'],
                   [[k, v['commits'], ms(v['ms']), ms(v['ms'] / max(1, v['commits'])),
                     ms(v['max'])]
                    for k, v in sorted(owners.items(), key=lambda kv: -kv[1]['ms'])[:args.top]])
    lines.append('')

    headers = ['component', 'renders', 'instances', 'commits', 'self ms', 'avg ms', 'max ms',
               'why']
    app = [(k, v) for k, v in per_name.items() if not is_library(k)]
    lines += ['### App components by self time', '']
    lines += table(headers, comp_rows(sorted(app, key=lambda kv: -kv[1]['self'])[:args.top]))
    lines.append('')
    lines += ['### App components by renders', '']
    lines += table(headers, comp_rows(sorted(app, key=lambda kv: -kv[1]['renders'])[:args.top]))
    lines.append('')
    lib = [(k, v) for k, v in per_name.items() if is_library(k)]
    lines += ['### Library components by self time', '']
    lines += table(headers, comp_rows(sorted(lib, key=lambda kv: -kv[1]['self'])[:8]))
    lines.append('')

    data = {'root': root_data.get('displayName'), 'scope': args.root,
            'commits': [{k: v for k, v in r.items() if k not in ('self', 'top')}
                        for r in rows],
            'owners': owners,
            'components': {k: {kk: (len(vv) if kk == 'instances' else
                                    dict(vv) if kk == 'reasons' else vv)
                               for kk, vv in v.items()} for k, v in per_name.items()},
            'triggers': triggers}
    return lines, data


def main():
    args = parse_args()
    with open(args.profile) as f:
        profile = json.load(f)
    if profile.get('version') != 5:
        print(f"Profile version {profile.get('version')}; written for version 5.",
              file=sys.stderr)

    out, data = [f'# Render profile: {args.profile}', ''], []
    for root in profile['dataForRoots']:
        result = report(root, args)
        if result:
            out += result[0]
            data.append(result[1])
    if not data:
        sys.exit(f'No component named {args.root} in the profile.')
    print('\n'.join(out))
    if args.json:
        with open(args.json, 'w') as f:
            json.dump(data, f, indent=2)


if __name__ == '__main__':
    main()
