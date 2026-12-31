import {createContext, useContext} from 'react';
import React from 'react';
import {yupResolver} from '@hookform/resolvers/yup';
import * as yup from 'yup';

import {ProfileResponseDTO} from '../../../models/profile';
import api from '../../../services/api';
import {FieldErrors, Control, useForm} from 'react-hook-form';
import {IEditAccount} from '../../../models/account';
import {t} from '../../../i18n';
import {showToast} from '../../../utils/toast';
import {BaseFormError} from '../../../models/base-form-error';
import {ConnectionError} from '../../../models/connection-error';
import {
  AccountSwitch,
  saveAccount,
  saveSwitch,
} from '../service/account-service';

// An empty password field means "keep the current password".
const emptyToUndefined = (value?: string) => value || undefined;
import {setAnimationsPreference} from '../../../hooks/useMotion';
import {setFeedbackPreferences} from '../../../hooks/useFeedback';

interface AccountProviderProps {
  children: React.ReactNode;
}

/** How the last load of the profile went. */
export type ProfileStatus = 'idle' | 'loading' | 'ready' | 'failed';

interface AccountContextData {
  /**
   * The last profile that loaded. It stays while a refresh runs or
   * fails, so `profileStatus` can be `failed` with a profile still here.
   */
  profile: ProfileResponseDTO | null;
  profileStatus: ProfileStatus;
  loading: boolean;

  fetchProfile: () => Promise<void>;
  /**
   * Loads the profile again and leaves the form as it is: for coming back
   * from a screen that changed the account, with something half typed.
   */
  refreshProfile: () => Promise<void>;
  /** Saves the form; false when something needs fixing first. */
  handleEditAccount: () => Promise<boolean>;
  /**
   * Flips a switch and saves it right away. A failed save flips it back
   * and says so.
   */
  toggleSwitch: (name: AccountSwitch, value: boolean) => Promise<void>;

  errors: FieldErrors<IEditAccount>;
  control: Control<IEditAccount, any>;
  isValid: boolean;
}

export const AccountContext = createContext<AccountContextData | null>(null);

const AccountProvider: React.FC<AccountProviderProps> = ({children}) => {
  const [profile, setProfile] = React.useState<ProfileResponseDTO | null>(null);
  const [profileStatus, setProfileStatus] =
    React.useState<ProfileStatus>('idle');
  const [loading, setLoading] = React.useState(false);

  const schema = yup.object().shape({
    username: yup
      .string()
      .required(t('validation.required'))
      .min(3, t('validation.usernameMin'))
      .max(32, t('validation.usernameMax')),
    // The password block is optional: fill it only to change the password.
    newPassword: yup
      .string()
      .transform(emptyToUndefined)
      .min(6, t('validation.passwordMin'))
      .max(32, t('validation.passwordMax'))
      .matches(/[0-9]/, t('validation.passwordNumber')),
    currentPassword: yup.string().when('newPassword', {
      is: (value?: string) => !!value,
      then: rule => rule.required(t('validation.required')),
    }),
    passwordConfirmation: yup.string().when('newPassword', {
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
    setValue,
    formState: {errors, isValid},
    reset,
  } = useForm<IEditAccount>({
    resolver: yupResolver(schema),
    mode: 'onChange',
    shouldFocusError: false,
    reValidateMode: 'onChange',
    criteriaMode: 'all',
  });

  // The switches as the server last saved them, to flip back to.
  const confirmed = React.useRef<Record<AccountSwitch, boolean>>({
    soundEffects: true,
    hapticFeedback: true,
    animations: true,
  });
  // Saves of one switch go out one after another, so the server ends up
  // with the last tap and `confirmed` knows what it holds.
  const saves = React.useRef<Record<AccountSwitch, Promise<void>>>({
    soundEffects: Promise.resolve(),
    hapticFeedback: Promise.resolve(),
    animations: Promise.resolve(),
  });
  // The latest tap on each switch; an older save must not undo it.
  const taps = React.useRef<Record<AccountSwitch, number>>({
    soundEffects: 0,
    hapticFeedback: 0,
    animations: 0,
  });

  // Stable, so screens can list it as an effect dependency.
  const fetchProfile = React.useCallback(async () => {
    try {
      setLoading(true);
      setProfileStatus('loading');
      const response = await api.get('/profile/me');
      setProfile(response.data);
      setProfileStatus('ready');
      reset({
        username: response.data.username,
        soundEffects: response.data?.userPreference?.soundEffects,
        hapticFeedback: response.data?.userPreference?.vibration,
        animations: response.data?.userPreference?.chatAnimation,
        notifications: response.data?.userPreference?.notification,
        currentPassword: '',
        newPassword: '',
        passwordConfirmation: '',
      });
      const preference = response.data?.userPreference;
      confirmed.current = {
        soundEffects:
          preference?.soundEffects ?? confirmed.current.soundEffects,
        hapticFeedback:
          preference?.vibration ?? confirmed.current.hapticFeedback,
        animations: preference?.chatAnimation ?? confirmed.current.animations,
      };
      setAnimationsPreference(response.data?.userPreference?.chatAnimation);
      setFeedbackPreferences({
        soundEffects: response.data?.userPreference?.soundEffects,
        hapticFeedback: response.data?.userPreference?.vibration,
      });
    } catch {
      setProfileStatus('failed');
    } finally {
      setLoading(false);
    }
  }, [reset]);

  // The form is not reset: what the student typed stays. A refresh that
  // fails leaves the profile there was.
  const refreshProfile = React.useCallback(async () => {
    try {
      const response = await api.get('/profile/me');
      setProfile(response.data);
      setProfileStatus('ready');
    } catch {
      // Nothing to say: the screen shows what it had.
    }
  }, []);

  const handleEditAccount = () =>
    new Promise<boolean>(resolve => {
      handleSubmit(
        async form => {
          setLoading(true);
          try {
            await saveAccount(form);
            setAnimationsPreference(form.animations);
            setFeedbackPreferences(form);
            confirmed.current = {
              soundEffects: form.soundEffects,
              hapticFeedback: form.hapticFeedback,
              animations: form.animations,
            };
            showToast({
              type: 'success',
              title: t('account.saved'),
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
              showToast({
                type: 'error',
                title:
                  err instanceof ConnectionError
                    ? t('common.noConnection')
                    : t('common.error'),
                message: t('account.saveFailed'),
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

  const toggleSwitch = async (name: AccountSwitch, value: boolean) => {
    const tap = ++taps.current[name];
    const apply = (on: boolean) => {
      setValue(name, on);
      if (name === 'animations') {
        setAnimationsPreference(on);
      } else {
        setFeedbackPreferences({[name]: on});
      }
    };

    // The switch and its effect change at once; the save follows.
    apply(value);
    const save = saves.current[name].then(() => saveSwitch(name, value));
    saves.current[name] = save.catch(() => {});
    try {
      await save;
      confirmed.current[name] = value;
    } catch (err) {
      // Only the latest tap flips back, to what the server last saved.
      if (tap !== taps.current[name]) {
        return;
      }
      apply(confirmed.current[name]);
      showToast({
        type: 'error',
        title:
          err instanceof ConnectionError
            ? t('common.noConnection')
            : t('common.error'),
        message: t('account.switchFailed'),
      });
    }
  };

  return (
    <AccountContext.Provider
      value={{
        fetchProfile,
        refreshProfile,
        handleEditAccount,
        toggleSwitch,
        profile,
        profileStatus,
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
