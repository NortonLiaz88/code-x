import React, {
  createContext,
  useState,
  useContext,
  ReactNode,
  useEffect,
} from 'react';
import createAuthRefreshInterceptor from 'axios-auth-refresh';

import {API_KEY} from 'react-native-dotenv';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {FieldErrors, Control, useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import * as yup from 'yup';

import {api} from '../../../services/api';
import {ILogin} from '../../Profile/models/login-form';

interface AuthProviderProps {
  children: ReactNode;
}

interface AuthContextData {
  user: any | null;
  token: string | null;
  onPressLogin: (values: any) => void;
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
  const [token, setToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);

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

  const {
    control,
    setError,
    clearErrors,
    handleSubmit,
    reset,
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

  const onPressLogin = (values: any) => {
    // const user = new CognitoUser({
    //   Username: values.username,
    //   Pool: cognitoPool,
    // });
    // setUser(user);
    // const authDetails = new AuthenticationDetails({
    //   Username: values.username,
    //   Password: values.password,
    // });
    // user.authenticateUser(authDetails, {
    //   onSuccess: async (res: any) => {
    //     console.log('RESPONSE', JSON.stringify(res));
    //     const apiRefreshToken = res?.refreshToken?.token;
    //     setRefreshToken(apiRefreshToken);
    //     const idToken = res?.getIdToken().getJwtToken();
    //     console.log('ID TOKEN ==>', idToken);
    //     setToken(idToken);
    //     api.defaults.headers.common.Authorization = `Bearer ${idToken}`;
    //     api.defaults.headers.common['x-api-key'] = API_KEY;
    //     await AsyncStorage.setItem('ID_TOKEN', idToken);
    //     await AsyncStorage.setItem('REFRESH_TOKEN', apiRefreshToken);
    //     await AsyncStorage.setItem('USERNAME', user.getUsername());
    //   },
    //   onFailure: err => {
    //     console.log('ERROR', err);
    //     switch (err.name) {
    //       case 'UserNotConfirmedException':
    //         return Alert.alert('General.Error', 'Auth.UserNotConfirmed');
    //       case 'NotAuthorizedException':
    //         return Alert.alert('General.Error', 'Auth.IncorrectCredentials');
    //       default:
    //         return Alert.alert('General.Error', 'General.SomethingWentWrong');
    //     }
    //   },
    // });
  };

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
