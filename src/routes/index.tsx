import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {navigationRef} from '../utils/rootNavigation';

import {useAuthProvider} from '../modules/Auth/hooks/use-auth';
import {AppStackRoutes} from './app.routes';
import {AuthRoutes} from './auth.routes';

export const RoutesSystem: React.FC = () => {
  const {token} = useAuthProvider();
  return (
    <NavigationContainer ref={navigationRef}>
      {token ? <AppStackRoutes /> : <AuthRoutes />}
    </NavigationContainer>
  );
};
