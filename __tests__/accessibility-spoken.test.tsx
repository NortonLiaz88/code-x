import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo, Text} from 'react-native';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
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
  useAuthProvider: () => ({signInWith: async () => true}),
}));

import {AppHeader} from '../src/components/AppHeader';
import DefaultButton from '../src/components/DefaultButton';
import DefaultInput from '../src/components/DefaultInput';
import {readTitleOnOpen, useReadWhenReady} from '../src/hooks/useScreenTitle';
import {Message, MessageStatus, MessageType} from '../src/models/message';
import {spokenMarkdown} from '../src/modules/Chat/components/RichText/spoken';
import {TextMessageComponent} from '../src/modules/Chat/components/TextMessage';
import {ChatContext} from '../src/modules/Chat/hooks/useMessage';
import {useSpokenMessages} from '../src/modules/Chat/hooks/useSpokenMessages';
import Chat from '../src/screens/Chat';
import ForgotPassword from '../src/screens/ForgotPassword';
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

describe('a form', () => {
  it('says once that a pressed button is working', async () => {
    const button = (loading: boolean) => (
      <DefaultButton title="Entrar" type="PRIMARY" loading={loading} />
    );
    const tree = await render(button(false));
    await act(async () => tree.update(button(true)));
    await act(async () => tree.update(button(true)));
    await act(async () => tree.update(button(false)));
    expect(said).toEqual(['Carregando']);
    act(() => tree.unmount());
  });

  it('says an error with the name of its field, in a region that was there', async () => {
    const field = (error?: string) => (
      <DefaultInput
        label="Email"
        value=""
        isError={!!error}
        messageError={error}
      />
    );
    const tree = await render(field());
    const regions = () =>
      tree.root.findAll(
        node =>
          (node.type as unknown) === 'View' &&
          node.props.accessibilityLiveRegion === 'polite',
      );
    expect(regions()).toHaveLength(1);
    await act(async () => tree.update(field('Email inválido.')));
    expect(regions()).toHaveLength(1);
    expect(
      regions()[0]!.findByProps({children: 'Email inválido.', isError: true})
        .props.accessibilityLabel,
    ).toBe('Email: Email inválido.');
    act(() => tree.unmount());
  });

  const inScreen = (component: React.ComponentType<any>) => {
    const Stack = createNativeStackNavigator();
    return (
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="Screen" component={component} />
        </Stack.Navigator>
      </NavigationContainer>
    );
  };

  it('says each sign-up step and sends the focus to its question', async () => {
    jest.spyOn(api, 'get').mockRejectedValue(new Error('down'));
    const tree = await render(inScreen(SignUp));
    const fields = () =>
      tree.root.findAll(node => (node.type as unknown) === 'TextInput');
    // Something is missing: the step stays, and nothing is said of it.
    await press(tree, 'Continuar');
    expect(said).toEqual([]);

    const values = ['maria', 'maria@example.com', '', 'segredo1'];
    for (let index = 0; index < values.length; index++) {
      await act(async () =>
        fields()[index]!.props.onChangeText?.(values[index]),
      );
    }
    await press(tree, 'Li e aceito a política de privacidade');
    await press(tree, 'Continuar');
    expect(said).toEqual(['Passo 2 de 5']);
    expect(focused).toEqual([
      'focus Qual linguagem de programação você quer aprender?',
    ]);
    act(() => tree.unmount());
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
