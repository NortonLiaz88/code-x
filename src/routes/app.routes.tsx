import React from 'react';
import {ChatStackScreen} from './chat.stack.routes';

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
import {Store} from '../screens/Store';
import {HomeStackScreen} from './home.stack.routes';
import {ScheduleStackScreen} from './schedule.stack.routes';
import {AccountStackScreen} from './account.stack.routes';
import {HOME_TAB, isSectionEnabled} from '../config/sections';
import {t} from '../i18n';

// Definindo os tipos para o TabNavigator
export type AppTabParamList = {
  HomeStack: undefined;
  Chat: undefined;
  Profile: undefined;
  Schedule: undefined;
  Account: undefined;
  Store: undefined;
};

const Tab = createBottomTabNavigator<AppTabParamList>();

const tabIcon =
  (Icon: typeof HomeIcon) =>
  ({focused}: {focused: boolean}) =>
    (
      <Icon
        variant="Bold"
        size={RFValue(24)}
        color={focused ? theme.colors.primary : theme.colors.muted}
      />
    );

export const AppStackRoutes = () => {
  return (
    <Tab.Navigator
      screenOptions={() => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.muted,
        tabBarLabelStyle: {
          fontSize: RFValue(12),
          fontFamily: theme.fonts.bold,
          paddingTop: 0, // remove o espaçamento entre o ícone e o label
        },
        tabBarBadgeStyle: {
          backgroundColor: theme.colors.primary,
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
      initialRouteName={HOME_TAB}>
      {isSectionEnabled('learningPath') && (
        <Tab.Screen
          name="HomeStack"
          component={HomeStackScreen}
          options={{
            tabBarIcon: tabIcon(HomeIcon),
            tabBarLabel: t('tabs.home'),
          }}
        />
      )}
      {isSectionEnabled('chat') && (
        <Tab.Screen
          name="Chat"
          component={ChatStackScreen}
          options={{tabBarIcon: tabIcon(Message), tabBarLabel: t('tabs.chat')}}
        />
      )}
      {isSectionEnabled('schedule') && (
        <Tab.Screen
          name="Schedule"
          component={ScheduleStackScreen}
          options={{tabBarIcon: tabIcon(Calendar)}}
        />
      )}
      {isSectionEnabled('account') && (
        <Tab.Screen
          name="Account"
          component={AccountStackScreen}
          options={{tabBarIcon: tabIcon(User), tabBarLabel: t('tabs.account')}}
        />
      )}
      {isSectionEnabled('store') && (
        <Tab.Screen
          name="Store"
          component={Store}
          options={{tabBarIcon: tabIcon(Shop)}}
        />
      )}
    </Tab.Navigator>
  );
};
