import React, {ReactNode} from 'react';
import {ProfileProvider} from '../modules/Profile/hooks/use-profile';
import {AuthProvider} from '../modules/Auth/hooks/use-auth';
import {ChatProvider} from '../modules/Chat/hooks/useMessage';

interface AppProviderProps {
  children: ReactNode;
}
function AppProvider({children}: AppProviderProps): JSX.Element {
  return (
    <AuthProvider>
      <ProfileProvider>
        <ChatProvider>{children}</ChatProvider>
      </ProfileProvider>
    </AuthProvider>
  );
}
export {AppProvider};
