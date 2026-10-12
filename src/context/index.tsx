import React, {ReactNode} from 'react';
import {AuthProvider} from '../modules/Auth/hooks/use-auth';
import {ChatProvider} from '../modules/Chat/hooks/useMessage';
import {HomeProvider} from '../modules/Home/hooks/use-home';

interface AppProviderProps {
  children: ReactNode;
}
function AppProvider({children}: AppProviderProps): React.JSX.Element {
  return (
    <AuthProvider>
      <HomeProvider>
        <ChatProvider>{children}</ChatProvider>
      </HomeProvider>
    </AuthProvider>
  );
}
export {AppProvider};
