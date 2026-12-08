import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo} from 'react-native';
import {afterEach, describe, expect, it, jest} from '@jest/globals';

// A small Reanimated stand-in that finishes every animation at once, and
// remembers which animation was asked for.
const mockTiming = jest.fn();
const mockDelay = jest.fn();
jest.mock('react-native-reanimated', () => {
  const {View, Easing} = require('react-native');
  return {
    __esModule: true,
    default: {View},
    Easing,
    useSharedValue: (value: number) => ({value}),
    useAnimatedStyle: (style: () => object) => style(),
    runOnJS: (fn: Function) => fn,
    withTiming: (
      to: number,
      config: object,
      done?: (finished: boolean) => void,
    ) => {
      mockTiming(to, config);
      done?.(true);
      return to;
    },
    withDelay: (ms: number, next: number) => {
      mockDelay(ms);
      return next;
    },
  };
});

import {
  SPLASH_FADE_MS,
  SPLASH_LOGI_SIZE,
  SPLASH_SMILE_MS,
  StartupSplash,
} from '../src/components/StartupSplash';
import {Logi} from '../src/components/Logi';

// The fade starts one animation frame after the smile is drawn.
const nextFrame = () =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, 50));
  });

const mount = async (ready: boolean, reduced: boolean) => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(reduced);
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<StartupSplash ready={ready} />);
  });
  await nextFrame();
  return tree;
};

const splash = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAll(n => n.props.testID === 'startup-splash');

describe('StartupSplash', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    mockTiming.mockClear();
    mockDelay.mockClear();
  });

  it('holds the start-up screen, Logi 144 dp tall, until the app is ready', async () => {
    const tree = await mount(false, false);
    expect(splash(tree).length).toBeGreaterThan(0);
    const logi = tree.root.findByType(Logi);
    expect(logi.props.expression).toBe('calm');
    // The body is 104 of the 120 units Logi's box holds.
    expect((logi.props.size * 104) / 120).toBeCloseTo(144);
    expect(SPLASH_LOGI_SIZE).toBeCloseTo(166.15, 1);
    expect(mockTiming).not.toHaveBeenCalled();
  });

  it('goes at once, with no animation, when motion is reduced', async () => {
    const tree = await mount(true, true);
    expect(splash(tree)).toHaveLength(0);
    expect(mockTiming).not.toHaveBeenCalled();
  });

  it('smiles, then fades and rises in 250 ms, ease-out, when ready', async () => {
    const tree = await mount(true, false);
    // The stand-in finishes at once, so the splash is already gone.
    expect(splash(tree)).toHaveLength(0);
    expect(mockDelay).toHaveBeenCalledWith(SPLASH_SMILE_MS);
    const durations = mockTiming.mock.calls.map(
      call => (call[1] as {duration: number}).duration,
    );
    expect(durations).toEqual([SPLASH_FADE_MS, SPLASH_FADE_MS]);
    expect(SPLASH_FADE_MS).toBeLessThanOrEqual(250);
  });

  it('still leaves when React runs its effects twice (StrictMode)', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <React.StrictMode>
          <StartupSplash ready />
        </React.StrictMode>,
      );
    });
    await nextFrame();
    expect(splash(tree)).toHaveLength(0);
  });
});
