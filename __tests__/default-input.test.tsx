import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Text, TextInput} from 'react-native';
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

const texts = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(Text)
    .map(n => n.props.children)
    .filter(c => typeof c === 'string' && c !== '');

describe('DefaultInput', () => {
  it('shows the label above the field, even once it is filled', () => {
    const tree = render({value: 'ana@exemplo.com'});
    expect(texts(tree)).toContain('E-mail');
    const input = tree.root.findByType(TextInput);
    expect(input.props.accessibilityLabel).toBe('E-mail');
    // The label is not the placeholder any more.
    expect(input.props.placeholder).toBeUndefined();
  });

  it('keeps the visible label out of the screen reader, which reads the field', () => {
    const tree = render({});
    const label = tree.root
      .findAllByType(Text)
      .find(n => n.props.children === 'E-mail')!;
    expect(label.props.importantForAccessibility).toBe('no');
  });

  it('shows the hint under the field and reads it after the name', () => {
    const tree = render({
      label: 'Senha',
      hint: 'Pelo menos 6 caracteres e um número.',
    });
    expect(texts(tree)).toContain('Pelo menos 6 caracteres e um número.');
    expect(tree.root.findByType(TextInput).props.accessibilityHint).toBe(
      'Pelo menos 6 caracteres e um número.',
    );
  });

  it('puts the error in place of the hint', () => {
    const tree = render({
      label: 'Senha',
      hint: 'Pelo menos 6 caracteres e um número.',
      isError: true,
      messageError: 'A senha precisa de um número.',
    });
    expect(texts(tree)).toContain('A senha precisa de um número.');
    expect(texts(tree)).not.toContain('Pelo menos 6 caracteres e um número.');
    expect(tree.root.findByType(TextInput).props.accessibilityHint).toBe(
      'A senha precisa de um número.',
    );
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
