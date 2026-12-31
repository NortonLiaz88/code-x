import React from 'react';
import renderer, {act} from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import {useController} from 'react-hook-form';
import {beforeEach, describe, expect, it, jest} from '@jest/globals';

import {
  AuthProvider,
  useAuthProvider,
} from '../src/modules/Auth/hooks/use-auth';
import {authService} from '../src/modules/Auth/service/auth-service';
import {
  refreshSession,
  SessionExpired,
} from '../src/modules/Auth/service/refresh-service';
import {
  loadSession,
  saveSession,
} from '../src/modules/Auth/service/session-store';
import api from '../src/services/api';
import {onToast, ToastMessage} from '../src/utils/toast';

jest.mock('../src/modules/Auth/service/auth-service');
jest.mock('../src/modules/Auth/service/refresh-service', () => ({
  ...(jest.requireActual(
    '../src/modules/Auth/service/refresh-service',
  ) as object),
  refreshSession: jest.fn(),
}));

const login = authService as jest.MockedFunction<typeof authService>;
const refresh = refreshSession as jest.MockedFunction<typeof refreshSession>;

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');
const jwt = (id: number) =>
  `${encode({alg: 'HS256'})}.${encode({payload: {id}})}.sig`;

let auth: ReturnType<typeof useAuthProvider>;
let fill: (email: string, password: string) => void;
const Probe = () => {
  auth = useAuthProvider();
  // Types into the login form, as the Login screen's inputs do.
  const email = useController({control: auth.control, name: 'email'});
  const password = useController({control: auth.control, name: 'password'});
  fill = (e, p) => {
    email.field.onChange(e);
    password.field.onChange(p);
  };
  return null;
};

const mount = async () => {
  await act(async () => {
    renderer.create(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
  });
};

describe('session', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    await Keychain.resetGenericPassword({service: 'codex.session'});
    delete api.defaults.headers.common.Authorization;
  });

  it('keeps the session in secure storage and never the password', async () => {
    login.mockResolvedValue({token: jwt(1), refreshToken: 'refresh-1'});
    await mount();

    await act(async () => {
      fill('aluno@codex.local', 'codex123');
    });
    await act(async () => {
      await auth.onPressLogin();
    });

    expect(login).toHaveBeenCalledWith({
      email: 'aluno@codex.local',
      password: 'codex123',
    });

    expect(await loadSession()).toEqual({
      token: jwt(1),
      refreshToken: 'refresh-1',
    });
    const stored = await AsyncStorage.getMany(await AsyncStorage.getAllKeys());
    expect(JSON.stringify(stored)).not.toContain('codex123');
  });

  it('signs back in at launch with a fresh token pair', async () => {
    await saveSession({token: jwt(1), refreshToken: 'refresh-1'});
    refresh.mockResolvedValue({token: jwt(2), refreshToken: 'refresh-2'});

    await mount();

    expect(refresh).toHaveBeenCalledWith('refresh-1');
    expect(auth.restoring).toBe(false);
    expect(auth.token).toBe(jwt(2));
    expect(api.defaults.headers.common.Authorization).toBe(`Bearer ${jwt(2)}`);
    expect((await loadSession())?.refreshToken).toBe('refresh-2');
  });

  it('asks for a new login when the saved session expired', async () => {
    await saveSession({token: jwt(1), refreshToken: 'old'});
    refresh.mockRejectedValue(new SessionExpired());
    const toasts: ToastMessage[] = [];
    const stop = onToast(toast => toasts.push(toast));

    await mount();

    expect(auth.token).toBeNull();
    expect(await loadSession()).toBeNull();
    // The sign-in screen doesn't come up unexplained.
    expect(toasts.map(({message}) => message)).toEqual([
      'Sua sessão terminou. Seu progresso está guardado.',
    ]);
    stop();
  });

  it('uses the saved token while offline', async () => {
    await saveSession({token: jwt(1), refreshToken: 'refresh-1'});
    refresh.mockRejectedValue(new Error('Network Error'));

    await mount();

    expect(auth.token).toBe(jwt(1));
    expect(await loadSession()).not.toBeNull();
  });

  it('removes what older builds stored, password included', async () => {
    await AsyncStorage.setMany({
      '@codeX:userEmail': 'aluno@codex.local',
      '@codeX:userPassword': 'codex123',
      '@codex:saveLogin': 'true',
      '@codex:chatQueue:1': '[]',
    });

    await mount();

    expect(await AsyncStorage.getAllKeys()).toEqual(['@codex:chatQueue:1']);
  });

  it('logging out forgets the session', async () => {
    await saveSession({token: jwt(1), refreshToken: 'refresh-1'});
    refresh.mockResolvedValue({token: jwt(2), refreshToken: 'refresh-2'});
    await mount();

    const toasts: ToastMessage[] = [];
    const stop = onToast(toast => toasts.push(toast));
    await act(async () => {
      await auth.logout();
    });
    // The student knows why: they asked for it.
    expect(toasts).toEqual([]);
    stop();

    expect(auth.token).toBeNull();
    expect(api.defaults.headers.common.Authorization).toBeUndefined();
    expect(await loadSession()).toBeNull();
  });
});
