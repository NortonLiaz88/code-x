import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {StyleSheet} from 'react-native';
import {describe, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));

import {
  SubjectPicker,
  SubjectSuggestion,
} from '../src/modules/Chat/components/SubjectPicker';
import {InputMessage} from '../src/modules/Chat/components/InputMessage';
import {AgentIcon} from '../src/components/AgentIcon';
import {TUTOR_SUBJECTS} from '../src/modules/Chat/models/chat';
import theme from '../src/styles/theme';

const render = (element: React.ReactElement) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree;
};

const sendButton = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAll(
    n =>
      n.props.accessibilityLabel === 'Enviar' &&
      typeof n.props.onPress === 'function',
  )[0];

const input = (props: Partial<React.ComponentProps<typeof InputMessage>>) => (
  <InputMessage
    handleAddNewMessage={jest.fn()}
    handleMessageChange={jest.fn()}
    handleFocus={jest.fn()}
    currentMessage=""
    {...props}
  />
);

describe('SubjectPicker', () => {
  it("shows each agent's own shape, in course order", () => {
    const tree = render(<SubjectPicker onPick={jest.fn()} />);
    expect(
      tree.root.findAllByType(AgentIcon).map(i => i.props.subject),
    ).toEqual([...TUTOR_SUBJECTS]);
  });

  it('picks the tapped agent', () => {
    const onPick = jest.fn();
    const tree = render(<SubjectPicker onPick={onPick} />);
    const algorithms = tree.root.findAll(
      n =>
        n.props.accessibilityLabel === 'Algoritmos' &&
        typeof n.props.onPress === 'function',
    )[0];
    act(() => algorithms.props.onPress());
    expect(onPick).toHaveBeenCalledWith('algorithms');
  });

  it("puts the suggested agent's shape on the suggestion", () => {
    const tree = render(
      <SubjectSuggestion subject="data_structures" onPress={jest.fn()} />,
    );
    expect(tree.root.findByType(AgentIcon).props.subject).toBe(
      'data_structures',
    );
  });
});

describe('InputMessage', () => {
  it('keeps the send button grey and off while the field is empty', () => {
    const tree = render(input({currentMessage: '   '}));
    const send = sendButton(tree);
    expect(send.props.disabled).toBe(true);
    expect(send.props.accessibilityState).toEqual({disabled: true});
    expect(StyleSheet.flatten(send.props.style).backgroundColor).toBe(
      theme.colors.disabled,
    );
  });

  it('turns the send button green and sends once there is text', () => {
    const send = jest.fn();
    const tree = render(
      input({currentMessage: 'O que é um laço?', handleAddNewMessage: send}),
    );
    const button = sendButton(tree);
    expect(button.props.disabled).toBe(false);
    expect(StyleSheet.flatten(button.props.style).backgroundColor).toBe(
      theme.colors.primary,
    );
    act(() => button.props.onPress());
    expect(send).toHaveBeenCalledTimes(1);
  });
});
