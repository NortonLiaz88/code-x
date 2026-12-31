import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {
  AccessibilityInfo,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {AxiosError} from 'axios';
import {SafeAreaInsetsContext} from 'react-native-safe-area-context';
import {ScreenStackItem} from 'react-native-screens';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (value: number) => value,
}));
jest.mock('react-native-vector-icons/Feather', () => 'FeatherIcon');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => ({
  __esModule: true,
  default: 'PaperIcon',
}));
jest.mock('react-native-uuid', () => ({v4: () => 'id'}));
jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  useAuthProvider: () => ({signInWith: async () => true, logout: () => {}}),
}));
jest.mock('react-native-responsive-screen', () => ({}));
// Conta with the course and the progress, as in MVP 2.
jest.mock('../src/config/sections', () => ({isSectionEnabled: () => true}));

import {AppHeader} from '../src/components/AppHeader';
import DefaultButton from '../src/components/DefaultButton';
import {Touchable} from '../src/components/Touchable';
import DefaultInput from '../src/components/DefaultInput';
import {HomeProvider} from '../src/modules/Home/hooks/use-home';
import {HomeStackScreen} from '../src/routes/home.stack.routes';
import {readTitleOnOpen, useReadWhenReady} from '../src/hooks/useScreenTitle';
import {Message, MessageStatus, MessageType} from '../src/models/message';
import {spokenMarkdown} from '../src/modules/Chat/components/RichText/spoken';
import {TextMessageComponent} from '../src/modules/Chat/components/TextMessage';
import {ChatContext} from '../src/modules/Chat/hooks/useMessage';
import {useSpokenMessages} from '../src/modules/Chat/hooks/useSpokenMessages';
import Chat from '../src/screens/Chat';
import {Account} from '../src/screens/Account';
import {AccountEmail} from '../src/screens/AccountEmail';
import {AccountPassword} from '../src/screens/AccountPassword';
import {ChatHistory} from '../src/screens/ChatHistory';
import ForgotPassword from '../src/screens/ForgotPassword';
import ResetPassword from '../src/screens/ResetPassword';
import SignUp from '../src/screens/SignUp';
import api from '../src/services/api';

// What a screen reader is told when the screen changes by itself, and where
// its focus goes. Everything is said once.

let said: string[];
let focused: string[];

type Tree = renderer.ReactTestRenderer;
const render = async (element: React.ReactElement) => {
  let tree!: Tree;
  await act(async () => {
    tree = renderer.create(element);
  });
  return tree;
};
const press = (tree: Tree, name: string) =>
  act(async () => {
    const [button] = tree.root.findAll(
      node =>
        typeof node.props.onPress === 'function' &&
        (node.props.title === name || node.props.accessibilityLabel === name),
    );
    await button!.props.onPress();
  });

