import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {StackParamList} from './auth.routes';
import Home from '../screens/Home';
import Chat from '../screens/Chat';

export const AppRoutes = () => {
  const Stack = createNativeStackNavigator<StackParamList>();
  return (
    <Stack.Navigator initialRouteName="Chat">
      <Stack.Screen
        name="Home"
        component={Home}
        options={{headerShown: false}}
      />
      <Stack.Screen
        name="Chat"
        component={Chat}
        options={{headerShown: false}}
      />
    </Stack.Navigator>
  );
};
