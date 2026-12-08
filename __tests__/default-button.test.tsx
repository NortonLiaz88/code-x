import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {StyleSheet, Text, TouchableOpacity} from 'react-native';
import {describe, expect, it, jest} from '@jest/globals';

import DefaultButton, {
  BUTTON_LOOKS,
  ButtonType,
} from '../src/components/DefaultButton';
import {Pulse} from '../src/components/Pulse';

const render = (element: React.ReactElement) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree;
};

const lookOf = (tree: renderer.ReactTestRenderer) => {
  const button = tree.root.findByType(TouchableOpacity);
  const style = StyleSheet.flatten(button.props.style);
  const texts = tree.root.findAllByType(Text);
  const text = texts.length
    ? StyleSheet.flatten(texts[0].props.style).color
    : undefined;
  return {
    background: style.backgroundColor,
    border: style.borderColor,
    text,
    props: button.props,
  };
};

// WCAG relative luminance and contrast ratio.
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('DefaultButton', () => {
  it.each(['PRIMARY', 'SECONDARY', 'ERROR'] as ButtonType[])(
    'draws the %s look',
    type => {
      const look = lookOf(render(<DefaultButton title="Salvar" type={type} />));
      expect(look.background).toBe(BUTTON_LOOKS[type].background);
      expect(look.text).toBe(BUTTON_LOOKS[type].text);
      expect(look.border).toBe(BUTTON_LOOKS[type].border);
    },
  );

  it('only the error button has an outline', () => {
    expect(BUTTON_LOOKS.PRIMARY.border).toBeUndefined();
    expect(BUTTON_LOOKS.SECONDARY.border).toBeUndefined();
    expect(BUTTON_LOOKS.ERROR.border).toBe(BUTTON_LOOKS.ERROR.text);
  });

  it('looks disabled whatever its type, and says so', () => {
    const tree = render(
      <DefaultButton title="Apagar conta" type="ERROR" disabled />,
    );
    const look = lookOf(tree);
    expect(look.background).toBe(BUTTON_LOOKS.DISABLED.background);
    expect(look.text).toBe(BUTTON_LOOKS.DISABLED.text);
    expect(look.props.disabled).toBe(true);
    expect(look.props.accessibilityState).toEqual({
      disabled: true,
      busy: false,
    });
  });

  it('shows a calm loader while busy and keeps its name', () => {
    const tree = render(
      <DefaultButton title="Continuar" type="PRIMARY" loading />,
    );
    expect(tree.root.findAllByType(Pulse)).toHaveLength(1);
    expect(tree.root.findAllByType(Text)).toHaveLength(0);
    const props = tree.root.findByType(TouchableOpacity).props;
    expect(props.accessibilityLabel).toBe('Continuar');
    expect(props.accessibilityState.busy).toBe(true);
  });

  it('calls onPress', () => {
    const onPress = jest.fn();
    const tree = render(
      <DefaultButton title="Começar" type="PRIMARY" onPress={onPress} />,
    );
    act(() => tree.root.findByType(TouchableOpacity).props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('keeps every text colour at 4.5:1 or more on its background', () => {
    for (const [name, look] of Object.entries(BUTTON_LOOKS)) {
      const ratio = contrast(look.text, look.background);
      expect({name, pass: ratio >= 4.5}).toEqual({name, pass: true});
    }
  });
});
