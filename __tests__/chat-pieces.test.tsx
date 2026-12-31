import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {StyleSheet, Text} from 'react-native';
import {describe, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('../src/modules/Chat/hooks/useMessage', () => ({
  STUDENT_ID: 'student',
}));
jest.mock('../src/modules/Chat/components/RichText', () => {
  const {Text: RNText} = require('react-native');
  return {RichText: ({text}: {text: string}) => <RNText>{text}</RNText>};
});

import {TextMessageComponent} from '../src/modules/Chat/components/TextMessage';
import {QuickReplies} from '../src/modules/Chat/components/QuickReplies';
import {Logi} from '../src/components/Logi';
import {Message, MessageStatus, MessageType} from '../src/models/message';

const message = (author: string, status?: MessageStatus): Message => ({
  id: '1',
  text: 'Use um for com range.',
  type: MessageType.Text,
  author: {id: author},
  status,
});

const render = (element: React.ReactElement) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree;
};

describe('TextMessage', () => {
  it('puts Logi beside the tutor, hidden from screen readers', () => {
    const tree = render(
      <TextMessageComponent
        item={message('tutor')}
        onResend={jest.fn()}
        onReport={jest.fn()}
      />,
    );
    const logi = tree.root.findAllByType(Logi);
    expect(logi).toHaveLength(1);
    expect(logi[0].props.accessibilityLabel).toBeUndefined();
  });

  it('shows no Logi beside the student', () => {
    const tree = render(
      <TextMessageComponent
        item={message('student')}
        onResend={jest.fn()}
        onReport={jest.fn()}
      />,
    );
    expect(tree.root.findAllByType(Logi)).toHaveLength(0);
  });

  it('offers a named resend button when sending failed', () => {
    const onResend = jest.fn();
    const item = message('student', MessageStatus.Failed);
    const tree = render(
      <TextMessageComponent
        item={item}
        onResend={onResend}
        onReport={jest.fn()}
      />,
    );
    const resend = tree.root.findAll(
      n =>
        n.props.accessibilityLabel === 'Enviar de novo' &&
        typeof n.props.onPress === 'function',
    )[0];
    expect(resend.props.accessibilityRole).toBe('button');
    act(() => resend.props.onPress());
    expect(onResend).toHaveBeenCalledWith(item);
  });

  it('says why a question failed, when the API said why', () => {
    const failed = message('student', MessageStatus.Failed);
    const shown = (item: Message) =>
      render(
        <TextMessageComponent
          item={item}
          onResend={jest.fn()}
          onReport={jest.fn()}
        />,
      )
        .root.findAllByType(Text)
        .map(node => node.props.children);

    expect(shown(failed)).toContain('Não foi enviada');
    expect(shown({...failed, failure: 'O tutor está fora do ar.'})).toContain(
      'O tutor está fora do ar.',
    );
  });

  const reportButtons = (tree: renderer.ReactTestRenderer) =>
    tree.root.findAll(
      n =>
        n.props.accessibilityLabel === 'Reportar resposta' &&
        typeof n.props.onPress === 'function',
    );

  it("offers a named report button on the model's answers", () => {
    const onReport = jest.fn();
    const item = {...message('tutor'), generated: true};
    const tree = render(
      <TextMessageComponent
        item={item}
        onResend={jest.fn()}
        onReport={onReport}
      />,
    );
    const [report] = reportButtons(tree);
    expect(report.props.accessibilityRole).toBe('button');
    act(() => report.props.onPress());
    expect(onReport).toHaveBeenCalledWith(item);
  });

  it("offers no report on the app's own lines or the student's", () => {
    for (const item of [message('tutor'), message('student')]) {
      const tree = render(
        <TextMessageComponent
          item={item}
          onResend={jest.fn()}
          onReport={jest.fn()}
        />,
      );
      expect(reportButtons(tree)).toHaveLength(0);
    }
  });
});

describe('QuickReplies', () => {
  it('draws one named chip per reply, each big enough to tap', () => {
    const onSelect = jest.fn();
    const tree = render(
      <QuickReplies
        replies={['Entendi', 'Mostre outro exemplo']}
        onSelect={onSelect}
      />,
    );
    const chips = tree.root.findAll(
      n =>
        n.props.accessibilityRole === 'button' &&
        typeof n.props.onPress === 'function',
    );
    const names = Array.from(
      new Set(chips.map(c => c.props.accessibilityLabel)),
    );
    expect(names).toEqual(['Entendi', 'Mostre outro exemplo']);
    // The styled chip's inner element carries the drawn style.
    const drawn = chips.find(c => c.props.style)!;
    const style = StyleSheet.flatten(drawn.props.style);
    expect(style.minHeight).toBeGreaterThanOrEqual(48);
    act(() => chips[0].props.onPress());
    expect(onSelect).toHaveBeenCalledWith('Entendi');
    const labels = tree.root.findAllByType(Text).map(n => n.props.children);
    expect(Array.from(new Set(labels))).toEqual([
      'Entendi',
      'Mostre outro exemplo',
    ]);
  });

  it('draws nothing without replies', () => {
    const tree = render(<QuickReplies replies={[]} onSelect={jest.fn()} />);
    expect(tree.toJSON()).toBeNull();
  });
});
