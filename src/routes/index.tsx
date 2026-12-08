import React from 'react';
import {View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {navigationRef} from '../utils/rootNavigation';

import {useAuthProvider} from '../modules/Auth/hooks/use-auth';
import {AppStackRoutes} from './app.routes';
import {AuthRoutes} from './auth.routes';
import {linking} from './linking';

export const RoutesSystem: React.FC = () => {
  const {token, restoring} = useAuthProvider();

  // Wait for the saved session, so a signed-in student never sees the
  // login. The start-up splash covers this blank screen meanwhile.
  if (restoring) {
    return <View style={styles.loading} />;
  }

  return (
    <NavigationContainer ref={navigationRef} linking={linking}>
      {token ? <AppStackRoutes /> : <AuthRoutes />}
    </NavigationContainer>
  );
};

const styles = {
  loading: {flex: 1},
} as const;
