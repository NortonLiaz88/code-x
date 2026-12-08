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

registerHaptics();
registerSound();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#60B761',
    secondary: '#E6FFEF',
    error: '#F75555',
    secondaryContainer: '#60B761',
    onSecondaryContainer: '#fafafa',
    text: '#E6FFEF',
    onSurface: '#60B761',
    outline: '#60B761',
  },
};

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <StatusBar animated={true} barStyle="light-content" />
        <AppProvider>
          {/* The app draws edge to edge (Android 15+ enforces it), so the top
              inset is padded here and painted green behind the status bar.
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
    backgroundColor: '#60B761',
  },
  fill: {
    flex: 1,
  },
});

export default App;
