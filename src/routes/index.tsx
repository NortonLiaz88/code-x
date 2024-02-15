import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {navigationRef} from '../utils/rootNavigation';

import {useAuthProvider} from '../modules/Auth/hooks/use-auth';
import {AppRoutes} from './app.routes';
import {AuthRoutes} from './auth.routes';

export const RoutesSystem: React.FC = () => {
  const {token} = useAuthProvider();
  return (
    <NavigationContainer ref={navigationRef}>
      {token ? <AppRoutes /> : <AuthRoutes />}
    </NavigationContainer>
  );
};
