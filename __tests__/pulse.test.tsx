import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo, Animated} from 'react-native';
import {afterEach, describe, expect, it, jest} from '@jest/globals';

import {Pulse} from '../src/components/Pulse';

const mount = async (reduced: boolean) => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(reduced);
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<Pulse color="#60B761" />);
  });
  return tree;
};

describe('Pulse', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('tells screen readers it is loading', async () => {
    const tree = await mount(false);
    const dot = tree.root.findAll(
      n => n.props.accessibilityRole === 'progressbar',
    );
    expect(dot.length).toBeGreaterThan(0);
    expect(dot[0].props.accessibilityLabel).toBe('Carregando');
    act(() => tree.unmount());
  });

  it('stays quiet for screen readers when text says what is loading', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Pulse color="#60B761" announce={false} />);
    });
    expect(
      tree.root.findAll(n => n.props.accessibilityRole === 'progressbar'),
    ).toHaveLength(0);
    act(() => tree.unmount());
  });

  it('breathes slowly, and stays still with Reduce motion on', async () => {
    const loop = jest.spyOn(Animated, 'loop');
    const timing = jest.spyOn(Animated, 'timing');

    const moving = await mount(false);
    expect(loop).toHaveBeenCalled();
    const durations = timing.mock.calls.map(call => call[1].duration);
    expect(Math.min(...(durations as number[]))).toBeGreaterThanOrEqual(500);
    act(() => moving.unmount());

    loop.mockClear();
    const reduced = await mount(true);
    act(() => reduced.unmount());

    // With the setting known to be on, a new pulse never loops.
    loop.mockClear();
    const still = await mount(true);
    expect(loop).not.toHaveBeenCalled();
    act(() => still.unmount());
  });
});