beforeEach(() => {
  said = [];
  focused = [];
  jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(words => {
      said.push(words);
    });
  jest
    .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
    .mockImplementation((view: any, event) => {
      focused.push(
        `${event} ${view.props.accessibilityLabel ?? view.props.children}`,
      );
    });
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the title of a screen', () => {
  const Tab = createBottomTabNavigator();
  const Stack = createNativeStackNavigator();
  const ref = createNavigationContainerRef<any>();
  const First = () => <AppHeader title="Conversas" />;
  const Second = () => <AppHeader title="Lição" tag="Rascunho" />;

  // What react-native-screens says on a phone once a screen is in place.
  const appear = (tree: Tree) =>
    act(async () => {
      const open = tree.root.findAllByType(ScreenStackItem);
      (open[open.length - 1]!.props as {onAppear: () => void}).onAppear();
    });

  const Screens = () => (
    <Stack.Navigator screenListeners={readTitleOnOpen}>
      <Stack.Screen name="First" component={First} />
      <Stack.Screen name="Second" component={Second} />
    </Stack.Navigator>
  );

  it('gets the focus when a screen opens over another or comes back', async () => {
    const tree = await render(
      <NavigationContainer ref={ref}>
        <Tab.Navigator>
          <Tab.Screen name="Tab" component={Screens} />
        </Tab.Navigator>
      </NavigationContainer>,
    );
    // The first one comes with its tab, and leaves the focus there.
    await appear(tree);
    expect(focused).toEqual([]);

    await act(async () => ref.navigate('Second'));
    await appear(tree);
    expect(focused).toEqual(['focus Lição, Rascunho']);

    await act(async () => ref.goBack());
    await appear(tree);
    expect(focused).toEqual(['focus Lição, Rascunho', 'focus Conversas']);
    act(() => tree.unmount());
  });

  it('gets it on the welcome screen too, after signing out', async () => {
    const tree = await render(
      <NavigationContainer>
        <Screens />
      </NavigationContainer>,
    );
    await appear(tree);
    expect(focused).toEqual(['focus Conversas']);
    act(() => tree.unmount());
  });

  it('leaves the focus on what a screen loaded, once it is there', async () => {
    const Loads: React.FC<{ready: boolean}> = ({ready}) => {
      const start = useReadWhenReady<React.ComponentRef<typeof Text>>(ready);
      return ready ? <Text ref={start}>O que este código mostra?</Text> : null;
    };
    const tree = await render(<Loads ready={false} />);
    expect(focused).toEqual([]);
    await act(async () => tree.update(<Loads ready />));
    await act(async () => tree.update(<Loads ready />));
    expect(focused).toEqual(['focus O que este código mostra?']);
    act(() => tree.unmount());
  });
});

