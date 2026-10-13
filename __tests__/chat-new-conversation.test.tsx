import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Alert, TouchableOpacity} from 'react-native';
import {beforeEach, describe, expect, it, jest} from '@jest/globals';

const mockStart = jest.fn();
let mockChat: any;
jest.mock('react-native-keyboard-aware-scroll-view', () => {
  const {FlatList} = require('react-native');
  return {KeyboardAwareFlatList: FlatList};
});
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({navigate: jest.fn()}),
}));
jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('../src/modules/Chat/components/LoadinBotResponse', () => () => null);
jest.mock('../src/modules/Chat/components/MessageHandler', () => ({
  MessageHandler: () => null,
}));
jest.mock('../src/modules/Chat/hooks/useMessage', () => ({
  useChatProvider: () => mockChat,
}));

const message = (id: string) => ({id, text: id, author: {id: 'tutor'}});

describe('Chat new conversation button', () => {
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
    const Chat = require('../src/screens/Chat').default;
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

  beforeEach(() => {
    jest.restoreAllMocks();
    mockStart.mockClear();
  });

  it('starts right away when only the greeting is on screen', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render({});
    pressNew();
    expect(alert).not.toHaveBeenCalled();
    expect(mockStart).toHaveBeenCalled();
  });

  it('asks first when the conversation has messages', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render({messages: [message('greeting'), message('question')]});
    pressNew();
    expect(mockStart).not.toHaveBeenCalled();

    const [title, , actions] = alert.mock.calls[0] as any;
    expect(title).toBe('Começar uma conversa nova?');
    act(() => actions.find((a: any) => a.text === 'Começar').onPress());
    expect(mockStart).toHaveBeenCalled();
  });

  it('warns that a half-written question will be cleared', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render({currentMessage: 'O que é uma fila'});
    pressNew();
    const [, text] = alert.mock.calls[0] as any;
    expect(text).toContain('será apagado');
  });
});
