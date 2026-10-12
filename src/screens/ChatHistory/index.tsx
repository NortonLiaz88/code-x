import React from 'react';
import {SectionList, TouchableOpacity} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {ArrowLeft2} from 'iconsax-react-native';

import {useChatProvider} from '../../modules/Chat/hooks/useMessage';
import {
  ChatConversation,
  ConversationSection,
  groupByTopic,
} from '../../modules/Chat/models/chat';
import {listConversations} from '../../modules/Chat/service/chat-service';
import {ChatStackParamList} from '../../routes/chat.stack.routes';
import {
  ConversationDate,
  ConversationItem,
  EmptyText,
  HeaderTitle,
  HeaderWrapper,
  RetryButton,
  RetryText,
  ScreenWrapper,
  SectionTitle,
} from './styles';
import {t} from '../../i18n';

type State = 'loading' | 'ready' | 'error';

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

export function ChatHistory() {
  const navigation =
    useNavigation<NativeStackNavigationProp<ChatStackParamList>>();
  const {openConversation} = useChatProvider();
  const [sections, setSections] = React.useState<ConversationSection[]>([]);
  const [state, setState] = React.useState<State>('loading');

  const load = React.useCallback(async () => {
    setState('loading');
    try {
      setSections(groupByTopic(await listConversations()));
      setState('ready');
    } catch {
      setState('error');
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [load]),
  );

  const open = async (conversation: ChatConversation) => {
    try {
      await openConversation(conversation);
      navigation.navigate('ChatHome');
    } catch {
      setState('error');
    }
  };

  return (
    <ScreenWrapper>
      <HeaderWrapper>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={() => navigation.goBack()}>
          <ArrowLeft2 color="#fff" size={28} />
        </TouchableOpacity>
        <HeaderTitle>{t('chatHistory.title')}</HeaderTitle>
      </HeaderWrapper>

      {state === 'loading' && <EmptyText>{t('chatHistory.loading')}</EmptyText>}

      {state === 'error' && (
        <>
          <EmptyText>{t('chatHistory.loadFailed')}</EmptyText>
          <RetryButton accessibilityRole="button" onPress={load}>
            <RetryText>{t('common.tryAgain')}</RetryText>
          </RetryButton>
        </>
      )}

      {state === 'ready' && (
        <SectionList
          sections={sections}
          keyExtractor={item => item.referenceId}
          renderSectionHeader={({section}) => (
            <SectionTitle accessibilityRole="header">
              {section.title}
            </SectionTitle>
          )}
          renderItem={({item}) => (
            <ConversationItem
              accessibilityRole="button"
              accessibilityLabel={t('chatHistory.open', {
                date: formatDate(item.lastMessageAt),
              })}
              onPress={() => open(item)}>
              <ConversationDate>
                {formatDate(item.lastMessageAt)}
              </ConversationDate>
            </ConversationItem>
          )}
          ListEmptyComponent={<EmptyText>{t('chatHistory.empty')}</EmptyText>}
        />
      )}
    </ScreenWrapper>
  );
}
