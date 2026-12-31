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

import {tabBarHeight} from '../src/routes/app.routes';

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
