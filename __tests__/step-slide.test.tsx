import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo, Animated, Text} from 'react-native';
import {afterEach, describe, expect, it, jest} from '@jest/globals';

import {StepSlide} from '../src/components/StepSlide';

const startX = async (direction: 1 | -1, reduced = false) => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(reduced);
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <StepSlide direction={direction}>
        <Text>Qual é o seu nome?</Text>
      </StepSlide>,
    );
  });
  const view = tree.root.findByType(Animated.View);
  const x = view.props.style.transform[0].translateX;
  const range = x._config.outputRange as number[];
  act(() => tree.unmount());
  return range[0];
};

describe('StepSlide', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('comes in from the right going forward and from the left going back', async () => {
    expect(await startX(1)).toBeGreaterThan(0);
    expect(await startX(-1)).toBeLessThan(0);
  });

  it('does not move with Reduce motion on', async () => {
    await startX(1, true);
    // The setting is known now, so the next step starts in place.
    expect(await startX(1, true)).toBe(0);
  });
});
