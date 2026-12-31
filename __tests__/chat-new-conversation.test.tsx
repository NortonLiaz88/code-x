import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {
  Dimensions,
  KeyboardAvoidingView,
  Text,
  TouchableOpacity,
} from 'react-native';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

const mockStart = jest.fn();
let mockChat: any;
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({navigate: jest.fn(), isFocused: () => true}),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 34, right: 0, bottom: 15, left: 0}),
}));
jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('../src/modules/Chat/components/LoadinBotResponse', () => () => null);
jest.mock('../src/modules/Chat/components/MessageHandler', () => ({
  MessageHandler: () => null,
}));
jest.mock('../src/modules/Chat/hooks/useMessage', () => ({
  useChatProvider: () => mockChat,
}));

import {ConfirmDialog} from '../src/components/ConfirmDialog';
// Loaded once at the top, not inside the first test: the chat screen's
// module graph is large, and on a cold CI runner loading it took longer
// than a test's 5 s timeout.
import Chat from '../src/screens/Chat';

const message = (id: string) => ({id, text: id, author: {id: 'tutor'}});

describe('Chat new conversation button', () => {
  // The first render still loads the screen's lazy parts (about 4 s cold
  // here); CI runners can be slower.
  jest.setTimeout(15000);

  let tree: renderer.ReactTestRenderer;
  const render = async (chat: Partial<typeof mockChat>) => {
    mockChat = {
      topic: '',
      messages: [message('greeting')],
      quickReplies: [],
      currentMessage: '',
      online: true,
      loadingResponse: false,
      waitingForTutor: false,
      setCurrentMessage: jest.fn(),
      sendMessage: jest.fn(),
      startNewConversation: mockStart,
      ...chat,
    };
    await act(async () => {
      tree = renderer.create(<Chat />);
    });
  };
  const pressNew = () =>
    act(() =>
      tree.root
        .findAllByType(TouchableOpacity)
        .find(b => b.props.accessibilityLabel === 'Nova conversa')!
        .props.onPress(),
    );

  const dialog = () => tree.root.findAllByType(ConfirmDialog)[0]?.props;
  const header = () =>
    tree.root.findAllByType(Text).find(n => n.props.numberOfLines === 1)!.props
      .children;

  // Unmount so the list's pending render timers don't fire after the test.
  afterEach(() => {
    act(() => tree?.unmount());
  });

  beforeEach(() => {
    jest.restoreAllMocks();
    mockStart.mockClear();
    // At the normal font size each text of the header has one line.
    jest
      .spyOn(Dimensions, 'get')
      .mockReturnValue({width: 360, height: 800, scale: 2, fontScale: 1});
  });

  // The screen starts below the status bar; without the offset the keyboard
  // covers the message field by the status bar's height.
  it('leaves room for the status bar when the keyboard opens', async () => {
    await render({});
    expect(
      tree.root.findByType(KeyboardAvoidingView).props.keyboardVerticalOffset,
    ).toBe(34);
  });

  it('starts right away when only the greeting is on screen', async () => {
    await render({});
    pressNew();
    expect(dialog()).toBeUndefined();
    expect(mockStart).toHaveBeenCalled();
  });

  it('asks first when the conversation has messages', async () => {
    await render({messages: [message('greeting'), message('question')]});
    pressNew();
    expect(mockStart).not.toHaveBeenCalled();

    expect(dialog().title).toBe('Começar uma conversa nova?');
    expect(dialog().confirmText).toBe('Começar');
    act(() => dialog().onConfirm());
    expect(mockStart).toHaveBeenCalled();
  });

  it('warns that a half-written question will be cleared', async () => {
    await render({currentMessage: 'O que é uma fila'});
    pressNew();
    expect(dialog().message).toContain('será apagado');
  });

  it('says Chat until the tutor names the subject', async () => {
    await render({});
    expect(header()).toBe('Chat');
    act(() => tree.unmount());
    await render({topic: 'Filas'});
    expect(header()).toBe('Filas');
  });

  it('shows the five scenarios on a new chat and sends the pick', async () => {
    const pickScenario = jest.fn();
    await render({canPickScenario: true, pickScenario});
    const choices = tree.root
      .findAllByType(TouchableOpacity)
      .filter(b => b.props.accessibilityRole === 'button')
      .map(b => b.props.accessibilityLabel);
    expect(choices).toEqual(
      expect.arrayContaining([
        'Entender um conceito',
        'Entender um código',
        'Resolver um erro',
        'Planejar um exercício',
        'Praticar',
      ]),
    );
    act(() =>
      tree.root
        .findAllByType(TouchableOpacity)
        .find(b => b.props.accessibilityLabel === 'Resolver um erro')!
        .props.onPress(),
    );
    expect(pickScenario).toHaveBeenCalledWith('fix_error');
  });

  it('names the scenario under the title', async () => {
    await render({topic: 'Variáveis', scenario: 'fix_error'});
    const texts = tree.root
      .findAllByType(Text)
      .filter(n => n.props.numberOfLines === 1)
      .map(n => n.props.children);
    expect(texts).toEqual(['Variáveis', 'Resolver um erro']);
  });

  it('names the agent and the scenario under the title', async () => {
    await render({
      topic: 'Pilhas',
      subject: 'data_structures',
      scenario: 'concept',
    });
    const texts = tree.root
      .findAllByType(Text)
      .filter(n => n.props.numberOfLines === 1)
      .map(n => n.props.children);
    expect(texts).toEqual([
      'Pilhas',
      'Estruturas de dados · Entender um conceito',
    ]);
  });

  it('asks for the agent first on a new chat and sends the pick', async () => {
    const pickSubject = jest.fn();
    await render({canPickSubject: true, canPickScenario: false, pickSubject});
    const choices = tree.root
      .findAllByType(TouchableOpacity)
      .filter(b => b.props.accessibilityRole === 'button')
      .map(b => b.props.accessibilityLabel);
    expect(choices).toEqual(
      expect.arrayContaining([
        'Fundamentos',
        'Estruturas de dados',
        'Algoritmos',
        'Recursão e programação dinâmica',
      ]),
    );
    expect(choices).not.toContain('Resolver um erro');
    act(() =>
      tree.root
        .findAllByType(TouchableOpacity)
        .find(b => b.props.accessibilityLabel === 'Algoritmos')!
        .props.onPress(),
    );
    expect(pickSubject).toHaveBeenCalledWith('algorithms');
  });

  it('offers a chat with the agent the tutor pointed to', async () => {
    const openSuggestedSubject = jest.fn();
    await render({suggestedSubject: 'recursion_dp', openSuggestedSubject});
    act(() =>
      tree.root
        .findAllByType(TouchableOpacity)
        .find(
          b =>
            b.props.accessibilityLabel ===
            'Abrir conversa com Recursão e programação dinâmica',
        )!
        .props.onPress(),
    );
    expect(openSuggestedSubject).toHaveBeenCalled();
  });
});
