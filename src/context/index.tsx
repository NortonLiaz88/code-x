import React, {ReactNode} from 'react';

interface AppProviderProps {
  children: ReactNode;
}
function AppProvider({children}: AppProviderProps): JSX.Element {
  return <>{children}</>;
}
export {AppProvider};
