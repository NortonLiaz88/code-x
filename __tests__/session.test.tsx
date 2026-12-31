import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo, TextInput} from 'react-native';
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
import {BaseFormError} from '../src/models/base-form-error';
import Login from '../src/screens/Login';
import api from '../src/services/api';
import {onToast, ToastMessage} from '../src/utils/toast';
import {
  draftsBelongTo,
  forgetDrafts,
  keepDraft,
  readDraft,
} from '../src/modules/ProblemReport/utils/draft';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({navigate: jest.fn(), goBack: jest.fn()}),
}));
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

const ACCOUNT = {screen: 'account'} as const;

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

  it('says a refused sign-in once, in a toast, and marks both fields', async () => {
    const toasts: ToastMessage[] = [];
    const stop = onToast(toast => toasts.push(toast));
    const said = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibility')
      .mockImplementation(() => {});
    said.mockClear();
    const refused = 'E-mail ou senha não conferem.';
    login.mockRejectedValue(
      new BaseFormError('Form error', refused, 422, [
        {field: 'email', message: refused},
        {field: 'password', message: refused},
      ]),
    );
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <AuthProvider>
          <Login />
        </AuthProvider>,
      );
    });
    const fields = tree.root.findAllByType(TextInput);
    await act(async () => fields[0]!.props.onChangeText('maria@example.com'));
    await act(async () => fields[1]!.props.onChangeText('segredo1'));
    await act(async () =>
      tree.root.findByProps({title: 'Entrar'}).props.onPress(),
    );
    // Leaving a field says nothing either: the toast did.
    for (const field of tree.root.findAllByType(TextInput)) {
      await act(async () => field.props.onBlur({}));
    }

    expect(toasts).toEqual([
      {type: 'error', title: 'Não deu para entrar', message: refused},
    ]);
    expect(
      tree.root
        .findAllByType(TextInput)
        .map(field => field.props.accessibilityHint),
    ).toEqual([refused, refused]);
    // The toast is announced by AppToast, which isn't in this test.
    expect(said.mock.calls.flat()).not.toContain(refused);
    expect(said.mock.calls.flat().join()).not.toContain('conferem');

    stop();
    said.mockRestore();
    act(() => tree.unmount());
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

  // The next person on this phone must not find it.
  it('logging out forgets a problem report that was not sent', async () => {
    await saveSession({token: jwt(1), refreshToken: 'refresh-1'});
    refresh.mockResolvedValue({token: jwt(2), refreshToken: 'refresh-2'});
    await mount();
    keepDraft(ACCOUNT, {kind: 'other', text: 'O som não toca.'});

    await act(async () => {
      await auth.logout();
    });

    expect(readDraft(ACCOUNT)).toEqual({kind: null, text: ''});
  });

  it('another student who signs in on this phone does not find one', async () => {
    keepDraft(ACCOUNT, {kind: 'other', text: 'O som não toca.'});
    draftsBelongTo(1);
    keepDraft(ACCOUNT, {kind: 'other', text: 'O som não toca.'});

    // The same student, after the API ended the session.
    draftsBelongTo(1);
    expect(readDraft(ACCOUNT).text).toBe('O som não toca.');

    draftsBelongTo(2);
    expect(readDraft(ACCOUNT)).toEqual({kind: null, text: ''});
  });

  // Nothing the student typed is lost: they sign in again and find it.
  it('a session the API ended keeps a problem report that was not sent', async () => {
    keepDraft(ACCOUNT, {kind: 'other', text: 'O som não toca.'});
    await saveSession({token: jwt(1), refreshToken: 'refresh-1'});
    refresh.mockRejectedValue(new SessionExpired());

    await mount();

    expect(auth.token).toBeNull();
    expect(readDraft(ACCOUNT)).toEqual({
      kind: 'other',
      text: 'O som não toca.',
    });
    forgetDrafts();
  });
});