describe('the screens of the app', () => {
  const Tab = createBottomTabNavigator();
  const ref = createNavigationContainerRef<any>();

  const COURSE = {
    id: 1,
    language: 'Python',
    level: 'beginner',
    activities: [
      {
        id: 7,
        referenceId: 'sum',
        type: 'multiple_choice',
        finished: false,
        enabled: true,
      },
    ],
  };
  const LESSON = {
    template_name: 'multiple_choice',
    question: 'O que este código mostra?',
    alternatives: {a: '5', b: '6'},
  };
  const PROFILE = {
    username: 'maria',
    progress: {accumulatedDiamonds: 0, accumulatedExpirience: 0},
  };
  const CONVERSATION = {
    referenceId: 'c1',
    topic: '',
    preview: 'O que é um laço?',
    createdAt: '2026-01-02T10:00:00.000Z',
    lastMessageAt: '2026-01-02T10:00:00.000Z',
  };

  let server: Record<string, () => Promise<unknown>>;
  const ok = (data: unknown) => async () => ({data});
  const down = async () => {
    throw new Error('down');
  };
  beforeEach(() => {
    server = {
      '/courses/active': ok(COURSE),
      '/profile/me': ok(PROFILE),
      '/activities/python/sum': ok(LESSON),
      '/chat/sessions': ok([CONVERSATION]),
    };
    jest
      .spyOn(api, 'get')
      .mockImplementation(((url: string) => server[url]!()) as never);
  });

  const open = () =>
    render(
      <HomeProvider>
        <ChatContext.Provider value={{} as never}>
          <NavigationContainer ref={ref}>
            <Tab.Navigator>
              <Tab.Screen name="HomeStack" component={HomeStackScreen} />
              <Tab.Screen name="History" component={ChatHistory} />
              <Tab.Screen name="Account" component={Account} />
            </Tab.Navigator>
          </NavigationContainer>
        </ChatContext.Provider>
      </HomeProvider>,
    );
  const go = (tab: string) => act(async () => ref.navigate(tab));
  const isOnScreen = (tree: Tree, words: string) =>
    tree.root.findAllByType(Text).some(({props}) => props.children === words);
  const appear = (tree: Tree) =>
    act(async () => {
      const stack = tree.root.findAllByType(ScreenStackItem);
      (stack[stack.length - 1]!.props as {onAppear: () => void}).onAppear();
    });
  const tap = (tree: Tree, testID: string) =>
    act(async () => {
      const [button] = tree.root.findAll(
        node => node.props.testID === testID && !!node.props.onPress,
      );
      await button!.props.onPress();
    });

  it('sends the focus to a question that loads after its screen opened', async () => {
    const tree = await open();
    await appear(tree);
    let arrive!: (value: unknown) => void;
    server['/activities/python/sum'] = () =>
      new Promise(resolve => {
        arrive = resolve;
      });
    await tap(tree, 'path-start');
    await appear(tree);
    expect(focused).toEqual(['focus Lição']);
    await act(async () => arrive({data: LESSON}));
    expect(focused).toEqual(['focus Lição', 'focus O que este código mostra?']);
    act(() => tree.unmount());
  });

  it('leaves it on a question that was there first, and then on the result', async () => {
    const tree = await open();
    await appear(tree);
    await tap(tree, 'path-start');
    // The lesson came before the screen was in place.
    await appear(tree);
    expect(focused).toEqual(['focus O que este código mostra?']);

    jest.spyOn(api, 'post').mockResolvedValue({
      data: {activityId: 7, correct: true, progress: null},
    });
    await tap(tree, 'lesson-option-b');
    await tap(tree, 'lesson-send');
    focused = [];
    said = [];
    await tap(tree, 'lesson-continue');
    await appear(tree);
    expect(focused).toEqual(['focus Lição 1 concluída']);
    // The title says that part: the rest is said once.
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/^Sua resposta está certa\./);
    act(() => tree.unmount());
  });

  it('is quiet about a screen that another tab covers', async () => {
    const tree = await open();
    expect(said).toEqual(['0 de 1 lição concluída']);
    said = [];

    server['/courses/active'] = down;
    server['/profile/me'] = down;
    await go('Account');
    // The path failed to refresh as well, under it.
    expect(said).toEqual(['Não foi possível carregar o progresso.']);
    said = [];

    // Conta's answer comes when the student is already back at the path.
    let fail!: (error: Error) => void;
    await go('History');
    server['/profile/me'] = () =>
      new Promise((_, reject) => {
        fail = reject;
      });
    await go('Account');
    const failAccount = fail;
    await go('HomeStack');
    said = [];
    await act(async () => failAccount(new Error('down')));
    expect(said).toEqual([]);
    act(() => tree.unmount());
  });

  it('says on each tab that its course did not load', async () => {
    server['/courses/active'] = down;
    const tree = await open();
    expect(said).toEqual(['Não foi possível carregar a trilha.']);
    said = [];
    await go('Account');
    expect(said).toEqual(['Não foi possível carregar o curso.']);
    act(() => tree.unmount());
  });

  it('keeps the conversations on the screen while it loads them again', async () => {
    const tree = await open();
    await go('History');
    expect(isOnScreen(tree, 'O que é um laço?')).toBe(true);
    focused = [];
    said = [];

    // Slow, and then down: the list stays, and the focus where it was.
    await go('Account');
    let fail!: (error: Error) => void;
    server['/chat/sessions'] = () =>
      new Promise((_, reject) => {
        fail = reject;
      });
    said = [];
    await go('History');
    expect(isOnScreen(tree, 'O que é um laço?')).toBe(true);
    expect(isOnScreen(tree, 'Carregando conversas…')).toBe(false);
    await act(async () => fail(new Error('down')));
    expect(isOnScreen(tree, 'O que é um laço?')).toBe(true);

    await go('Account');
    server['/chat/sessions'] = ok([
      {...CONVERSATION, preview: 'O que é uma lista?'},
    ]);
    said = [];
    await go('History');
    expect(isOnScreen(tree, 'O que é uma lista?')).toBe(true);
    expect(focused).toEqual([]);
    expect(said).toEqual([]);
    act(() => tree.unmount());
  });
});

