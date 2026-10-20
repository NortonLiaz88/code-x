/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  TouchableOpacity,
  View,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {Clock, MessageAdd} from 'iconsax-react-native';

import {STUDENT_ID, useChatProvider} from '../../modules/Chat/hooks/useMessage';
import {MessageHandler} from '../../modules/Chat/components/MessageHandler';
import {InputMessage} from '../../modules/Chat/components/InputMessage';
import {QuickReplies} from '../../modules/Chat/components/QuickReplies';
import {
  ScenarioPicker,
  scenarioLabel,
} from '../../modules/Chat/components/ScenarioPicker';
import {
  SubjectPicker,
  SubjectSuggestion,
  subjectLabel,
} from '../../modules/Chat/components/SubjectPicker';
import {
  JumpToLatest,
  isNearBottom,
} from '../../modules/Chat/components/JumpToLatest';
import LoadingBotResponse from '../../modules/Chat/components/LoadinBotResponse';
import {ChatStackParamList} from '../../routes/chat.stack.routes';
import {
  AvatarWrapper,
  ChatWrapper,
  HeaderActions,
  HeaderSubtitle,
  HeaderText,
  HeaderTitle,
  HeaderWrapper,
  OfflineNotice,
} from './styles';
import {t} from '../../i18n';
import {useConfirmDialog} from '../../components/ConfirmDialog';
import {useMotion} from '../../hooks/useMotion';

export default function Chat() {
  const navigation =
    useNavigation<NativeStackNavigationProp<ChatStackParamList>>();
  const {
    topic,
    scenario,
    canPickScenario,
    pickScenario,
    subject,
    suggestedSubject,
    canPickSubject,
    pickSubject,
    openSuggestedSubject,
    messages,
    quickReplies,
    currentMessage,
    online,
    loadingResponse,
    waitingForTutor,
    setCurrentMessage,
    sendMessage,
    startNewConversation,
  } = useChatProvider();
  const {confirm, dialog} = useConfirmDialog();

  // Ask before leaving a conversation that has something in it; an empty
  // one (only the greeting) starts over right away.
  const confirmNewConversation = () => {
    const hasDraft = currentMessage.trim().length > 0;
    if (messages.length <= 1 && !hasDraft) {
      startNewConversation();
      return;
    }
    const message = hasDraft
      ? `${t('chat.newConversationMessage')} ${t('chat.newConversationDraft')}`
      : t('chat.newConversationMessage');
    confirm({
      title: t('chat.newConversationTitle'),
      message,
      confirmText: t('chat.newConversationConfirm'),
      onConfirm: startNewConversation,
    });
  };

  // The agent, then what the student is doing with it.
  const subtitle = [subjectLabel(subject), scenarioLabel(scenario)]
    .filter(Boolean)
    .join(' · ');

  const flatList = React.useRef<any>(null);
  const {reduced} = useMotion();
  // Jump to the newest message without an animated scroll.
  const scrollToEnd = (animated = false) =>
    flatList?.current?.scrollToEnd({animated});

  // The list follows new messages only while the student is at the bottom.
  // Further up they are reading, so a new message shows the jump button.
  const atBottom = React.useRef(true);
  const [showJump, setShowJump] = React.useState(false);
  const seen = React.useRef(messages.length);

  const goToEnd = (animated = false) => {
    atBottom.current = true;
    setShowJump(false);
    scrollToEnd(animated);
  };

  React.useEffect(() => {
    const added = messages.length - seen.current;
    seen.current = messages.length;
    if (added === 0) {
      return;
    }
    // A conversation opening or starting over, several messages at once, or
    // the student's own message: back to the newest message.
    const last = messages[messages.length - 1];
    if (added !== 1 || last?.author.id === STUDENT_ID) {
      goToEnd();
    } else if (!atBottom.current) {
      setShowJump(true);
    }
    // goToEnd only touches refs and state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  // Edge-to-edge (RN 0.81) stops Android from resizing the window for the
  // keyboard, so the screen makes room for it itself on both platforms.
  return (
    <KeyboardAvoidingView style={{flex: 1}} behavior="padding">
      <ChatWrapper>
        <HeaderWrapper>
          <AvatarWrapper>
            <Image
              style={{flex: 1, resizeMode: 'center', borderRadius: 32}}
              source={require('../../assets/images/chat/avatar.png')}
            />
          </AvatarWrapper>
          <HeaderText>
            <HeaderTitle numberOfLines={1}>
              {topic || t('chat.title')}
            </HeaderTitle>
            {!!subtitle && (
              <HeaderSubtitle numberOfLines={1}>{subtitle}</HeaderSubtitle>
            )}
          </HeaderText>
          <HeaderActions>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t('chat.history')}
              onPress={() => navigation.navigate('ChatHistory')}>
              <Clock color="#fff" size={28} />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t('chat.newConversation')}
              disabled={loadingResponse}
              onPress={confirmNewConversation}>
              <MessageAdd color="#fff" size={28} />
            </TouchableOpacity>
          </HeaderActions>
        </HeaderWrapper>

        {!online && (
          <OfflineNotice accessibilityLiveRegion="polite">
            {t('chat.offline')}
          </OfflineNotice>
        )}

        <View style={{flex: 1}}>
          <FlatList
            style={{flex: 1}}
            ref={flatList}
            contentContainerStyle={{paddingVertical: 16}}
            onContentSizeChange={() => atBottom.current && scrollToEnd()}
            onScroll={({nativeEvent}) => {
              atBottom.current = isNearBottom(nativeEvent);
              if (atBottom.current) {
                setShowJump(false);
              }
            }}
            scrollEventThrottle={100}
            data={messages}
            renderItem={({item}) => <MessageHandler item={item} />}
            keyExtractor={message => message.id}
            ListFooterComponent={
              waitingForTutor ? <LoadingBotResponse /> : null
            }
          />
          <JumpToLatest visible={showJump} onPress={() => goToEnd(!reduced)} />
        </View>

        <View style={{justifyContent: 'flex-end', marginTop: 8}}>
          {canPickSubject ? (
            <SubjectPicker onPick={pickSubject} />
          ) : canPickScenario ? (
            <ScenarioPicker onPick={pickScenario} />
          ) : (
            !loadingResponse && (
              <>
                {!!suggestedSubject && (
                  <SubjectSuggestion
                    subject={suggestedSubject}
                    onPress={openSuggestedSubject}
                  />
                )}
                <QuickReplies replies={quickReplies} onSelect={sendMessage} />
              </>
            )
          )}
          <InputMessage
            currentMessage={currentMessage}
            disabled={loadingResponse}
            handleFocus={() => goToEnd()}
            handleAddNewMessage={() => sendMessage()}
            handleMessageChange={setCurrentMessage}
          />
        </View>
      </ChatWrapper>
      {dialog}
    </KeyboardAvoidingView>
  );
}
