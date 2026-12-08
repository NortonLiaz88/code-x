import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {StyleSheet} from 'react-native';
import {describe, expect, it, jest} from '@jest/globals';

// The library ships untranspiled code: stand in for it and keep what the
// app passes to its toasts.
let mockConfig: any;
jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: (props: any) => {
    mockConfig = props.config;
    return null;
  },
  ErrorToast: () => null,
  SuccessToast: () => null,
}));
jest.mock('../src/components/DoneMark', () => ({DoneMark: () => null}));

import AppToast from '../src/components/AppToast';
import theme from '../src/styles/theme';

const propsOf = (type: string) => {
  act(() => {
    renderer.create(<AppToast />);
  });
  return mockConfig[type]({text1: 'Título', text2: 'Mensagem'}).props;
};

describe('AppToast', () => {
  it.each(['customError', 'customSuccess'])(
    'draws both lines of %s in the app text colours and lets it grow',
    type => {
      const props = propsOf(type);
      expect(StyleSheet.flatten(props.text1Style).color).toBe(theme.colors.ink);
      // Not the library's #979797 grey, about 2.8:1 on white.
      expect(StyleSheet.flatten(props.text2Style).color).toBe(
        theme.colors.text,
      );
      expect(StyleSheet.flatten(props.style).height).toBe('auto');
    },
  );

  it('marks errors red and successes green', () => {
    expect(
      StyleSheet.flatten(propsOf('customError').style).borderLeftColor,
    ).toBe(theme.colors.danger);
    expect(
      StyleSheet.flatten(propsOf('customSuccess').style).borderLeftColor,
    ).toBe(theme.colors.primary);
  });
});
