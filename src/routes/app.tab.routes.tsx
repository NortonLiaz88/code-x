import React from 'react';

import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {RFValue} from 'react-native-responsive-fontsize';
import theme from '../styles/theme';
import Home from '../screens/Home';
import Chat from '../screens/Chat';
import Profile from '../screens/Profile';

const Tab = createBottomTabNavigator();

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
        tabBarStyle: {borderBottomColor: `${theme.colors.tabBarBorder}`},
        tabBarContentContainerStyle: {
          borderBottomColor: `${theme.colors.tabBarBorder}`,
        },
        tabBarActiveTintColor: theme.colors.endGradientColor,
        tabBarIndicatorStyle: {backgroundColor: theme.colors.endGradientColor},
        swipeEnabled: false,
      }}
      initialRouteName="Splash">
      <Tab.Screen name="Home" component={Home} />
      {/* <Tab.Screen name="Chat" component={Chat} />
      <Tab.Screen name="Profile" component={Home} /> */}
    </Tab.Navigator>
  );
}
