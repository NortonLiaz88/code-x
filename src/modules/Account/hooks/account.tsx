import {createContext, useContext} from 'react';
import React from 'react';
import {yupResolver} from '@hookform/resolvers/yup';
import * as yup from 'yup';

import {ProfileResponseDTO} from '../../../models/profile';
import api from '../../../services/api';
import {FieldErrors, Control, useForm} from 'react-hook-form';
import {IEditAccount} from '../../../models/account';
import {t} from '../../../i18n';
import {setAnimationsPreference} from '../../../hooks/useMotion';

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
      .required(t('validation.required'))
      .min(3, t('validation.usernameMin'))
      .max(32, t('validation.usernameMax')),
    email: yup
      .string()
      .email(t('validation.invalidEmail'))
      .required(t('validation.required')),
    password: yup
      .string()
      .min(6, t('validation.passwordMin'))
      .max(32, t('validation.passwordMax'))
      .required(t('validation.required')),
    passwordConfirmation: yup
      .string()
      .min(6, t('validation.passwordMin'))
      .max(32, t('validation.passwordMax'))
      .required(t('validation.required')),

    soundEffects: yup.boolean().default(true).required(),
    hapticFeedback: yup.boolean().default(true).required(),
    animations: yup.boolean().default(true).required(),
    notifications: yup.boolean().default(true).required(),
  });

  const {
    control,
    getValues,
    formState: {errors, isValid},
    reset,
  } = useForm<IEditAccount>({
    resolver: yupResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    criteriaMode: 'all',
  });

  // Stable, so screens can list it as an effect dependency.
  const fetchProfile = React.useCallback(async () => {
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
      setAnimationsPreference(response.data?.userPreference?.chatAnimation);
    } catch (error) {
      console.log('Error fetching profile', error);
    } finally {
      setLoading(false);
    }
  }, [reset]);

  const handleEditAccount = async () => {
    try {
      setLoading(true);
      const {passwordConfirmation: _, ...data} = getValues();
      console.log('DATA', data);
      const response = await api.put('/profile/user-preference', data);
      console.log('RESPONSE', response);
      setAnimationsPreference(data.animations);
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
