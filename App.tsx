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

function App(): React.JSX.Element {
  return (
    <AppProvider>
      <SafeAreaView style={{flex: 1}}>
        <RoutesSystem />
      </SafeAreaView>
    </AppProvider>
  );
}

export default App;
