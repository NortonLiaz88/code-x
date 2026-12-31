import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {
  AccessibilityInfo,
  Dimensions,
  Modal,
  StyleSheet,
  Text,
} from 'react-native';
import {afterEach, describe, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, right: 0, bottom: 0, left: 0}),
}));

import {ConfirmDialog} from '../src/components/ConfirmDialog';
import {CodeBlock} from '../src/modules/Chat/components/CodeBlock';
import {ReportAnswerDialog} from '../src/modules/Chat/components/ReportAnswer';

const nothing = () => {};
const CONFIRM = (
  <ConfirmDialog
    visible
    title="Sair da conta?"
    message="Para voltar, entre de novo."
    confirmText="Sair"
    onConfirm={nothing}
    onCancel={nothing}
  />
);

const render = async (
  element: React.ReactElement,
  {reduced = false, fontScale = 1} = {},
) => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(reduced);
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({width: 360, height: 800, scale: 2, fontScale});
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(element);
  });
  return tree;
};

afterEach(() => {
  jest.restoreAllMocks();
});

describe('dialogs and sheets', () => {
  it.each([
    ['the question before an action', CONFIRM, 'fade'],
    [
      'the reasons to report an answer',
      <ReportAnswerDialog visible onChoose={nothing} onCancel={nothing} />,
      'fade',
    ],
    ['the code sheet', <CodeBlock code="print(1)" />, 'slide'],
  ])('opens %s at once with Reduce motion on', async (_, element, moves) => {
    const usual = await render(element);
    expect(usual.root.findByType(Modal).props.animationType).toBe(moves);
    act(() => usual.unmount());

    const still = await render(element, {reduced: true});
    expect(still.root.findByType(Modal).props.animationType).toBe('none');
    act(() => still.unmount());
  });

  // On half of the card "Cancelar" has 103 dp, and needs 140 at 200 %.
  it.each([
    [1, 'row'],
    [1.3, 'column'],
    [2, 'column'],
  ])('puts its two buttons in place at font %s: %s', async (fontScale, way) => {
    const tree = await render(CONFIRM, {fontScale});
    const cancel = tree.root
      .findAllByType(Text)
      .find(({props}) => props.children === 'Cancelar')!;
    let group = cancel.parent;
    while (group && !StyleSheet.flatten(group.props.style)?.flexDirection) {
      group = group.parent;
    }
    expect(StyleSheet.flatten(group!.props.style).flexDirection).toBe(way);
    act(() => tree.unmount());
  });
});
