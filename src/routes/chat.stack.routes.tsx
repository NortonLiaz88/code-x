import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Chat from '../screens/Chat';
import {ChatHistory} from '../screens/ChatHistory';

export type ChatStackParamList = {
  ChatHome: undefined;
  ChatHistory: undefined;
};

const ChatStack = createNativeStackNavigator<ChatStackParamList>();

export function ChatStackScreen() {
  return (
    <ChatStack.Navigator screenOptions={{headerShown: false}}>
      <ChatStack.Screen name="ChatHome" component={Chat} />
      <ChatStack.Screen name="ChatHistory" component={ChatHistory} />
    </ChatStack.Navigator>
  );
}
