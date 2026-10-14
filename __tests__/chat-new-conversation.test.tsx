import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Text, TouchableOpacity} from 'react-native';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';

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

import {ConfirmDialog} from '../src/components/ConfirmDialog';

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

  const dialog = () => tree.root.findAllByType(ConfirmDialog)[0]?.props;
  const header = () =>
    tree.root
      .findAllByType(Text)
      .find(n => n.props.numberOfLines === 1)!.props.children;

  // Unmount so the list's pending render timers don't fire after the test.
  afterEach(() => {
    act(() => tree?.unmount());
  });

  beforeEach(() => {
    jest.restoreAllMocks();
    mockStart.mockClear();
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
});