describe('a form', () => {
  it('says once that a pressed button is working', async () => {
    const button = (loading: boolean) => (
      <DefaultButton
        title="Entrar"
        type="PRIMARY"
        loading={loading}
        onPress={() => {}}
      />
    );
    const tree = await render(button(false));
    await act(async () => tree.root.findByType(Touchable).props.onPress());
    await act(async () => tree.update(button(true)));
    await act(async () => tree.update(button(true)));
    await act(async () => tree.update(button(false)));
    expect(said).toEqual(['Carregando']);

    // Its screen refreshes: the student pressed nothing.
    await act(async () => tree.update(button(true)));
    expect(said).toEqual(['Carregando']);
    act(() => tree.unmount());

    // Nor when it opens already loading.
    const opened = await render(button(true));
    expect(said).toEqual(['Carregando']);
    act(() => opened.unmount());
  });

  it('says an error when the field is left, not on each letter', async () => {
    const field = (error?: string, quiet?: boolean) => (
      <DefaultInput
        label="Email"
        value=""
        isError={!!error}
        messageError={error}
        quiet={quiet}
      />
    );
    const leave = (tree: Tree) =>
      act(async () => tree.root.findByType(TextInput).props.onBlur({}));

    const tree = await render(field());
    await act(async () => tree.update(field('Email inválido.')));
    await act(async () => tree.update(field('Esse campo é obrigatório.')));
    await act(async () => tree.update(field('Email inválido.')));
    expect(said).toEqual([]);
    await leave(tree);
    expect(said).toEqual(['Email: Email inválido.']);
    // Back in the field, the next letters are silent too.
    await act(async () => tree.update(field('Esse campo é obrigatório.')));
    expect(said).toHaveLength(1);
    // Nothing else says it by itself: no live region.
    expect(
      tree.root.findAll(node => node.props.accessibilityLiveRegion),
    ).toEqual([]);

    // On Login the toast says why, and the field stays quiet.
    await act(async () => tree.update(field('Email inválido.', true)));
    await leave(tree);
    expect(said).toHaveLength(1);
    act(() => tree.unmount());
  });

  const inScreen = (component: React.ComponentType<any>, params?: object) => {
    const Stack = createNativeStackNavigator();
    return (
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen
            name="Screen"
            component={component}
            initialParams={params as never}
          />
        </Stack.Navigator>
      </NavigationContainer>
    );
  };

  const inputs = (tree: Tree) => tree.root.findAllByType(TextInput);
  const type = (tree: Tree, index: number, text: string) =>
    act(async () => inputs(tree)[index]!.props.onChangeText(text));

  // The mocked ScrollView and its calls, with every field 500 dp down.
  const scrollOf = (tree: Tree) => {
    const view = tree.root.findByType(ScrollView);
    const {scrollTo, getInnerViewRef} = view.instance as Record<
      string,
      jest.Mock<any>
    >;
    scrollTo!.mockClear();
    getInnerViewRef!.mockReturnValue({});
    const measured: string[] = [];
    (
      View as unknown as {prototype: {measureLayout: jest.Mock<any>}}
    ).prototype.measureLayout.mockImplementation(function (
      this: {props: {children: any}},
      _content: unknown,
      done: (x: number, y: number) => void,
    ) {
      const [label] = [this.props.children].flat();
      measured.push(label?.props?.children ?? 'the end of the step');
      done(0, 500);
    });
    return {
      measured,
      to: scrollTo!,
      drawsMore: () =>
        act(async () => view.props.onContentSizeChange(360, 900)),
      drag: () => act(async () => view.props.onScrollBeginDrag({})),
    };
  };
  const IN_VIEW = {y: 488, animated: false};

  const focusOf = (tree: Tree) =>
    inputs(tree).map(
      input => (input.instance as {focus: jest.Mock<any>}).focus,
    );

  it.each([
    ['sign-up', SignUp, 'Continuar', 'Nome de usuário'],
    ['forgot password', ForgotPassword, 'Enviar link', 'Email'],
    ['new password', ResetPassword, 'Salvar nova senha', 'Nova senha'],
    ['change email', AccountEmail, 'Enviar código', 'Novo email'],
  ])(
    'brings the first wrong field of %s into view, says it once and opens no keyboard',
    async (_, component, send, label) => {
      jest.spyOn(api, 'get').mockRejectedValue(new Error('down'));
      const tree = await render(inScreen(component, {token: 't'}));
      const scroll = scrollOf(tree);
      focusOf(tree).forEach(focus => focus.mockClear());

      await press(tree, send);
      expect(said).toHaveLength(1);
      expect(said[0]).toMatch(new RegExp(`^${label}: `));
      expect(scroll.measured).toEqual([label]);
      expect(scroll.to.mock.calls).toEqual([[IN_VIEW]]);
      focusOf(tree).forEach(focus => expect(focus).not.toHaveBeenCalled());
      act(() => tree.unmount());
    },
  );

  const openSignUp = async () => {
    jest.spyOn(api, 'get').mockRejectedValue(new Error('down'));
    const tree = await render(inScreen(SignUp));
    const values = ['maria', 'maria@example.com', '', 'segredo1'];
    for (let index = 0; index < values.length; index++) {
      await type(tree, index, values[index]!);
    }
    return tree;
  };

  it('keeps the missing consent in view, until the student types or scrolls', async () => {
    const tree = await openSignUp();
    await press(tree, 'Tenho 18 anos ou mais');
    const scroll = scrollOf(tree);

    // Its error is drawn a moment later, a line under the consent.
    await press(tree, 'Continuar');
    await scroll.drawsMore();
    expect(said).toEqual([
      'Para criar a conta, aceite a política de privacidade.',
    ]);
    expect(scroll.to.mock.calls).toEqual([[IN_VIEW], [IN_VIEW]]);
    // Only for that line: what changes later is not its business.
    await scroll.drawsMore();
    expect(scroll.to).toHaveBeenCalledTimes(2);

    // Asked again with the error already there, so nothing new is drawn.
    await press(tree, 'Continuar');
    expect(scroll.to).toHaveBeenCalledTimes(3);
    await type(tree, 0, 'maria.eduarda');
    await scroll.drawsMore();
    expect(scroll.to).toHaveBeenCalledTimes(3);

    await press(tree, 'Continuar');
    expect(scroll.to).toHaveBeenCalledTimes(4);
    await scroll.drag();
    await scroll.drawsMore();
    expect(scroll.to).toHaveBeenCalledTimes(4);
    act(() => tree.unmount());
  });

  it('starts each sign-up step at its top, with the focus on its question', async () => {
    const tree = await openSignUp();
    await press(tree, 'Tenho 18 anos ou mais');
    await press(tree, 'Li e aceito a política de privacidade');
    const scroll = scrollOf(tree);
    await press(tree, 'Continuar');
    expect(scroll.to.mock.calls).toEqual([[{y: 0, animated: false}]]);
    expect(said).toEqual(['Passo 2 de 5']);
    expect(focused).toEqual([
      'focus Qual linguagem de programação você quer aprender?',
    ]);

    // A question without an answer: its error is under the options.
    await press(tree, 'Continuar');
    expect(said).toEqual(['Passo 2 de 5', 'Escolha uma opção.']);
    expect(scroll.to).toHaveBeenLastCalledWith(IN_VIEW);
    act(() => tree.unmount());
  });

  it('says a sign-up error as the field is left, checked by leaving it', async () => {
    jest.spyOn(api, 'get').mockRejectedValue(new Error('down'));
    const tree = await render(inScreen(SignUp));
    await type(tree, 1, 'maria');
    expect(said).toEqual([]);
    await act(async () => inputs(tree)[1]!.props.onBlur({}));
    expect(said).toEqual(['Email: Email inválido.']);
    // Correcting it, letter by letter, is silent.
    await type(tree, 1, 'maria@');
    await type(tree, 1, 'maria@example.com');
    expect(said).toHaveLength(1);
    act(() => tree.unmount());
  });

  it('says what the API refused in Conta, and nothing when a toast does', async () => {
    jest.spyOn(api, 'get').mockResolvedValue({
      data: {username: 'maria', email: 'maria@example.com'},
    });
    const refusal = new AxiosError('', '400', undefined, undefined, {
      status: 400,
      data: {
        fields: [
          {field: 'currentPassword', message: 'A senha atual não confere.'},
        ],
      },
    } as never);
    const patch = jest.spyOn(api, 'patch').mockImplementation((async (
      url: string,
    ) => {
      if (url === '/profile/me/password') {
        throw refusal;
      }
      return {data: {}};
    }) as never);
    const tree = await render(inScreen(AccountPassword));
    const scroll = scrollOf(tree);
    for (const [index, text] of [
      'velha123',
      'nova1234',
      'nova1234',
    ].entries()) {
      await type(tree, index, text);
    }
    await press(tree, 'Salvar nova senha');
    // Once: not as the field's hint too, since the cursor doesn't go there.
    expect(said).toEqual(['Senha atual: A senha atual não confere.']);
    expect(scroll.measured).toEqual(['Senha atual']);
    focusOf(tree).forEach(focus => expect(focus).not.toHaveBeenCalled());

    // No connection: the toast's words, not the form's.
    await type(tree, 0, 'velha1234');
    patch.mockRejectedValue(new AxiosError('down', AxiosError.ERR_NETWORK));
    await press(tree, 'Salvar nova senha');
    expect(said).toHaveLength(1);
    act(() => tree.unmount());
  });

  describe('Trocar email', () => {
    const code = {
      email: 'maria.nova@example.com',
      sentTo: 'm***@example.com',
      expiresAt: '2027-01-02T15:15:00.000Z',
    };
    const refused = (status: number, field: string, message: string) =>
      new AxiosError('', String(status), undefined, undefined, {
        status,
        data: {fields: [{field, message}]},
      } as never);
    const openOnStep1 = async () => {
      jest.spyOn(api, 'get').mockResolvedValue({data: {pending: null}});
      const tree = await render(inScreen(AccountEmail));
      await type(tree, 0, code.email);
      return tree;
    };

    it('reads each step from its start when it takes the place of the other', async () => {
      jest.spyOn(api, 'post').mockResolvedValue({data: code});
      const tree = await openOnStep1();
      focused = [];

      await press(tree, 'Enviar código');
      expect(focused).toEqual(['focus Passo 2 de 2: código']);

      await press(tree, 'Mudar o novo email');
      expect(focused).toEqual([
        'focus Passo 2 de 2: código',
        'focus Passo 1 de 2: novo email',
      ]);
      // The steps speak for themselves: nothing else is said over them.
      expect(said).toEqual([]);
      focusOf(tree).forEach(focus => expect(focus).not.toHaveBeenCalled());
      act(() => tree.unmount());
    });

    it('does not move the focus when the screen opens on the step that waits', async () => {
      jest.spyOn(api, 'get').mockResolvedValue({data: {pending: code}});
      const tree = await render(inScreen(AccountEmail));

      // The stack sends the focus to the title, as on every screen.
      expect(focused).toEqual([]);
      expect(said).toEqual([]);
      act(() => tree.unmount());
    });

    it('says what the API refused about the code, once, with the name of the field', async () => {
      const post = jest.spyOn(api, 'post').mockResolvedValue({data: code});
      const tree = await openOnStep1();
      await press(tree, 'Enviar código');
      said = [];
      focused = [];
      const scroll = scrollOf(tree);
      post.mockRejectedValue(
        refused(
          400,
          'code',
          'O código não confere. Você pode tentar mais 4 vezes.',
        ),
      );
      await type(tree, 0, '000000');

      await press(tree, 'Trocar email');

      expect(said).toEqual([
        'Código: O código não confere. Você pode tentar mais 4 vezes.',
      ]);
      expect(scroll.measured).toEqual(['Código']);
      // The step is the same: the focus stays where the student left it.
      expect(focused).toEqual([]);
      focusOf(tree).forEach(focus => expect(focus).not.toHaveBeenCalled());
      act(() => tree.unmount());
    });

    it('says why it went back to the new email when someone else got it', async () => {
      const post = jest.spyOn(api, 'post').mockResolvedValue({data: code});
      const tree = await openOnStep1();
      await press(tree, 'Enviar código');
      said = [];
      focused = [];
      post.mockRejectedValue(
        refused(409, 'email', 'Este email já está em uso.'),
      );
      await type(tree, 0, '482913');

      await press(tree, 'Trocar email');

      expect(focused).toEqual(['focus Passo 1 de 2: novo email']);
      expect(said).toEqual(['Novo email: Este email já está em uso.']);
      act(() => tree.unmount());
    });

    it('says why nothing was sent, in the words that stay on the screen', async () => {
      const post = jest.spyOn(api, 'post');
      post.mockRejectedValue(new AxiosError('down', AxiosError.ERR_NETWORK));
      const tree = await openOnStep1();

      await press(tree, 'Enviar código');

      expect(said).toEqual(['Sem conexão. Erro de conexão com servidor']);
      expect(focused).toEqual([]);
      act(() => tree.unmount());
    });
  });

  it('says that the reset link is on its way', async () => {
    jest.spyOn(api, 'post').mockResolvedValue({data: {}});
    const tree = await render(inScreen(ForgotPassword));
    const [field] = tree.root.findAll(
      node => (node.type as unknown) === 'TextInput',
    );
    await act(async () => field!.props.onChangeText('maria@example.com'));
    await press(tree, 'Enviar link');
    expect(said).toHaveLength(1);
    expect(said[0]).toContain('enviamos um link para redefinir a senha');
    act(() => tree.unmount());
  });
});

