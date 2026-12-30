import React from 'react';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {act, create, ReactTestRenderer} from 'react-test-renderer';
import {ChatHistory} from '../src/screens/ChatHistory';
import {ChatStackParamList} from '../src/routes/chat.stack.routes';

const mockOpen = jest.fn().mockResolvedValue(undefined);

jest.mock('../src/screens/Chat', () => () => null);
jest.mock('../src/modules/Chat/hooks/useMessage', () => ({
  useChatProvider: () => ({openConversation: mockOpen}),
}));
jest.mock('../src/modules/Chat/service/chat-service', () => ({
  listConversations: jest.fn().mockResolvedValue([
    {
      referenceId: 'c1',
      title: 'O que é um laço?',
      subject: null,
      topic: null,
      lastMessageAt: '2026-12-30T14:52:00.000Z',
    },
  ]),
}));

const Stack = createNativeStackNavigator<ChatStackParamList>();
const ref = createNavigationContainerRef<ChatStackParamList>();

// React Navigation 7's navigate() no longer goes back: it would leave the
// list, and one more chat, in the stack for each conversation opened.
it('goes back to the same chat when a conversation is opened', async () => {
  let screen!: ReactTestRenderer;
  await act(async () => {
    screen = create(
      <NavigationContainer ref={ref}>
        <Stack.Navigator screenOptions={{headerShown: false}}>
          <Stack.Screen name="ChatHome">{() => null}</Stack.Screen>
          <Stack.Screen name="ChatHistory" component={ChatHistory} />
        </Stack.Navigator>
      </NavigationContainer>,
    );
  });
  const [chat] = ref.getRootState()!.routes;

  await act(async () => ref.navigate('ChatHistory'));
  const row = screen.root.findAll(
    node => node.props.testID === 'conversation-c1' && node.props.onPress,
  )[0]!;
  await act(async () => row.props.onPress());

  expect(mockOpen).toHaveBeenCalledTimes(1);
  expect(ref.getRootState()!.routes.map(route => route.key)).toEqual([
    chat!.key,
  ]);
  act(() => screen.unmount());
});
