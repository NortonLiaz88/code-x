import React, {
  createContext,
  useState,
  useContext,
  ReactNode,
  useEffect,
  useCallback,
} from 'react';
import createAuthRefreshInterceptor from 'axios-auth-refresh';
import Toast from 'react-native-toast-message';
import jwtDecode from 'jwt-decode';
import {API_KEY} from 'react-native-dotenv';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {FieldErrors, Control, useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import * as yup from 'yup';

import {api} from '../../../services/api';
import {ILogin} from '../../Profile/models/login-form';
import {authService} from '../service/auth-service';
import {ConnectionError} from '../../../models/connection-error';
import {BaseFormError} from '../../../models/base-form-error';
import {JwtDecodedToken} from '../models/jwt-token';
import {ILoginForm} from '../models/login-form';

interface AuthProviderProps {
  children: ReactNode;
}

interface AuthContextData {
  user: any | null;
  token: string | null;
  onPressLogin: () => void;
  setToken: (value: string) => void;
  setUser: (user: any | null) => void;
  logout: () => void;

  //Form
  errors: FieldErrors<ILogin>;
  control: Control<ILogin, any>;
  isValid: boolean;
}

export const AuthContext = createContext<AuthContextData>(
  {} as AuthContextData,
);

const AuthProvider: React.FC<AuthProviderProps> = ({children}) => {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [token, setToken] = useState<string | null>(null);
  const [saveProfile, setSaveProfile] = useState(false);
  const [savedProfile, setSavedProfile] = useState<boolean>(false);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const schema = yup.object().shape({
    email: yup
      .string()
      .email('Email inválido.')
      .required('Esse campo é obrigatório'),
    password: yup
      .string()
      .min(6, 'A senha deve ter pelo menos 6 caracteres')
      .max(32, 'A senha deve ter até trinta e dois caracteres')
      .required('Esse campo é obrigatório'),
  });

  const saveCredentials = async (email: string, password: string) => {
    await AsyncStorage.setItem('@codeX:userEmail', email);
    await AsyncStorage.setItem('@codeX:userPassword', password);
    await AsyncStorage.setItem('@codeX:saveLogin', 'true');
  };

  const loadCredentials = async () => {
    const saveLogin = await AsyncStorage.getItem('@apolo:saveLogin');
    console.log('LOAD CREDENTIALS', saveLogin);
    if (saveLogin === 'true') {
      setSaveProfile(true);
      reset({
        email: (await AsyncStorage.getItem('@apolo:userEmail')) as string,
        password: (await AsyncStorage.getItem('@apolo:userPassword')) as string,
      });
      setSavedProfile(true);
    }
  };

  const flushCredentials = async () => {
    await AsyncStorage.removeItem('@apolo:userEmail');
    await AsyncStorage.removeItem('@apolo:userPassword');
    await AsyncStorage.removeItem('@apolo:saveLogin');
    reset({});
  };

  const {
    control,
    setError,
    clearErrors,
    handleSubmit,
    reset,
    getValues,
    formState: {errors, isValid},
  } = useForm<ILogin>({
    resolver: yupResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    criteriaMode: 'all',
  });

  const getTokenData = async () => {
    try {
      const idToken = await AsyncStorage.getItem('ID_TOKEN');
      const refresh = await AsyncStorage.getItem('REFRESH_TOKEN');
      const username = await AsyncStorage.getItem('USERNAME');

      if (idToken !== null && refresh !== null && username !== null) {
        setToken(idToken);
        setRefreshToken(refresh);
        api.defaults.headers.common.Authorization = `Bearer ${idToken}`;
        api.defaults.headers.common['x-api-key'] = API_KEY;
      }
    } catch (e) {
      console.log('LOADING TOKEN ERROR', e);
      // error reading value
    }
  };

  const onPressLogin = async () => {
    try {
      setLoading(true);
      const {token: apiToken} = await authService(getValues());
      api.defaults.headers.Authorization = `Bearer ${apiToken}`;

      console.log('TOKEN', JSON.stringify(apiToken));
      decodeToken(apiToken);
      await updateToken(apiToken);
      console.log('SAVE PROFILE', saveProfile);
      if (saveProfile) {
        await saveCredentials(getValues().email, getValues().password);
      } else {
        reset({});
        await flushCredentials();
      }
    } catch (err) {
      let message = '';
      let code = '';
      if (err instanceof BaseFormError) {
        const httpError = err.code;
        console.log('Code', err.code);
        if (httpError === 422 || httpError === 400) {
          message = err.message;
          code = err.name;

          console.log('CREDENTIALS', message, code);
          err.fields.forEach(key => {
            setError(key.field as keyof ILoginForm, {
              message: key.message,
              type: 'custom',
            });
          });
        }
      } else if (err instanceof ConnectionError) {
        console.log('Connection Error', err);
        message = err.message;
        code = err.name;
      }
      Toast.show({
        type: 'customError',
        visibilityTime: 3500,
        text1: code,
        text2: message,
        autoHide: true,
      });
    } finally {
      setLoading(false);
    }
    // });
  };

  const updateToken = useCallback(async (updatedToken: string) => {
    console.log('Update Token', updatedToken);
    setToken(updatedToken?.toString());
    await AsyncStorage.setItem('@apolo:token', updatedToken);
  }, []);

  const decodeToken = useCallback(async (encodedToken: string) => {
    const decodedToken = jwtDecode<JwtDecodedToken>(encodedToken);
    setProfile({
      userId: decodedToken?.payload?.id,
      email: decodedToken?.payload?.email,
      name: decodedToken?.payload?.name,
      lastName: decodedToken?.payload?.lastName,
      workStage: decodedToken?.payload?.workStage,
    });
    console.log(decodedToken.payload);
  }, []);

  const logout = () => {
    // Aqui você limpa os dados do usuário e faz o logout
    setUser(null);
  };

  const handleRefreshToken = async (): Promise<any | undefined> => {
    // try {
    //   const newRefreshToken = new CognitoRefreshToken({
    //     RefreshToken: refreshToken,
    //   });
    //   user?.refreshSession(newRefreshToken, async (err, session) => {
    //     if (err) {
    //       setToken('');
    //       setRefreshToken('');
    //       AsyncStorage.removeItem('ID_TOKEN');
    //       AsyncStorage.removeItem('REFRESH_TOKEN');
    //     } else {
    //       const idToken = session.getIdToken().getJwtToken();
    //       const sessionToken = session.getRefreshToken().getToken();
    //       setToken(idToken);
    //       setRefreshToken(sessionToken);
    //       api.defaults.headers.common.Authorization = `Bearer ${idToken}`;
    //       await AsyncStorage.setItem('ID_TOKEN', idToken);
    //       await AsyncStorage.setItem('REFRESH_TOKEN', sessionToken);
    //       console.log('ID Token', idToken);
    //       console.log('New Refresh Token', sessionToken);
    //     }
    //   });
    //   console.log('Token refreshed successfully.');
    //   return newRefreshToken.getToken();
    // } catch (e) {
    //   console.error('An error occurred during token refresh:', e);
    //   return undefined;
    // }
  };

  useEffect(() => {
    getTokenData();
  }, []);

  createAuthRefreshInterceptor(api, handleRefreshToken);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        setUser,
        logout,
        setToken,
        onPressLogin,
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
