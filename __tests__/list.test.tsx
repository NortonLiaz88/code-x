import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import {describe, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => ({
  ArrowRight2: () => null,
}));

import {ListGroup, ListRow, SwitchRow} from '../src/components/List';

const render = (element: React.ReactElement) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree;
};

// The row: the outermost element with a role and a press handler.
const rowOf = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAll(
    n => !!n.props.accessibilityRole && typeof n.props.onPress === 'function',
  )[0];

const texts = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(n => n.props.children);

describe('ListGroup', () => {
  it('draws its title, a line between rows and its note', () => {
    const tree = render(
      <ListGroup title="Privacidade" footnote="Uma nota.">
        <ListRow label="Política de privacidade" onPress={jest.fn()} />
        <ListRow label="Baixar meus dados" onPress={jest.fn()} />
        {false}
      </ListGroup>,
    );
    expect(texts(tree)).toEqual([
      'Privacidade',
      'Política de privacidade',
      'Baixar meus dados',
      'Uma nota.',
    ]);
    const title = tree.root
      .findAllByType(Text)
      .find(n => n.props.children === 'Privacidade')!;
    expect(title.props.accessibilityRole).toBe('header');
    // Two rows, one line between them; the false child adds nothing.
    const json = JSON.stringify(tree.toJSON());
    expect(json.match(/"height":1/g)).toHaveLength(1);
  });
});

describe('ListRow', () => {
  it('is one button named by its label and calls onPress', () => {
    const onPress = jest.fn();
    const tree = render(
      <ListRow
        label="Sair da conta"
        hint="Você pode voltar."
        onPress={onPress}
      />,
    );
    const row = rowOf(tree);
    expect(row.props.accessibilityRole).toBe('button');
    expect(row.props.accessibilityLabel).toBe('Sair da conta');
    expect(row.props.accessibilityHint).toBe('Você pode voltar.');
    act(() => row.props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does nothing while busy', () => {
    const tree = render(
      <ListRow label="Baixar meus dados" onPress={jest.fn()} loading />,
    );
    const row = rowOf(tree);
    expect(row.props.disabled).toBe(true);
    expect(row.props.accessibilityState).toEqual({disabled: false, busy: true});
  });
});

describe('SwitchRow', () => {
  it('flips when the row is tapped and reports its state', () => {
    const onValueChange = jest.fn();
    const tree = render(
      <SwitchRow
        label="Efeitos sonoros"
        hint="Sons baixos em mensagens e respostas."
        value
        onValueChange={onValueChange}
      />,
    );
    const row = rowOf(tree);
    expect(row.props.accessibilityRole).toBe('switch');
    expect(row.props.accessibilityLabel).toBe('Efeitos sonoros');
    expect(row.props.accessibilityState).toEqual({checked: true});
    act(() => row.props.onPress());
    expect(onValueChange).toHaveBeenCalledWith(false);
  });

  it('draws the switch without making it a second target', () => {
    const tree = render(
      <SwitchRow label="Animações" value={false} onValueChange={jest.fn()} />,
    );
    const drawn = tree.root.find(n => n.props.pointerEvents === 'none');
    expect(drawn.props.importantForAccessibility).toBe('no-hide-descendants');
  });
});
