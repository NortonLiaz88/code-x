import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo} from 'react-native';
import {describe, expect, it, jest} from '@jest/globals';

import {useStackOptions} from '../src/routes/useStackOptions';

const optionsWith = async (reduced: boolean) => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(reduced);
  let options!: ReturnType<typeof useStackOptions>;
  const Probe = () => {
    options = useStackOptions();
    return null;
  };
  await act(async () => {
    renderer.create(<Probe />);
  });
  return options;
};

describe('useStackOptions', () => {
  it('fades screens in with a short upward slide', async () => {
    expect(await optionsWith(false)).toEqual({
      headerShown: false,
      animation: 'fade_from_bottom',
      animationDuration: 200,
    });
  });

  it('changes screens at once with Reduce motion on', async () => {
    const options = await optionsWith(true);
    expect(options.animation).toBe('none');
    expect(options.headerShown).toBe(false);
  });
});
