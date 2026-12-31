import React from 'react';

import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useStackOptions} from './useStackOptions';
import {readTitleOnOpen} from '../hooks/useScreenTitle';
import Onboarding from '../screens/Onboarding';
import SignUp from '../screens/SignUp';
import Login from '../screens/Login';
import ForgotPassword from '../screens/ForgotPassword';
import ResetPassword from '../screens/ResetPassword';
import PrivacyPolicy from '../screens/PrivacyPolicy';
// import {SignIn} from '../screens/SignIn';
// import {SignUp} from '../screens/SignUp';
// import {Welcome} from '../screens/Welcome';
// import {ConfirmCode} from '../screens/ConfirmCode';
// import PasswordRecovery from '../screens/PasswordRecovery';

export type StackParamList = {
  Onboarding: undefined;
  SignUp: undefined;
  Login: {username: string; password: string} | undefined;
  ForgotPassword: undefined;
  PrivacyPolicy: undefined;
  // From the reset email link; without a token the screen says the link is bad.
  ResetPassword: {token?: string} | undefined;
  Home: undefined;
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
  const screenOptions = useStackOptions();
  return (
    <Navigator
      screenOptions={screenOptions}
      screenListeners={readTitleOnOpen}
      initialRouteName="Onboarding">
      <Screen
        name="Onboarding"
        component={Onboarding}
        options={{headerShown: false}}
      />
      <Screen name="SignUp" component={SignUp} options={{headerShown: false}} />
      <Screen name="Login" component={Login} options={{headerShown: false}} />
      <Screen name="ForgotPassword" component={ForgotPassword} />
      <Screen name="ResetPassword" component={ResetPassword} />
      <Screen name="PrivacyPolicy" component={PrivacyPolicy} />
    </Navigator>
  );
}
