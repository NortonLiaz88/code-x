import React, {ReactNode} from 'react';
import {ProfileProvider} from '../modules/Profile/hooks/use-profile';
import {AuthProvider} from '../modules/Auth/hooks/use-auth';

interface AppProviderProps {
  children: ReactNode;
}
function AppProvider({children}: AppProviderProps): JSX.Element {
  return (
    <AuthProvider>
      <ProfileProvider>{children}</ProfileProvider>
    </AuthProvider>
  );
}
export {AppProvider};
