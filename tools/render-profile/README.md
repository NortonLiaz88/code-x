# Render profile

Reads a React DevTools profile and points at what to make faster: slow commits, what started them, which components render most and cost most, lists that re-render whole, and components that re-render on every change to a context.

```sh
python3 tools/render-profile/render_profile.py profiling-data.json
python3 tools/render-profile/render_profile.py profiling-data.json --root Chat
```

The report (Markdown, on stdout) starts with **Possibilities**: what to try first, with the numbers behind it. Then:

- **Slowest commits:** how long, what started them (the "updaters"), how many components mounted, and where the time went;
- **What started the commits:** commits and time per updater;
- **Time by app component:** each app component's own time plus the library components it draws (views, list cells, icons), so a slow `FlatList` row is charged to the screen that renders it;
- **App and library components:** renders, instances, self time, and why they rendered when the profile has it.

`--root Chat` limits the report to one component's subtree. `--json out.json` also writes the numbers. No dependencies: standard library only.

## Recording a profile

1. Run the app in development and open React Native DevTools (`j` in Metro).
2. In the Profiler settings, turn on **Record why each component rendered while profiling**, so the report can say which props, state or hooks changed.
3. Record the flow (for the chat: open it, send a few messages, scroll, open the history), stop, and **Save profile**.

Development builds are slower than release builds: compare numbers between profiles, not against the 16 ms frame budget alone.

## Tests

```sh
python3 -m unittest discover tools/render-profile
```
