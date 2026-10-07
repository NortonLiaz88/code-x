import React, {ReactNode} from 'react';
import {ProfileProvider} from '../modules/Profile/hooks/use-profile';
import {AuthProvider} from '../modules/Auth/hooks/use-auth';
import {ChatProvider} from '../modules/Chat/hooks/useMessage';
import {HomeProvider} from '../modules/Home/hooks/use-home';

interface AppProviderProps {
  children: ReactNode;
}
function AppProvider({children}: AppProviderProps): JSX.Element {
  return (
    <AuthProvider>
      <ProfileProvider>
        <HomeProvider>
          <ChatProvider>{children}</ChatProvider>
        </HomeProvider>
      </ProfileProvider>
    </AuthProvider>
  );
}
export {AppProvider};
