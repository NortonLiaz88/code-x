import React from 'react';
import {FlatList, Text} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';

import {useChatProvider} from '../../modules/Chat/hooks/useMessage';
import {
  ChatConversation,
  conversationTitle,
  ConversationSection,
  groupByDay,
} from '../../modules/Chat/models/chat';
import {listConversations} from '../../modules/Chat/service/chat-service';
import {ChatStackParamList} from '../../routes/chat.stack.routes';
import {
  ListContent,
  MessageStyle,
  RetryButton,
  RetryText,
  ScreenWrapper,
} from './styles';
import {ListGroup, ListRow} from '../../components/List';
import {AgentIcon} from '../../components/AgentIcon';
import Logi from '../../components/Logi';
import {subjectLabel} from '../../modules/Chat/components/SubjectPicker';
import {t} from '../../i18n';
import {AppHeader} from '../../components/AppHeader';
import {useStableCallback} from '../../hooks/useStableCallback';
import {useReadWhenReady} from '../../hooks/useScreenTitle';
import {announce} from '../../utils/screenReader';

type State = 'loading' | 'ready' | 'error';

// The time of the last message, "14:52". Built by hand: one Intl
// formatter per row is slow on Hermes.
const formatTime = (value: string) => {
  const date = new Date(value);
  const two = (n: number) => `${n}`.padStart(2, '0');
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
};

interface RowProps {
  item: ChatConversation;
  onOpen: (conversation: ChatConversation) => void;
}

/**
 * One conversation: the agent's shape, what the student asked, and the
 * agent (or topic) with the time. Memoized: it renders again only when it
 * changes.
 */
const ConversationRow = React.memo(({item, onOpen}: RowProps) => {
  const subject = item.subject || '';
  const about = subjectLabel(subject) || item.topic?.trim();
  const caption = [about, formatTime(item.lastMessageAt)]
    .filter(Boolean)
    .join(' · ');
  return (
    <ListRow
      leading={
        subject ? <AgentIcon subject={subject} size={36} /> : <Logi size={36} />
      }
      label={conversationTitle(item)}
      hint={caption}
      onPress={() => onOpen(item)}
      testID={`conversation-${item.referenceId}`}
    />
  );
});

export function ChatHistory() {
  const navigation =
    useNavigation<NativeStackNavigationProp<ChatStackParamList>>();
  const {openConversation} = useChatProvider();
  const [sections, setSections] = React.useState<ConversationSection[]>([]);
  const [state, setState] = React.useState<State>('loading');

  const start = useReadWhenReady<React.ComponentRef<typeof Text>>(
    state === 'ready',
  );
  const fail = React.useCallback(() => {
    setState('error');
    announce(t('chatHistory.loadFailed'));
  }, []);

  // With `keep` the list stays while a newer one loads, and also when that
  // fails: the student didn't ask for it.
  const load = React.useCallback(
    async (keep = false) => {
      if (!keep) {
        setState('loading');
      }
      try {
        setSections(groupByDay(await listConversations()));
        setState('ready');
      } catch {
        if (!keep) {
          fail();
        }
      }
    },
    [fail],
  );

  // Each time the screen comes into view, as from another tab.
  const listed = React.useRef(false);
  listed.current = state === 'ready';
  useFocusEffect(
    React.useCallback(() => {
      load(listed.current);
    }, [load]),
  );

  // Stable, so the memoized rows don't render again on its account.
  const open = useStableCallback(async (conversation: ChatConversation) => {
    try {
      await openConversation(conversation);
      navigation.popTo('ChatHome');
    } catch {
      fail();
    }
  });

  return (
    <ScreenWrapper>
      <AppHeader
        title={t('chatHistory.title')}
        onBack={() => navigation.goBack()}
      />

      {state === 'loading' && (
        <Text accessibilityLiveRegion="polite" style={MessageStyle}>
          {t('chatHistory.loading')}
        </Text>
      )}

      {state === 'error' && (
        <>
          <Text style={MessageStyle}>{t('chatHistory.loadFailed')}</Text>
          <RetryButton accessibilityRole="button" onPress={() => load()}>
            <RetryText>{t('common.tryAgain')}</RetryText>
          </RetryButton>
        </>
      )}

      {state === 'ready' && (
        // One card per day, its conversations as rows.
        <FlatList
          data={sections}
          keyExtractor={section => section.title}
          contentContainerStyle={ListContent}
          renderItem={({item: section, index}) => (
            <ListGroup
              title={section.title}
              titleRef={index ? undefined : start}>
              {section.data.map(conversation => (
                <ConversationRow
                  key={conversation.referenceId}
                  item={conversation}
                  onOpen={open}
                />
              ))}
            </ListGroup>
          )}
          ListEmptyComponent={
            <Text ref={start} style={MessageStyle}>
              {t('chatHistory.empty')}
            </Text>
          }
        />
      )}
    </ScreenWrapper>
  );
}
