import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo} from 'react-native';
import {afterEach, describe, expect, it, jest} from '@jest/globals';

import {
  JumpToLatest,
  isNearBottom,
} from '../src/modules/Chat/components/JumpToLatest';
import {useMotion} from '../src/hooks/useMotion';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));

const LABEL = 'Ir para a mensagem mais recente';

const scroll = (y: number) => ({
  contentOffset: {y},
  contentSize: {height: 1000},
  layoutMeasurement: {height: 600},
});

describe('isNearBottom', () => {
  it('counts the last 80 px as the bottom', () => {
    expect(isNearBottom(scroll(400))).toBe(true);
    expect(isNearBottom(scroll(330))).toBe(true);
    expect(isNearBottom(scroll(300))).toBe(false);
    expect(isNearBottom(scroll(0))).toBe(false);
  });
});

describe('JumpToLatest', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  const buttons = (tree: renderer.ReactTestRenderer) =>
    tree.root.findAll(
      n =>
        n.props.accessibilityLabel === LABEL &&
        typeof n.props.onPress === 'function',
    );

  it('shows only when asked and calls back on tap', () => {
    jest.useFakeTimers();
    const onPress = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <JumpToLatest visible={false} onPress={onPress} />,
      );
    });
    expect(buttons(tree)).toHaveLength(0);

    act(() => tree.update(<JumpToLatest visible onPress={onPress} />));
    act(() => buttons(tree)[0].props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);

    act(() => tree.update(<JumpToLatest visible={false} onPress={onPress} />));
    act(() => jest.runAllTimers());
    expect(buttons(tree)).toHaveLength(0);
  });
});

describe('useMotion', () => {
  let motion!: ReturnType<typeof useMotion>;
  const Probe = () => {
    motion = useMotion();
    return null;
  };

  it('uses calm durations by default', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
    await act(async () => {
      renderer.create(<Probe />);
    });
    expect(motion.duration).toEqual({short: 150, medium: 200, long: 400});
    expect(motion.enterOffset).toBe(8);
  });

  it('makes everything instant with Reduce motion on', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    await act(async () => {
      renderer.create(<Probe />);
    });
    expect(motion.reduced).toBe(true);
    expect(motion.duration).toEqual({short: 0, medium: 0, long: 0});
    expect(motion.enterOffset).toBe(0);
  });
});
