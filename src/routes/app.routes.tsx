import React from 'react';
import {
  Pressable,
  PressableProps,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {ChatStackScreen} from './chat.stack.routes';

import theme from '../styles/theme';
import {
  BottomTabBarButtonProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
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
import {useMotion} from '../hooks/useMotion';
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

const PILL_WIDTH = 64;

// React Navigation pads each tab by this much and has no option to change
// it. The bar is too short for that, so the icon and label take it back.
const TAB_PADDING = 5;
const LABEL_SIZE = 12;
// Under each tab, inside the bar, and the line on top of it.
const BAR_PADDING = 10;
const BAR_LINE = 1;
// Every tab is at least this tall to touch, also on a short screen.
const MIN_TOUCH = 48;
// Nunito's line is this much taller than its size.
const LABEL_LINE = 1.37;

/**
 * The bar's height. With a larger font in the phone's settings the label
 * grows, and the bar by the same amount: the pill above it keeps its room
 * instead of crossing the bar's top line.
 */
export const tabBarHeight = (fontScale: number) =>
  Math.max(heightPercentageToDP(8), MIN_TOUCH + BAR_PADDING + BAR_LINE) +
  RFValue(LABEL_SIZE) * LABEL_LINE * Math.max(0, fontScale - 1);

// The active tab gets a soft pill and a filled icon, so it differs by
// shape as well as by colour.
const tabIcon =
  (Icon: typeof HomeIcon) =>
  ({focused}: {focused: boolean}) =>
    (
      <View style={[styles.pill, focused && styles.pillActive]}>
        <Icon
          variant={focused ? 'Bold' : 'Linear'}
          size={RFValue(22)}
          color={focused ? theme.colors.primary : theme.colors.muted}
        />
      </View>
    );

const styles = StyleSheet.create({
  pill: {
    width: PILL_WIDTH,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: theme.colors.tint,
  },
});

/**
 * A tab for Reduce motion. React Navigation's own draws a grey circle that
 * grows and fades where the finger lands, and always gives it a colour. The
 * tab that was pressed is plain from the screen, which changes at once.
 */
export const StillTabButton = ({
  android_ripple: _ripple,
  pressColor: _pressColor,
  pressOpacity: _pressOpacity,
  hoverEffect: _hoverEffect,
  href: _href,
  ...rest
}: BottomTabBarButtonProps) => <Pressable {...(rest as PressableProps)} />;

export const AppStackRoutes = () => {
  const {fontScale} = useWindowDimensions();
  const {reduced} = useMotion();
  return (
    <Tab.Navigator
      screenOptions={() => ({
        headerShown: false,
        ...(reduced && {tabBarButton: StillTabButton}),
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.muted,
        tabBarLabelStyle: {
          fontSize: RFValue(LABEL_SIZE),
          fontFamily: theme.fonts.bold,
          paddingTop: 2,
          marginBottom: -TAB_PADDING,
        },
        // The icon takes the space the label leaves, whatever the bar's
        // height, so the pill always fits above it.
        tabBarIconStyle: {
          flex: 1,
          width: PILL_WIDTH,
          marginTop: -TAB_PADDING,
        },
        tabBarBadgeStyle: {
          backgroundColor: theme.colors.primary,
        },
        tabBarStyle: {
          height: tabBarHeight(fontScale),
          paddingBottom: BAR_PADDING,
          alignContent: 'center',
          alignItems: 'center',
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.line,
          borderTopWidth: BAR_LINE,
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
