import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {afterEach, describe, expect, it, jest} from '@jest/globals';

import {setAnimationsPreference, useMotion} from '../src/hooks/useMotion';

let seen: ReturnType<typeof useMotion> | null = null;

function Probe() {
  seen = useMotion();
  return null;
}

const mount = async (systemReduced: boolean) => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(systemReduced);
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<Probe />);
  });
  return tree;
};

describe('Animations switch', () => {
  afterEach(() => {
    act(() => setAnimationsPreference(true));
    jest.restoreAllMocks();
  });

  it('animates when the switch and the system allow it', async () => {
    const tree = await mount(false);
    expect(seen?.reduced).toBe(false);
    expect(seen?.duration.medium).toBeGreaterThan(0);
    act(() => tree.unmount());
  });

  it('turns motion off when the student switches animations off', async () => {
    const tree = await mount(false);
    act(() => setAnimationsPreference(false));
    expect(seen?.reduced).toBe(true);
    expect(seen?.duration).toEqual({short: 0, medium: 0, long: 0});
    expect(seen?.enterOffset).toBe(0);
    expect(await AsyncStorage.getItem('codex.motion.animations')).toBe('off');
    act(() => tree.unmount());
  });

  it('leaves the system Reduce motion setting in charge when on', async () => {
    const tree = await mount(true);
    act(() => setAnimationsPreference(true));
    expect(seen?.reduced).toBe(true);
    act(() => tree.unmount());
  });

  it('ignores a profile without the preference', async () => {
    const tree = await mount(false);
    act(() => setAnimationsPreference(undefined));
    expect(seen?.reduced).toBe(false);
    act(() => tree.unmount());
  });
});
