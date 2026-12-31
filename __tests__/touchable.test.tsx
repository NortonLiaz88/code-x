import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Pressable, StyleSheet, TouchableOpacity} from 'react-native';
import {afterEach, expect, it, jest} from '@jest/globals';

import DefaultButton from '../src/components/DefaultButton';
import {setAnimationsPreference} from '../src/hooks/useMotion';

// Pressable is memoized, and the tree holds the component inside.
const PressableView = (Pressable as unknown as {type: React.ElementType}).type;

const mount = async (element: React.ReactElement) => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(element);
  });
  return tree;
};

afterEach(() => {
  act(() => setAnimationsPreference(true));
});

it('fades when pressed while motion is on', async () => {
  const tree = await mount(<DefaultButton title="Continuar" type="PRIMARY" />);
  expect(tree.root.findAllByType(TouchableOpacity)).toHaveLength(1);
  act(() => tree.unmount());
});

it('dims and comes back at once with Reduce motion on', async () => {
  const onPress = jest.fn();
  const tree = await mount(
    <DefaultButton title="Continuar" type="PRIMARY" onPress={onPress} />,
  );
  act(() => setAnimationsPreference(false));

  expect(tree.root.findAllByType(TouchableOpacity)).toHaveLength(0);
  const button = tree.root.findByType(PressableView).props;
  const look = (pressed: boolean) =>
    StyleSheet.flatten(button.style({pressed}));
  expect(look(true).opacity).toBe(0.7);
  expect(look(false).opacity).toBeUndefined();
  // The rest of the button is the same.
  expect(look(true).backgroundColor).toBe(look(false).backgroundColor);
  expect(look(false).minHeight).toBe(52);
  expect(button.accessibilityRole).toBe('button');
  expect(button.accessibilityLabel).toBe('Continuar');
  act(() => button.onPress());
  expect(onPress).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});

it('stays disabled with Reduce motion on', async () => {
  const tree = await mount(
    <DefaultButton title="Continuar" type="PRIMARY" disabled />,
  );
  act(() => setAnimationsPreference(false));
  const button = tree.root.findByType(PressableView).props;
  expect(button.disabled).toBe(true);
  expect(button.accessibilityState).toEqual({disabled: true, busy: false});
  act(() => tree.unmount());
});
