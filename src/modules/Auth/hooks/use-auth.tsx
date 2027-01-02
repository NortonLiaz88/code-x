import React, {
  createContext,
  useState,
  useContext,
  ReactNode,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import createAuthRefreshInterceptor from 'axios-auth-refresh';
import {showToast} from '../../../utils/toast';
import jwtDecode from 'jwt-decode';
import {
  API_KEY,
  TEST_LOGIN_EMAIL,
  TEST_LOGIN_PASSWORD,
} from 'react-native-dotenv';
import {FieldErrors, Control, useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import * as yup from 'yup';

import {HAS_REAL_DATA} from '../../../config/environment';
import {api} from '../../../services/api';
import {authService} from '../service/auth-service';
import {refreshSession, SessionExpired} from '../service/refresh-service';
import {
  clearSession,
  loadSession,
  removeLegacyCredentials,
  saveSession,
  StoredSession,
} from '../service/session-store';
import {ConnectionError} from '../../../models/connection-error';
import {BaseFormError} from '../../../models/base-form-error';
import {JwtDecodedToken} from '../models/jwt-token';
import {ILogin, ILoginForm} from '../models/login-form';
import {t} from '../../../i18n';
import {forgetSwitches} from '../../../services/monitoring';
import {draftsBelongTo, forgetDrafts} from '../../ProblemReport/utils/draft';

// A test account for staging, to open the app without typing a login. Set
// both in .env.development or .env.staging only; a build without them has no
// test login, and neither have beta and prod.
export const TEST_LOGIN_AVAILABLE =
  !HAS_REAL_DATA && !!TEST_LOGIN_EMAIL && !!TEST_LOGIN_PASSWORD;

interface AuthProviderProps {
  children: ReactNode;
}

interface AuthContextData {
  user: any | null;
  token: string | null;
  onPressLogin: () => void;
  loginAsTestUser: () => void;
  /** Signs in without the login form, e.g. right after sign-up. */
  signInWith: (credentials: ILogin) => Promise<boolean>;
  /** Signs in with tokens the API already gave, e.g. after Google. */
  signInWithSession: (session: StoredSession) => Promise<void>;
  setToken: (value: string) => void;
  setUser: (user: any | null) => void;
  logout: () => Promise<void>;
  /** True while the saved session is being restored at launch. */
  restoring: boolean;

  //Form
  errors: FieldErrors<ILogin>;
  control: Control<ILogin, any>;
  isValid: boolean;
  loading: boolean;
}

export const AuthContext = createContext<AuthContextData>(
  {} as AuthContextData,
);

const AuthProvider: React.FC<AuthProviderProps> = ({children}) => {
  const [user, setUser] = useState<any | null>(null);
  const [, setProfile] = useState<any>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(true);
  // The refresh token lives here and in secure storage, never in state.
  const refreshToken = useRef<string | null>(null);

  const schema = yup.object().shape({
    email: yup
      .string()
      .email(t('validation.invalidEmail'))
      .required(t('validation.required')),
    password: yup
      .string()
      .min(6, t('validation.passwordMin'))
      .max(32, t('validation.passwordMax'))
      .required(t('validation.required')),
  });

  const {
    control,
    setError,
    reset,
    getValues,
    formState: {errors, isValid},
  } = useForm<ILogin>({
    resolver: yupResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    criteriaMode: 'all',
  });

  /** Signs in with a token pair and keeps it for the next launch. */
  const startSession = useCallback(async (session: StoredSession) => {
    refreshToken.current = session.refreshToken;
    api.defaults.headers.common.Authorization = `Bearer ${session.token}`;
    api.defaults.headers.common['x-api-key'] = API_KEY;
    setToken(session.token);
    await saveSession(session);
  }, []);

  const endSession = useCallback(async () => {
    refreshToken.current = null;
    delete api.defaults.headers.common.Authorization;
    setToken(null);
    setUser(null);
    await clearSession();
    // Signed out, deleted or expired: the next person on this phone starts
    // with crash reports, usage data and notices off.
    await forgetSwitches().catch(() => undefined);
  }, []);

  const signIn = async (
    credentials: ILogin,
    fromForm: boolean,
  ): Promise<boolean> => {
    try {
      setLoading(true);
      const session = await authService(credentials);
      decodeToken(session.token);
      await startSession(session);
      if (fromForm) {
        reset({});
      }
      return true;
    } catch (err) {
      // The toast's title is always Portuguese: the errors' own names
      // ('Form error', 'Network Error') are for the code, not for people.
      let message = t('common.serverError');
      let title = t('common.error');
      if (err instanceof BaseFormError) {
        const httpError = err.code;
        if ([400, 422, 429].includes(httpError)) {
          message = err.message;
          title = t('login.failedTitle');

          err.fields.forEach(key => {
            setError(key.field as keyof ILoginForm, {
              message: key.message,
              type: 'custom',
            });
          });
        }
      } else if (err instanceof ConnectionError) {
        message = err.message;
        title = t('common.noConnection');
      }
      showToast({
        type: 'error',
        title,
        message,
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const onPressLogin = () => signIn(getValues(), true);

  const signInWith = (credentials: ILogin) => signIn(credentials, false);

  const loginAsTestUser = () => {
    if (TEST_LOGIN_EMAIL && TEST_LOGIN_PASSWORD) {
      signIn({email: TEST_LOGIN_EMAIL, password: TEST_LOGIN_PASSWORD}, false);
    }
  };

  const decodeToken = useCallback(async (encodedToken: string) => {
    const decodedToken = jwtDecode<JwtDecodedToken>(encodedToken);
    draftsBelongTo(decodedToken?.payload?.id);
    setProfile({
      userId: decodedToken?.payload?.id,
      email: decodedToken?.payload?.email,
      name: decodedToken?.payload?.name,
      lastName: decodedToken?.payload?.lastName,
      workStage: decodedToken?.payload?.workStage,
    });
  }, []);

  const signInWithSession = useCallback(
    async ({token: access, refreshToken: refresh}: StoredSession) => {
      decodeToken(access);
      await startSession({token: access, refreshToken: refresh});
    },
    [decodeToken, startSession],
  );

  // The student's own choice, or the account was deleted: what they were
  // writing in "Relatar um problema" goes too. A session the API ended
  // keeps it: the same student signs in again and finds it.
  const logout = useCallback(async () => {
    forgetDrafts();
    await endSession();
  }, [endSession]);

  // The API ended it: the password changed on another phone, or the last
  // sign-in was long ago. The sign-in screen must not come up unexplained.
  const sessionEnded = useCallback(async () => {
    await endSession();
    showToast({
      type: 'error',
      title: t('login.sessionEndedTitle'),
      message: t('login.sessionEnded'),
    });
  }, [endSession]);

  // At launch: drop what older builds stored, then sign back in with the
  // saved session. Offline, the saved token is used as is; the API refreshes
  // it on the first 401 once the phone is back online.
  useEffect(() => {
    const restore = async () => {
      await removeLegacyCredentials().catch(() => undefined);
      const saved = await loadSession();
      if (!saved) {
        return;
      }
      try {
        await startSession(await refreshSession(saved.refreshToken));
      } catch (err) {
        if (err instanceof SessionExpired) {
          await sessionEnded();
        } else {
          await startSession(saved);
        }
      }
    };
    restore().finally(() => setRestoring(false));
  }, [startSession, sessionEnded]);

  // An expired access token gets refreshed once and the request retried.
  useEffect(() => {
    const interceptor = createAuthRefreshInterceptor(api, async failed => {
      if (!refreshToken.current) {
        throw failed;
      }
      try {
        const session = await refreshSession(refreshToken.current);
        await startSession(session);
        failed.response.config.headers.Authorization = `Bearer ${session.token}`;
      } catch (err) {
        if (err instanceof SessionExpired) {
          await sessionEnded();
        }
        throw err;
      }
    });
    return () => api.interceptors.response.eject(interceptor);
  }, [startSession, sessionEnded]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        setUser,
        logout,
        restoring,
        setToken,
        onPressLogin,
        loginAsTestUser,
        signInWith,
        signInWithSession,
        //Form
        control,
        errors,
        isValid,
      }}>
      {children}
    </AuthContext.Provider>
  );
};

function useAuthProvider(): AuthContextData {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthProvider must be used within an AuthProvider');
  }
  return context;
}

export {AuthProvider, useAuthProvider};
