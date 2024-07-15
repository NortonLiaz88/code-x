/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React from 'react';
import {SafeAreaView} from 'react-native';

import {AppProvider} from './src/context';
import {RoutesSystem} from './src/routes';
import {DefaultTheme, PaperProvider} from 'react-native-paper';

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
    <PaperProvider theme={theme}>
      <AppProvider>
        <SafeAreaView style={{flex: 1}}>
          <RoutesSystem />
        </SafeAreaView>
      </AppProvider>
    </PaperProvider>
  );
}

export default App;
