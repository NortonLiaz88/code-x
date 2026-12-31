import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo, StyleSheet, Text} from 'react-native';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

jest.mock('../src/components/DoneMark', () => ({DoneMark: () => null}));

import AppToast, {toastTime} from '../src/components/AppToast';
import theme from '../src/styles/theme';
import {showToast, ToastMessage} from '../src/utils/toast';

const ERROR: ToastMessage = {
  type: 'error',
  title: 'Sem conexão',
  message: 'Não deu para salvar. Tente de novo.',
};

let announce: jest.SpiedFunction<
  typeof AccessibilityInfo.announceForAccessibility
>;
let tree: renderer.ReactTestRenderer;

const card = () =>
  tree.root.findAll(
    node => node.props.testID === 'toast' && !!node.props.onPress,
  )[0];
const show = (toast: ToastMessage) => act(async () => showToast(toast));
const wait = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
/** After the frame in which it goes away. */
const isGone = async () => {
  await wait(20);
  return card() === undefined;
};

beforeEach(async () => {
  jest.useFakeTimers();
  announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  announce.mockClear();
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(true);
  jest
    .spyOn(AccessibilityInfo, 'getRecommendedTimeoutMillis')
    .mockImplementation(async time => time);
  await act(async () => {
    tree = renderer.create(<AppToast />);
  });
});

afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('AppToast', () => {
  it('draws both texts in the app text colours, uncut, with a stripe', async () => {
    await show(ERROR);
    const [title, message] = tree.root.findAllByType(Text);
    expect(title!.props.children).toBe(ERROR.title);
    expect(StyleSheet.flatten(title!.props.style).color).toBe(theme.colors.ink);
    expect(message!.props.children).toBe(ERROR.message);
    expect(StyleSheet.flatten(message!.props.style).color).toBe(
      theme.colors.text,
    );
    expect(message!.props.numberOfLines).toBeUndefined();
    const stripe = () => StyleSheet.flatten(card()!.props.style);
    expect(stripe().borderLeftColor).toBe(theme.colors.danger);
    expect(stripe().height).toBeUndefined();

    await show({type: 'success', title: 'Conta salva'});
    expect(stripe().borderLeftColor).toBe(theme.colors.primary);
  });

  it('is said once, and again when it happens again', async () => {
    await show(ERROR);
    await wait(1000);
    expect(announce.mock.calls).toEqual([
      ['Sem conexão. Não deu para salvar. Tente de novo.'],
    ]);
    await show(ERROR);
    expect(announce).toHaveBeenCalledTimes(2);
  });

  it('stays long enough to be read slowly, and longer for a longer text', async () => {
    // 48 characters: 2 s to notice it and 4.8 s to read it.
    expect(toastTime(ERROR)).toBe(6800);
    expect(toastTime({type: 'success', title: 'Conta salva'})).toBe(4000);

    await show(ERROR);
    await wait(6700);
    expect(await isGone()).toBe(false);
    await wait(200);
    expect(await isGone()).toBe(true);
  });

  it('gives a second one its own time, whatever was left of the first', async () => {
    await show(ERROR);
    await wait(5000);
    await show({...ERROR, title: 'Erro'});
    // The first one's 6.8 s are over; the second one has had 2 s.
    await wait(2000);
    expect(await isGone()).toBe(false);
    expect(tree.root.findAllByType(Text)[0]!.props.children).toBe('Erro');
    await wait(4200);
    expect(await isGone()).toBe(true);
  });

  it('stays as long as the student asked Android for', async () => {
    jest
      .spyOn(AccessibilityInfo, 'getRecommendedTimeoutMillis')
      .mockResolvedValue(30000);
    await show(ERROR);
    await wait(29000);
    expect(await isGone()).toBe(false);
    await wait(1100);
    expect(await isGone()).toBe(true);
  });

  it('closes with a tap, with nothing to drag', async () => {
    await show(ERROR);
    await act(async () => card()!.props.onPress());
    expect(await isGone()).toBe(true);
  });
});
