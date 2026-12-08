import {createContext, useContext} from 'react';
import React from 'react';
import {yupResolver} from '@hookform/resolvers/yup';
import * as yup from 'yup';

import {ProfileResponseDTO} from '../../../models/profile';
import api from '../../../services/api';
import {FieldErrors, Control, useForm} from 'react-hook-form';
import {IEditAccount} from '../../../models/account';
import {t} from '../../../i18n';
import Toast from 'react-native-toast-message';
import {BaseFormError} from '../../../models/base-form-error';
import {ConnectionError} from '../../../models/connection-error';
import {saveAccount} from '../service/account-service';

// An empty password field means "keep the current password".
const emptyToUndefined = (value?: string) => value || undefined;
import {setAnimationsPreference} from '../../../hooks/useMotion';
import {setFeedbackPreferences} from '../../../hooks/useFeedback';

interface AccountProviderProps {
  children: React.ReactNode;
}

interface AccountContextData {
  profile: ProfileResponseDTO | null;
  loading: boolean;

  fetchProfile: () => Promise<void>;
  /** Saves the form; false when something needs fixing first. */
  handleEditAccount: () => Promise<boolean>;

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
    // The password block is optional: fill it only to change the password.
    newPassword: yup
      .string()
      .transform(emptyToUndefined)
      .min(6, t('validation.passwordMin'))
      .max(32, t('validation.passwordMax'))
      .matches(/[0-9]/, t('validation.passwordNumber')),
    currentPassword: yup
      .string()
      .when('newPassword', {
        is: (value?: string) => !!value,
        then: rule => rule.required(t('validation.required')),
      }),
    passwordConfirmation: yup
      .string()
      .when('newPassword', {
        is: (value?: string) => !!value,
        then: rule =>
          rule
            .required(t('validation.repeatPassword'))
            .oneOf([yup.ref('newPassword')], t('validation.passwordsDiffer')),
      }),

    soundEffects: yup.boolean().default(true).required(),
    hapticFeedback: yup.boolean().default(true).required(),
    animations: yup.boolean().default(true).required(),
    notifications: yup.boolean().default(true).required(),
  });

  const {
    control,
    handleSubmit,
    setError,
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
      setProfile(response.data);
      reset({
        email: response.data.email,
        username: response.data.username,
        soundEffects: response.data?.userPreference?.soundEffects,
        hapticFeedback: response.data?.userPreference?.vibration,
        animations: response.data?.userPreference?.chatAnimation,
        notifications: response.data?.userPreference?.notification,
        currentPassword: '',
        newPassword: '',
        passwordConfirmation: '',
      });
      setAnimationsPreference(response.data?.userPreference?.chatAnimation);
      setFeedbackPreferences({
        soundEffects: response.data?.userPreference?.soundEffects,
        hapticFeedback: response.data?.userPreference?.vibration,
      });
    } catch (error) {
      console.log('Error fetching profile', error);
    } finally {
      setLoading(false);
    }
  }, [reset]);

  const handleEditAccount = () =>
    new Promise<boolean>(resolve => {
      handleSubmit(
        async form => {
          setLoading(true);
          try {
            await saveAccount(form);
            setAnimationsPreference(form.animations);
            setFeedbackPreferences(form);
            Toast.show({
              type: 'customSuccess',
              text1: t('account.saved'),
              visibilityTime: 2500,
            });
            resolve(true);
          } catch (err) {
            if (err instanceof BaseFormError && err.fields.length) {
              err.fields.forEach(({field, message}) =>
                setError(field as keyof IEditAccount, {
                  type: 'server',
                  message,
                }),
              );
            } else {
              Toast.show({
                type: 'customError',
                text1:
                  err instanceof ConnectionError
                    ? t('common.noConnection')
                    : t('common.error'),
                text2: t('account.saveFailed'),
                visibilityTime: 3500,
              });
            }
            resolve(false);
          } finally {
            setLoading(false);
          }
        },
        () => resolve(false),
      )();
    });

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
