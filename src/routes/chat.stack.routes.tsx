import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useStackOptions} from './useStackOptions';
import {readTitleOnOpen} from '../hooks/useScreenTitle';
import Chat from '../screens/Chat';
import {ChatHistory} from '../screens/ChatHistory';

export type ChatStackParamList = {
  ChatHome: undefined;
  ChatHistory: undefined;
};

const ChatStack = createNativeStackNavigator<ChatStackParamList>();

export function ChatStackScreen() {
  const screenOptions = useStackOptions();
  return (
    <ChatStack.Navigator
      screenOptions={screenOptions}
      screenListeners={readTitleOnOpen}>
      <ChatStack.Screen name="ChatHome" component={Chat} />
      <ChatStack.Screen name="ChatHistory" component={ChatHistory} />
    </ChatStack.Navigator>
  );
}
