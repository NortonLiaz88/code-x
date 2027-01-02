import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {
  AccessibilityInfo,
  NativeModules,
  Platform,
  TextInput,
} from 'react-native';
import {AxiosError, AxiosHeaders} from 'axios';
import {beforeEach, describe, expect, it, jest} from '@jest/globals';

import {linking} from '../src/routes/linking';
import Login from '../src/screens/Login';
import SocialLogin from '../src/screens/SocialLogin';
import {useSignUp} from '../src/modules/SignUp/hooks/use-sign-up';
import {
  fetchProviders,
  finishSocialLogin,
  SocialLoginExpired,
  startSocialLogin,
} from '../src/modules/SocialLogin/service/social-login-service';
import {
  forgetTripSecret,
  loadTripSecret,
  saveTripSecret,
} from '../src/modules/SocialLogin/service/trip-store';
import api from '../src/services/api';

const mockPopTo = jest.fn();
let mockParams: object | undefined;
jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (value: number) => value,
}));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => mockNavigation,
  useRoute: () => ({params: mockParams}),
}));
const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  popTo: mockPopTo,
};
const mockSignInWithSession = jest.fn(async () => undefined);
jest.mock('../src/modules/Auth/hooks/use-auth', () => {
  const {useForm} = jest.requireActual('react-hook-form') as any;
  return {
    useAuthProvider: () => ({
      control: useForm().control,
      errors: {},
      loading: false,
      signInWithSession: mockSignInWithSession,
    }),
  };
});
jest.mock('../src/modules/Privacy/service/privacy-service', () => ({
  fetchPrivacyPolicy: async () => ({version: 'v', sections: []}),
}));

const SESSION = {token: 'access', refreshToken: 'refresh'};
const get = jest.spyOn(api, 'get');
const post = jest.spyOn(api, 'post');
const openBrowser = jest.fn(async (_url: string) => undefined);

const refused = (status: number, data?: object) => {
  const config = {headers: new AxiosHeaders()};
  return new AxiosError('failed', AxiosError.ERR_BAD_REQUEST, config, null, {
    status,
    statusText: '',
    data,
    headers: {},
    config,
  });
};

const draw = async (element: React.JSX.Element) => {
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(element);
  });
  return tree;
};
const press = (tree: renderer.ReactTestRenderer, title: string) =>
  act(async () => tree.root.findByProps({title}).props.onPress());
const textOf = (tree: renderer.ReactTestRenderer) =>
  JSON.stringify(tree.toJSON());

beforeEach(async () => {
  jest.clearAllMocks();
  get.mockReset();
  post.mockReset();
  // Nothing moves: a loop never ends under Jest.
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(true);
  Platform.OS = 'android';
  NativeModules.Browser = {open: openBrowser};
  await forgetTripSecret();
});

describe('the buttons', () => {
  it('shows the ones the API has keys for, and opens the browser', async () => {
    get.mockResolvedValue({data: {providers: ['github', 'other', 'google']}});
    post.mockResolvedValue({
      data: {url: 'https://accounts.google.com/x', secret: 'the-secret'},
    });
    const tree = await draw(<Login />);

    expect(textOf(tree)).toContain('Continuar com o Google');
    expect(textOf(tree)).toContain('Continuar com o GitHub');
    expect(textOf(tree)).not.toContain('Facebook');

    await act(async () =>
      tree.root.findAllByProps({testID: 'social-google'})[0]!.props.onPress(),
    );

    expect(post).toHaveBeenCalledWith('/auth/social/google/start');
    expect(openBrowser).toHaveBeenCalledWith('https://accounts.google.com/x');
    expect(await loadTripSecret()).toBe('the-secret');
  });

  it('offers none without an answer, or on an iPhone', async () => {
    get.mockRejectedValue(refused(404));
    await expect(fetchProviders()).resolves.toEqual([]);

    get.mockResolvedValue({data: {providers: ['google']}});
    Platform.OS = 'ios';
    await expect(fetchProviders()).resolves.toEqual([]);
  });

  it('keeps no secret when the phone has no browser', async () => {
    post.mockResolvedValue({data: {url: 'https://x', secret: 's'}});
    openBrowser.mockRejectedValueOnce(new Error('none'));

    await expect(startSocialLogin('google')).rejects.toThrow(
      'Não foi possível abrir o navegador deste celular.',
    );
    expect(await loadTripSecret()).toBeNull();
  });
});

