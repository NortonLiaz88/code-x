import {createContext, useContext} from 'react';
import React from 'react';
import {yupResolver} from '@hookform/resolvers/yup';
import * as yup from 'yup';

import {ProfileResponseDTO} from '../../../models/profile';
import api from '../../../services/api';
import {FieldErrors, Control, useForm} from 'react-hook-form';
import {IEditAccount} from '../../../models/account';

interface AccountProviderProps {
  children: React.ReactNode;
}

interface AccountContextData {
  profile: ProfileResponseDTO | null;
  loading: boolean;

  fetchProfile: () => Promise<void>;
  handleEditAccount: () => Promise<void>;

  errors: FieldErrors<IEditAccount>;
  control: Control<IEditAccount, any>;
  isValid: boolean;
}

export const AccountContext = createContext<AccountContextData | null>(null);

const AccountProvider: React.FC<AccountProviderProps> = ({children}) => {
  const [profile, setProfile] = React.useState<ProfileResponseDTO | null>(null);
  const [loading, setLoading] = React.useState(false);

  const schema = yup.object().shape({
    username: yup
      .string()
      .required('Esse campo é obrigatório')
      .min(6, 'O username deve ter pelo menos 6 caracteres')
      .max(32, 'O username deve ter até 6 caracteres'),
    email: yup
      .string()
      .email('Email inválido.')
      .required('Esse campo é obrigatório'),
    password: yup
      .string()
      .min(6, 'A senha deve ter pelo menos 6 caracteres')
      .max(32, 'A senha deve ter até trinta e dois caracteres')
      .required('Esse campo é obrigatório'),
    passwordConfirmation: yup
      .string()
      .min(6, 'A senha deve ter pelo menos 6 caracteres')
      .max(32, 'A senha deve ter até trinta e dois caracteres')
      .required('Esse campo é obrigatório'),

    soundEffects: yup.boolean().default(true).required(),
    hapticFeedback: yup.boolean().default(true).required(),
    animations: yup.boolean().default(true).required(),
    notifications: yup.boolean().default(true).required(),
  });

  const {
    control,
    setError,
    getValues,
    formState: {errors, isValid},
    reset,
  } = useForm<IEditAccount>({
    resolver: yupResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    criteriaMode: 'all',
  });

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get('/profile/me');
      console.log('Profile', response.data);
      setProfile(response.data);
      reset({
        email: response.data.email,
        username: response.data.username,
        soundEffects: response.data?.userPreference?.soundEffects,
        hapticFeedback: response.data?.userPreference?.vibration,
        animations: response.data?.userPreference?.chatAnimation,
        notifications: response.data?.userPreference?.notification,
      });
    } catch (error) {
      console.log('Error fetching profile', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditAccount = async () => {
    try {
      setLoading(true);
      const data = getValues();
      console.log('DATA', data);
      delete data.passwordConfirmation;
      const response = await api.put('/profile/user-preference', data);
      console.log('RESPONSE', response);
    } catch (error) {
      console.log('Error editing account', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AccountContext.Provider
      value={{
        fetchProfile,
        handleEditAccount,
        profile,
        loading,

        errors,
        control,
        isValid,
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
