import React from 'react';

import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Onboarding from '../screens/Onboarding';
import Profile from '../screens/Profile';
import Register from '../screens/Register';
import Login from '../screens/Login';
import Chat from '../screens/Chat';
// import {SignIn} from '../screens/SignIn';
// import {SignUp} from '../screens/SignUp';
// import {Welcome} from '../screens/Welcome';
// import {ConfirmCode} from '../screens/ConfirmCode';
// import PasswordRecovery from '../screens/PasswordRecovery';

export type StackParamList = {
  Onboarding: undefined;
  Register: undefined;
  Login: {username: string; password: string} | undefined;
  Home: undefined;
  Profile: undefined;
  Chat: undefined;

  // ConfirmCode:
  //   | {
  //       username: string;
  //       password: string;
  //       email: string;
  //       phoneNumber: string;
  //       recoveryPassword: boolean;
  //     }
  //   | undefined;
  // PasswordRecovery: undefined;
  // Home: undefined;
  // Chat: undefined;
  // News: undefined;
  // NewsLetter: {newsId: string};
  // Review: undefined;
};

const {Navigator, Screen} = createNativeStackNavigator<StackParamList>();

export function AuthRoutes() {
  return (
    <Navigator
      screenOptions={{
        headerShown: false,
      }}
      initialRouteName="Onboarding">
      <Screen
        name="Onboarding"
        component={Onboarding}
        options={{headerShown: false}}
      />
      <Screen
        name="Profile"
        component={Profile}
        options={{headerShown: false}}
      />
      <Screen
        name="Register"
        component={Register}
        options={{headerShown: false}}
      />
      <Screen name="Login" component={Login} options={{headerShown: false}} />
      <Screen name="Chat" component={Chat} options={{headerShown: false}} />
    </Navigator>
  );
}
