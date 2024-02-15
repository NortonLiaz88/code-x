import React from 'react';

import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Onboarding from '../screens/Onboarding';
import Profile from '../screens/Profile';
// import {SignIn} from '../screens/SignIn';
// import {SignUp} from '../screens/SignUp';
// import {Welcome} from '../screens/Welcome';
// import {ConfirmCode} from '../screens/ConfirmCode';
// import PasswordRecovery from '../screens/PasswordRecovery';

export type StackParamList = {
  Onboarding: undefined;
  SignUp: undefined;
  SignIn: {username: string; password: string} | undefined;
  Home: undefined;
  Profile: undefined;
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
        component={Profile}
        options={{headerShown: false}}
      />
      <Screen
        name="Profile"
        component={Profile}
        options={{headerShown: false}}
      />
    </Navigator>
  );
}
