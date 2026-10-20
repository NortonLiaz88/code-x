import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {TextInput} from 'react-native';
import {describe, expect, it} from '@jest/globals';

import DefaultInput from '../src/components/DefaultInput';

const render = (props: Partial<React.ComponentProps<typeof DefaultInput>>) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <DefaultInput value="" isError={false} label="E-mail" {...props} />,
    );
  });
  return tree;
};

describe('DefaultInput', () => {
  it('shows the label inside the empty field and names it for screen readers', () => {
    const input = render({}).root.findByType(TextInput);
    expect(input.props.placeholder).toBe('E-mail');
    expect(input.props.accessibilityLabel).toBe('E-mail');
  });

  it('lets the student show and hide a password', () => {
    const tree = render({secureTextEntry: true, value: 'segredo1'});
    const input = () => tree.root.findByType(TextInput);
    const toggle = tree.root.find(
      n => n.props.accessibilityRole === 'button' && !!n.props.onPress,
    );
    expect(input().props.secureTextEntry).toBe(true);
    expect(toggle.props.accessibilityLabel).toBe('Mostrar senha');
    act(() => toggle.props.onPress());
    expect(input().props.secureTextEntry).toBe(false);
  });

  it('has no show button on other fields', () => {
    const tree = render({keyboardType: 'email-address'});
    const buttons = tree.root.findAll(
      n => n.props.accessibilityRole === 'button',
    );
    expect(buttons).toHaveLength(0);
  });
});
