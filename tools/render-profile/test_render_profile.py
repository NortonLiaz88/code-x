"""Tests for render_profile.py on a small made-up profile.

  python3 -m unittest discover tools/render-profile
"""

import json
import os
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))


def strings(*names):
    """A DevTools string table: each string as [length, ...char codes]."""
    table = []
    for name in names:
        table += [len(name), *map(ord, name)]
    return [len(table), *table]


def profile():
    """App > ChatProvider > Chat > 3 rows (Row) drawn with View, mounted
    while profiling. ChatProvider starts 6 commits; every row renders in
    each, and Row costs 4 ms."""
    snapshot = [
        [1, {'id': 1, 'children': [2], 'displayName': None, 'type': 11}],
        [2, {'id': 2, 'children': [3], 'displayName': 'App', 'type': 5}],
        [3, {'id': 3, 'children': [4], 'displayName': 'ChatProvider', 'type': 5}],
        [4, {'id': 4, 'children': [], 'displayName': 'Chat', 'type': 5}],
    ]
    # Row 10, 11, 12 under Chat; View 20, 21, 22 under each row.
    adds = []
    for row, view in ((10, 20), (11, 21), (12, 22)):
        adds += [1, row, 5, 4, 0, 1, 0]
        adds += [1, view, 5, row, 0, 2, 0]
    first = [1, 1, *strings('Row', 'View'), *adds]
    commits, operations = [], []
    for n in range(6):
        fibers = [3, 4, 10, 11, 12, 20, 21, 22]
        self_ms = {3: 0.5, 4: 2.0, 10: 4.0, 11: 4.0, 12: 4.0, 20: 1.0, 21: 1.0, 22: 1.0}
        commits.append({
            'duration': sum(self_ms.values()), 'timestamp': 1000 + n * 100,
            'fiberSelfDurations': [[f, self_ms[f]] for f in fibers],
            'fiberActualDurations': [[f, self_ms[f]] for f in fibers],
            'changeDescriptions': None, 'priorityLevel': 'Normal',
            'updaters': [{'displayName': 'ChatProvider', 'id': 3}],
        })
        operations.append(first if n == 0 else [1, 1, 0])
    return {'version': 5, 'timelineData': [], 'dataForRoots': [{
        'displayName': 'App', 'rootID': 1, 'snapshots': snapshot,
        'operations': operations, 'commitData': commits, 'initialTreeBaseDurations': []}]}


class RenderProfileTest(unittest.TestCase):
    def run_tool(self, *args):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, 'profile.json')
            data = os.path.join(folder, 'out.json')
            with open(path, 'w') as f:
                json.dump(profile(), f)
            p = subprocess.run([sys.executable, os.path.join(HERE, 'render_profile.py'), path,
                                '--json', data, *args], capture_output=True, text=True)
            self.assertEqual(p.returncode, 0, p.stderr)
            with open(data) as f:
                return p.stdout, json.load(f)[0]

    def test_names_components_mounted_while_profiling(self):
        _, data = self.run_tool()
        self.assertEqual(data['components']['Row']['renders'], 18)
        self.assertEqual(data['components']['Row']['instances'], 3)

    def test_charges_library_time_to_the_app_component(self):
        _, data = self.run_tool()
        # Row's own 4 ms and its View's 1 ms, three rows, six commits.
        self.assertAlmostEqual(data['owners']['Row']['ms'], 90)

    def test_points_at_the_list_and_the_provider(self):
        out, _ = self.run_tool()
        self.assertIn('Row: 3 instances render together', out)
        self.assertIn('Chat renders on every ChatProvider update', out)

    def test_root_limits_the_report(self):
        _, data = self.run_tool('--root', 'Row')
        self.assertNotIn('Chat', data['components'])
        self.assertIn('Row', data['components'])


if __name__ == '__main__':
    unittest.main()
