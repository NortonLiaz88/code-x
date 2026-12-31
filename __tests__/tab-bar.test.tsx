import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Pressable} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {beforeEach, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (value: number) => value,
}));
let mockHeight = 800;
jest.mock('react-native-responsive-screen', () => ({
  heightPercentageToDP: (percent: number) => (percent * mockHeight) / 100,
  widthPercentageToDP: (percent: number) => percent * 4,
}));
jest.mock('../src/screens/Store', () => ({Store: () => null}));
jest.mock('../src/routes/chat.stack.routes', () => ({
  ChatStackScreen: () => null,
}));
jest.mock('../src/routes/home.stack.routes', () => ({
  HomeStackScreen: () => null,
}));
jest.mock('../src/routes/schedule.stack.routes', () => ({
  ScheduleStackScreen: () => null,
}));
jest.mock('../src/routes/account.stack.routes', () => ({
  AccountStackScreen: () => null,
}));

import {setAnimationsPreference} from '../src/hooks/useMotion';
import {
  AppStackRoutes,
  StillTabButton,
  tabBarHeight,
} from '../src/routes/app.routes';

// Pressable is memoized, and the tree holds the component inside.
const PressableView = (Pressable as unknown as {type: React.ElementType}).type;

beforeEach(() => {
  mockHeight = 800;
});

it('keeps the tab bar as it is at the normal font size, or a smaller one', () => {
  expect(tabBarHeight(1)).toBe(64);
  expect(tabBarHeight(0.85)).toBe(64);
});

it('grows with the label, so the pill stays inside at the largest font', () => {
  // The label's line at 200 % is one more line of 12 sp text.
  expect(tabBarHeight(2) - tabBarHeight(1)).toBeCloseTo(16.4, 1);
});

it('leaves 48 dp to touch on a short screen', () => {
  mockHeight = 568;
  // 10 dp under the tabs and the 1 dp line over them.
  expect(tabBarHeight(1) - 11).toBe(48);
});

it('uses the still tabs only with Reduce motion on', async () => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <NavigationContainer>
        <AppStackRoutes />
      </NavigationContainer>,
    );
  });
  const tabs = () =>
    tree.root
      .findAllByType(PressableView)
      .filter(tab => typeof tab.props['aria-selected'] === 'boolean');
  // React Navigation's own tab is the one that takes these colours.
  const withCircle = () =>
    tree.root.findAll(
      node => typeof node.type !== 'string' && 'pressOpacity' in node.props,
    );
  act(() => setAnimationsPreference(true));
  const count = tabs().length;
  expect(count).toBeGreaterThan(1);
  expect(withCircle()).toHaveLength(count);

  act(() => setAnimationsPreference(false));
  expect(withCircle()).toHaveLength(0);
  expect(tabs()).toHaveLength(count);
  tabs().forEach(tab => {
    expect(tab.props['aria-label']).toBeTruthy();
    expect(tab.props.onPress).toBeInstanceOf(Function);
  });
  expect(tabs().filter(tab => tab.props['aria-selected'])).toHaveLength(1);

  act(() => setAnimationsPreference(true));
  act(() => tree.unmount());
});

it('draws no tap circle on a still tab', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <StillTabButton android_ripple={{borderless: true}} pressColor="grey">
        {null}
      </StillTabButton>,
    );
  });
  expect(
    tree.root.findByType(PressableView).props.android_ripple,
  ).toBeUndefined();
  act(() => tree.unmount());
});