describe('coming back from the browser', () => {
  const comeBack = async (params: object) => {
    mockParams = params;
    return draw(<SocialLogin />);
  };

  it('has a link that opens the screen with the code', () => {
    expect(linking.config?.screens).toMatchObject({
      SocialLogin: 'social-login',
    });
  });

  it('signs in, and the secret is gone', async () => {
    await saveTripSecret('the-secret');
    post.mockResolvedValue({data: {status: 'signed_in', ...SESSION}});

    await comeBack({code: 'c'});

    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('/auth/social/finish', {
      secret: 'the-secret',
      code: 'c',
    });
    expect(mockSignInWithSession).toHaveBeenCalledWith(
      expect.objectContaining(SESSION),
    );
    expect(await loadTripSecret()).toBeNull();
  });

  it('sends nothing for a link this phone did not ask for', async () => {
    await expect(finishSocialLogin('c')).rejects.toBeInstanceOf(
      SocialLoginExpired,
    );
    expect(post).not.toHaveBeenCalled();
  });

  it('explains a link that arrived cut, without the words of the API', async () => {
    await saveTripSecret('the-secret');
    mockParams = {code: 'cut'};
    post.mockRejectedValue(
      refused(400, {
        message: ['code must match /^[\\w-]{43}$/ regular expression'],
      }),
    );
    const tree = await draw(<SocialLogin />);

    expect(textOf(tree)).toContain('Não deu para entrar. Tente de novo');
    expect(textOf(tree)).not.toContain('must match');
  });

  it('goes on to sign-up when there is no account', async () => {
    await saveTripSecret('s');
    const social = {provider: 'github', email: 'ana@example.com'};
    post.mockResolvedValue({data: {status: 'new_account', ...social}});

    await comeBack({code: 'c'});

    expect(mockPopTo).toHaveBeenCalledWith('SignUp', {social});
  });

  it('asks for the password of the account that exists', async () => {
    await saveTripSecret('s');
    post.mockResolvedValueOnce({
      data: {
        status: 'account_exists',
        provider: 'google',
        email: 'ana@example.com',
        entersWith: ['password'],
      },
    });
    const tree = await comeBack({code: 'c'});
    await act(async () =>
      tree.root.findByType(TextInput).props.onChangeText('segredo1'),
    );

    post.mockRejectedValueOnce(refused(404));
    await press(tree, 'Entrar');
    expect(textOf(tree)).toContain('A senha não confere.');
    expect(mockSignInWithSession).not.toHaveBeenCalled();

    post.mockResolvedValueOnce({data: SESSION});
    await press(tree, 'Entrar');
    expect(post).toHaveBeenLastCalledWith('/auth/social/link', {
      secret: 's',
      password: 'segredo1',
    });
    expect(mockSignInWithSession).toHaveBeenCalledWith(SESSION);
  });

  it('shows the other way in when the account has no password', async () => {
    await saveTripSecret('s');
    post.mockResolvedValueOnce({
      data: {
        status: 'account_exists',
        provider: 'github',
        email: 'ana@example.com',
        entersWith: ['google'],
      },
    });
    const tree = await comeBack({code: 'c'});

    expect(tree.root.findAllByType(TextInput)).toHaveLength(0);
    expect(textOf(tree)).toContain('Ela abre com: Google.');
    expect(textOf(tree)).toContain('Continuar com o Google');
  });

  it.each([
    [{error: 'cancelled'}, 'A entrada foi cancelada.'],
    [{error: 'failed'}, 'Não deu para entrar.'],
    [{}, 'Não deu para entrar.'],
  ])('says why it stopped: %j', async (params, said) => {
    const tree = await comeBack(params);

    expect(textOf(tree)).toContain(said);
    await press(tree, 'Voltar para o login');
    expect(mockPopTo).toHaveBeenCalledWith('Login');
  });
});

describe('sign-up from a provider', () => {
  let flow: ReturnType<typeof useSignUp>;
  const Probe = () => {
    flow = useSignUp({provider: 'google', email: 'ana@example.com'});
    return null;
  };
  const finish = async () => {
    await saveTripSecret('s');
    await draw(<Probe />);
    const answers = {
      username: 'ana',
      adult: true,
      privacyAccepted: true,
      programmingLanguage: 'Python',
      knowledge: 'NOVICE',
      interests: ['LOOPS'],
    };
    Object.entries(answers).forEach(([name, value]) =>
      flow.form.setValue(name as 'username', value as string),
    );
    let result;
    for (let i = 0; i < 5; i++) {
      await act(async () => {
        result = await flow.next();
      });
    }
    return result;
  };

  it('asks for no password and signs in with the answer', async () => {
    post.mockResolvedValue({data: SESSION});

    expect(await finish()).toBe('done');

    const [path, body] = post.mock.calls[0]!;
    expect(path).toBe('/auth/social/register');
    expect(body).toMatchObject({
      secret: 's',
      username: 'ana',
      email: 'ana@example.com',
      privacyPolicyVersion: 'v',
    });
    expect(body).not.toHaveProperty('password');
    expect(mockSignInWithSession).toHaveBeenCalledWith(SESSION);
  });

  it('starts again when the time is over', async () => {
    post.mockRejectedValue(refused(410));

    expect(await finish()).toBe('expired');
    expect(mockSignInWithSession).not.toHaveBeenCalled();
  });
});
