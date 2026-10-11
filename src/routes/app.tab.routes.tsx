import React from 'react';
import {
  createBottomTabNavigator,
  BottomTabNavigationProp,
} from '@react-navigation/bottom-tabs';
import {RFValue} from 'react-native-responsive-fontsize';
import theme from '../styles/theme';
import {ChatStackScreen} from './chat.stack.routes';
import Profile from '../screens/Profile';
import {RouteProp} from '@react-navigation/native';
import {HomeStackScreen} from './home.stack.routes';

// Definindo os tipos para o TabNavigator
type AppTabParamList = {
  HomeStack: undefined;
  Chat: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<AppTabParamList>();

export function AppTabRoutes() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarLabelStyle: {
          fontSize: RFValue(10),
          textTransform: 'capitalize',
          color: theme.colors.title,
        },
        headerShown: false,
        tabBarStyle: {borderBottomColor: theme.colors.tabBarBorder},
        tabBarContentContainerStyle: {
          borderBottomColor: theme.colors.tabBarBorder,
        },
        tabBarActiveTintColor: theme.colors.endGradientColor,
        tabBarIndicatorStyle: {backgroundColor: theme.colors.endGradientColor},
        swipeEnabled: false,
      }}
      initialRouteName="HomeStack">
      <Tab.Screen name="HomeStack" component={HomeStackScreen} />
      <Tab.Screen name="Chat" component={ChatStackScreen} />
      <Tab.Screen name="Profile" component={Profile} />
    </Tab.Navigator>
  );
}

// Tipos de navegação e rota para uso nas telas
export type AppTabNavigationProp = BottomTabNavigationProp<AppTabParamList>;
export type AppTabRouteProp<RouteName extends keyof AppTabParamList> =
  RouteProp<AppTabParamList, RouteName>;
