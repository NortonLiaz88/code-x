import {createContext, useContext} from 'react';

import React from 'react';

interface HomeProviderProps {
  children: React.ReactNode;
}

interface HomeContextData {}

export const HomeContext = createContext<HomeContextData | null>(null);

const HomeProvider: React.FC<HomeProviderProps> = ({children}) => {
  return <HomeContext.Provider value={{}}>{children}</HomeContext.Provider>;
};

function useHome(): HomeContextData {
  const context = useContext(HomeContext);
  if (!context) {
    throw new Error('useHome must be used within an AudioProvider');
  }
  return context;
}

export {HomeProvider, useHome};
