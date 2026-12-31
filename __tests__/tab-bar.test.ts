import {expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (value: number) => value,
}));
jest.mock('react-native-responsive-screen', () => ({
  heightPercentageToDP: (percent: number) => percent * 8,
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

it('keeps the tab bar as it is at the normal font size, or a smaller one', () => {
  expect(tabBarHeight(1)).toBe(64);
  expect(tabBarHeight(0.85)).toBe(64);
});

it('grows with the label, so the pill stays inside at the largest font', () => {
  // The label's line at 200 % is one more line of 12 sp text.
  expect(tabBarHeight(2) - tabBarHeight(1)).toBeCloseTo(16.4, 1);
});
