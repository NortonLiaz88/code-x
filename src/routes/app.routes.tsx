/* eslint-disable react/no-unstable-nested-components */
import React from 'react';
import Home from '../screens/Home';
import Chat from '../screens/Chat';

import theme from '../styles/theme';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {
  Home as HomeIcon,
  Message,
  Calendar,
  User,
  Shop,
} from 'iconsax-react-native';
import {RFValue} from 'react-native-responsive-fontsize';
import {heightPercentageToDP} from 'react-native-responsive-screen';
import {Schedule} from '../screens/Schedule';
import {Account} from '../screens/Account';
import {Store} from '../screens/Store';
import { HomeStackScreen } from './home.stack.routes';

// Definindo os tipos para o TabNavigator
type AppTabParamList = {
  HomeStack: undefined;
  Chat: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<AppTabParamList>();

export const AppStackRoutes = () => {
  return (
    <Tab.Navigator
      screenOptions={() => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.main,
        tabBarInactiveTintColor: 'gray',
        tabBarLabelStyle: {
          fontSize: RFValue(12),
          fontFamily: theme.fonts.bold,
          paddingTop: 0, // remove o espaçamento entre o ícone e o label
        },
        tabBarBadgeStyle: {
          backgroundColor: theme.colors.main,
        },
        tabBarStyle: {
          height: heightPercentageToDP(8),
          paddingBottom: 10,
          alignContent: 'center',
          alignItems: 'center',
          backgroundColor: '#fff',
          borderTopColor: 'transparent',
        },
      })}
      initialRouteName="Splash">
      <Tab.Screen
        name="HomeStack"
        component={HomeStackScreen}
        options={{
          tabBarIcon: ({focused}) => (
            <HomeIcon
              variant="Bold"
              size={RFValue(24)}
              color={focused ? theme.colors.main : theme.colors.text}
            />
          ),
          tabBarLabel: 'Home',
        }}
      />
      <Tab.Screen
        name="Chat"
        component={Chat}
        options={{
          tabBarIcon: ({focused}) => (
            <Message
              variant="Bold"
              size={RFValue(24)}
              color={focused ? theme.colors.main : theme.colors.text}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Schedule"
        component={Schedule}
        options={{
          tabBarIcon: ({focused}) => (
            <Calendar
              variant="Bold"
              size={RFValue(24)}
              color={focused ? theme.colors.main : theme.colors.text}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Account"
        component={Account}
        options={{
          tabBarIcon: ({focused}) => (
            <User
              variant="Bold"
              size={RFValue(24)}
              color={focused ? theme.colors.main : theme.colors.text}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Store"
        component={Store}
        options={{
          tabBarIcon: ({focused}) => (
            <Shop
              variant="Bold"
              size={RFValue(24)}
              color={focused ? theme.colors.main : theme.colors.text}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
};
