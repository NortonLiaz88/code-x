import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {describe, expect, it, jest} from '@jest/globals';

import {AppHeader, HeaderAction} from '../src/components/AppHeader';

const Icon = () => null;

const render = (element: React.ReactElement) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree;
};

const buttons = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(TouchableOpacity)
    .map(b => b.props.accessibilityLabel);

describe('AppHeader', () => {
  it('announces the title as a header', () => {
    const tree = render(<AppHeader title="Conta" />);
    const title = tree.root
      .findAllByType(Text)
      .find(n => n.props.accessibilityRole === 'header');
    expect(title?.props.children).toBe('Conta');
  });

  it('shows a back button only when it can go back', () => {
    expect(buttons(render(<AppHeader title="Conta" />))).toEqual([]);

    const onBack = jest.fn();
    const tree = render(<AppHeader title="Editar Conta" onBack={onBack} />);
    expect(buttons(tree)).toEqual(['Voltar']);
    act(() =>
      tree.root.findByProps({testID: 'app-header-back'}).props.onPress(),
    );
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('shows the subtitle under the title', () => {
    const tree = render(
      <AppHeader title="Laços" subtitle="Entender um conceito" />,
    );
    const texts = tree.root.findAllByType(Text).map(n => n.props.children);
    expect(texts).toEqual(['Laços', 'Entender um conceito']);
  });

  it('names each action and marks a disabled one', () => {
    const onHistory = jest.fn();
    const actions: HeaderAction[] = [
      {icon: Icon, label: 'Conversas anteriores', onPress: onHistory},
      {icon: Icon, label: 'Nova conversa', onPress: jest.fn(), disabled: true},
    ];
    const tree = render(<AppHeader title="Chat" actions={actions} />);
    const [history, fresh] = tree.root.findAllByType(TouchableOpacity);
    expect(history.props.accessibilityLabel).toBe('Conversas anteriores');
    expect(fresh.props.accessibilityState).toEqual({disabled: true});
    expect(fresh.props.disabled).toBe(true);
    act(() => history.props.onPress());
    expect(onHistory).toHaveBeenCalledTimes(1);
  });

  it('keeps at most two actions so the title has room', () => {
    const actions = ['a', 'b', 'c'].map(label => ({
      icon: Icon,
      label,
      onPress: jest.fn(),
    }));
    expect(buttons(render(<AppHeader title="X" actions={actions} />))).toEqual([
      'a',
      'b',
    ]);
  });

  // With the font at 200 % the two lines need more than the usual 64 dp.
  it('grows with the font instead of cutting the title', () => {
    const tree = render(<AppHeader title="Lição" subtitle="Variáveis" />);
    const bar = StyleSheet.flatten(
      tree.root.findAllByType(View)[0]!.props.style,
    );
    expect(bar.minHeight).toBe(64);
    expect(bar.height).toBeUndefined();
  });
});
