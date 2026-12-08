/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React from 'react';
import {StatusBar, StyleSheet} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';

import {AppProvider} from './src/context';
import {RoutesSystem} from './src/routes';
import {DefaultTheme, PaperProvider} from 'react-native-paper';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import AppToast from './src/components/AppToast';
import {registerHaptics} from './src/services/feedback/haptics';
import {registerSound} from './src/services/feedback/sound';
import tokens from './src/styles/theme';

registerHaptics();
registerSound();

// Paper's colours come from the app tokens, so its checkboxes, switches and
// segmented buttons keep text above 4.5:1.
const paperTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: tokens.colors.primary,
    secondary: tokens.colors.tint,
    error: tokens.colors.danger,
    secondaryContainer: tokens.colors.tint,
    onSecondaryContainer: tokens.colors.primary,
    onSurface: tokens.colors.ink,
    outline: tokens.colors.brand,
  },
};

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={paperTheme}>
        <StatusBar animated={true} barStyle="light-content" />
        <AppProvider>
          {/* The app draws edge to edge (Android 15+ enforces it), so the top
              inset is padded here and painted primary green behind the status bar.
              The bottom inset is left to the tab bar, which pads itself. */}
          <SafeAreaView
            edges={['top', 'left', 'right']}
            style={styles.safeArea}>
            <GestureHandlerRootView style={styles.fill}>
              <RoutesSystem />
            </GestureHandlerRootView>
          </SafeAreaView>
          <AppToast />
        </AppProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: tokens.colors.primary,
  },
  fill: {
    flex: 1,
  },
});

export default App;