describe('the conversation with the tutor', () => {
  const message = (
    id: string,
    author: 'student' | 'tutor',
    text: string,
    extra: Partial<Message> = {},
  ): Message => ({
    id,
    text,
    type: MessageType.Text,
    author: {id: author},
    ...extra,
  });
  const HELLO = message('1', 'tutor', 'Olá! Escreva a sua dúvida.');
  const ASKED = message('2', 'student', 'O que é um laço?');

  let listening = true;
  const isListening = () => listening;
  const Reader: React.FC<{messages: Message[]; answering?: boolean}> = ({
    messages,
    answering = false,
  }) => {
    useSpokenMessages(messages, answering, isListening);
    return null;
  };
  const read = async (...states: React.ComponentProps<typeof Reader>[]) => {
    const tree = await render(<Reader {...states[0]!} />);
    for (const state of states.slice(1)) {
      await act(async () => tree.update(<Reader {...state} />));
    }
    act(() => tree.unmount());
    return said;
  };
  beforeEach(() => {
    listening = true;
  });

  it('says an answer once, whole, and not sentence by sentence', async () => {
    const start = message('3', 'tutor', 'Um laço ');
    const whole = message('3', 'tutor', 'Um **laço** repete linhas.', {
      generated: true,
    });
    expect(
      await read(
        {messages: [HELLO]},
        {messages: [HELLO, ASKED], answering: true},
        {messages: [HELLO, ASKED, start], answering: true},
        {messages: [HELLO, ASKED, whole], answering: true},
        {messages: [HELLO, ASKED, whole]},
      ),
    ).toEqual(['O tutor respondeu: Um laço repete linhas.']);
  });

  it('says what the tutor asks after a choice, and when a chat starts over', async () => {
    const asks = message('3', 'tutor', 'O que você quer fazer?');
    const hello = message('4', 'tutor', 'Olá de novo!');
    expect(
      await read(
        {messages: [HELLO]},
        {messages: [HELLO, ASKED, asks]},
        {messages: [hello]},
      ),
    ).toEqual(['O que você quer fazer?', 'Olá de novo!']);
  });

  it('says that a question was not sent, or waits, once each', async () => {
    const waits = {...ASKED, status: MessageStatus.Waiting};
    const failed = {...ASKED, status: MessageStatus.Failed};
    expect(
      await read(
        {messages: [HELLO]},
        {messages: [HELLO, waits]},
        {messages: [HELLO, {...waits}]},
        {messages: [HELLO, failed]},
      ),
    ).toEqual([
      'Aguardando conexão para enviar',
      'Sua mensagem não foi enviada. Para tentar de novo, use o botão Enviar de novo.',
    ]);
  });

  it('does not read out a conversation from the history', async () => {
    const old = [
      message('8', 'student', 'O que é uma lista?'),
      message('9', 'tutor', 'Uma lista guarda valores.', {generated: true}),
    ];
    expect(await read({messages: [HELLO, ASKED]}, {messages: old})).toEqual([]);
  });

  it('is quiet while another screen is over it', async () => {
    listening = false;
    const answer = message('3', 'tutor', 'Um laço.', {generated: true});
    expect(
      await read({messages: [HELLO]}, {messages: [HELLO, answer]}),
    ).toEqual([]);
  });

  it('is what the chat screen does', async () => {
    const Stack = createNativeStackNavigator();
    const chat = (messages: Message[]) => (
      <ChatContext.Provider
        value={
          {
            messages,
            topic: '',
            scenario: '',
            subject: '',
            quickReplies: [],
            currentMessage: '',
            online: true,
          } as never
        }>
        <SafeAreaInsetsContext.Provider
          value={{top: 0, right: 0, bottom: 0, left: 0}}>
          <NavigationContainer>
            <Stack.Navigator>
              <Stack.Screen name="Chat" component={Chat} />
            </Stack.Navigator>
          </NavigationContainer>
        </SafeAreaInsetsContext.Provider>
      </ChatContext.Provider>
    );
    const answer = message('3', 'tutor', 'Um laço.', {generated: true});
    const tree = await render(chat([HELLO]));
    await act(async () => tree.update(chat([HELLO, ASKED, answer])));
    expect(said).toEqual(['O tutor respondeu: Um laço.']);
    act(() => tree.unmount());
  });

  it('names a code sample instead of reading its symbols', () => {
    expect(
      spokenMarkdown(
        'Veja:\n\n```python\nfor i in range(3):\n```\n- `i` começa em 0',
      ),
    ).toBe('Veja: Bloco de código. i começa em 0');
  });

  it.each([
    ['`2 ** 3` vale 8', '2 ** 3 vale 8'],
    ['O `__init__` cria o objeto', 'O __init__ cria o objeto'],
    ['**Use `2 ** 3`**, não `2 * 3`', 'Use 2 ** 3, não 2 * 3'],
    ['Um __laço__ e uma **lista**', 'Um laço e uma lista'],
    ['Fora do código, 2 ** 3 ** 2 fica', 'Fora do código, 2 ** 3 ** 2 fica'],
    ['O nome a__b__c fica', 'O nome a__b__c fica'],
    ['``um ` dentro`` do código', 'um ` dentro do código'],
  ])('says %s as the student sees it', (markdown, spoken) => {
    expect(spokenMarkdown(markdown)).toBe(spoken);
  });

  it('says who wrote a message, which the side shows on screen', async () => {
    const tree = await render(
      <TextMessageComponent
        item={ASKED}
        onReport={jest.fn()}
        onResend={jest.fn()}
      />,
    );
    const words = tree.root
      .findAllByType(Text)
      .find(node => node.props.children === 'O que é um laço?')!;
    expect(words.props.accessibilityLabel).toBe('Você: O que é um laço?');
    act(() => tree.unmount());
  });
});
