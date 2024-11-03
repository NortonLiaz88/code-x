import {createContext, useContext} from 'react';

import React from 'react';
import {ProfileResponseDTO} from '../../../models/profile';
import api from '../../../services/api';

interface AccountProviderProps {
  children: React.ReactNode;
}

interface AccountContextData {
  profile: ProfileResponseDTO | null;
  loading: boolean;
  fetchProfile: () => Promise<void>;
}

export const AccountContext = createContext<AccountContextData | null>(null);

const AccountProvider: React.FC<AccountProviderProps> = ({children}) => {
  const [profile, setProfile] = React.useState<ProfileResponseDTO | null>(null);
  const [loading, setLoading] = React.useState(false);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get('/profile/me');
      console.log('Profile', response.data);
      setProfile(response.data);
    } catch (error) {
      console.log('Error fetching profile', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AccountContext.Provider
      value={{
        fetchProfile,
        profile,
        loading,
      }}>
      {children}
    </AccountContext.Provider>
  );
};

function useAccount(): AccountContextData {
  const context = useContext(AccountContext);
  if (!context) {
    throw new Error('useHome must be used within an AccountProvider');
  }
  return context;
}

export {AccountProvider, useAccount};
