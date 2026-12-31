/* eslint-disable react-native/no-inline-styles */
import React, {useState} from 'react';
import {showToast} from '../../utils/toast';
import {
  FlatList,
  KeyboardAvoidingView,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';

import {STUDENT_ID, useChatProvider} from '../../modules/Chat/hooks/useMessage';
import {useArriving} from '../../modules/Chat/hooks/useArriving';
import {useSpokenMessages} from '../../modules/Chat/hooks/useSpokenMessages';
import {MessageRow} from '../../modules/Chat/components/MessageRow';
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
import {ChatHeader} from '../../modules/Chat/components/ChatHeader';
import LoadingBotResponse from '../../modules/Chat/components/LoadinBotResponse';
import {ChatStackParamList} from '../../routes/chat.stack.routes';
import {ChatWrapper, OfflineNotice, QuestionsLeft} from './styles';
import {t} from '../../i18n';
import {useConfirmDialog} from '../../components/ConfirmDialog';
import {useMotion} from '../../hooks/useMotion';
import {useStableCallback} from '../../hooks/useStableCallback';
import {Announced} from '../../components/Announced';
import {Fade} from '../../components/Fade';
import {ReportAnswerDialog} from '../../modules/Chat/components/ReportAnswer';
import {ReportReason} from '../../modules/Chat/service/chat-service';
import {Message} from '../../models/message';
import {ConnectionError} from '../../models/connection-error';

// With a large font the replies scroll in this much of the screen, so the
// answer they reply to stays in view.
const REPLIES_SHARE = 0.3;

/** What the student reads under the conversation, once few are left. */
export const questionsLeftText = (left?: number): string => {
  if (left === undefined) {
    return '';
  }
  if (left <= 0) {
    return t('chat.noQuestionsLeft');
  }
  return left === 1
    ? t('chat.lastQuestion')
    : t('chat.questionsLeft', {count: left});
};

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
    questionsLeft,
    setCurrentMessage,
    sendMessage,
    resendMessage,
    reportAnswer,
    startNewConversation,
  } = useChatProvider();
  // Stable, so the memoized message rows don't render again on its account.
  const resend = useStableCallback(resendMessage);
  // The answer whose report dialog is open.
  const [reporting, setReporting] = useState<Message | null>(null);
  const report = useStableCallback((message: Message) => setReporting(message));

  const sendReport = async (reason: ReportReason) => {
    const answer = reporting;
    setReporting(null);
    if (!answer) {
      return;
    }
    try {
      await reportAnswer(answer, reason);
      showToast({
        type: 'success',
        title: t('chat.report.sent'),
      });
    } catch (err) {
      showToast({
        type: 'error',
        title:
          err instanceof ConnectionError
            ? t('common.noConnection')
            : t('common.error'),
        message: t('chat.report.failed'),
      });
    }
  };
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

  // Stable, so the memoized header doesn't render again on their account.
  const openHistory = useStableCallback(() =>
    navigation.navigate('ChatHistory'),
  );
  const newConversation = useStableCallback(confirmNewConversation);

  // The agent, then what the student is doing with it.
  const subtitle = [subjectLabel(subject), scenarioLabel(scenario)]
    .filter(Boolean)
    .join(' · ');

  const flatList = React.useRef<any>(null);
  const {reduced} = useMotion();
  const insets = useSafeAreaInsets();
  const {height, fontScale} = useWindowDimensions();
  // The scroll view's own end, not FlatList's: FlatList works it out from
  // the last message's height as last measured, which on Android lags
  // behind a reply that just grew (a code block landing), so the list
  // stopped short of it.
  const scrollToEnd = (animated = false) =>
    flatList?.current?.getScrollResponder()?.scrollToEnd({animated});

  // What is on screen when the chat opens appears at once; what comes
  // after fades in.
  const opened = React.useRef(false);
  React.useEffect(() => {
    opened.current = true;
  }, []);
  const arriving = useArriving(messages);
  const isFocused = useStableCallback(() => navigation.isFocused());
  useSpokenMessages(messages, loadingResponse, isFocused);

  // The list follows new messages only while the student is at the bottom.
  // Further up they are reading, so a new message shows the jump button.
  const atBottom = React.useRef(true);
  const [showJump, setShowJump] = React.useState(false);
  const seen = React.useRef(messages.length);
  // Only the student's own drags and flings leave the bottom; the list's
  // smooth scroll to a new message passes over it too. Where a drag or a
  // fling stops decides; Android doesn't always report the end of a fling.
  const dragging = React.useRef(false);
  const flinging = React.useRef(false);
  const settle = ({nativeEvent}: {nativeEvent: any}) => {
    atBottom.current = isNearBottom(nativeEvent);
    if (atBottom.current) {
      setShowJump(false);
    }
  };
  // A whole conversation landing (the chat opening, a conversation from the
  // history, starting over) shows its end at once instead of scrolling
  // through it.
  const instantUntil = React.useRef(Date.now() + 500);
  const follow = () =>
    atBottom.current &&
    scrollToEnd(!reduced && Date.now() > instantUntil.current);

  const goToEnd = (animated = false) => {
    atBottom.current = true;
    flinging.current = false;
    setShowJump(false);
    scrollToEnd(animated);
  };

  React.useEffect(() => {
    const added = messages.length - seen.current;
    seen.current = messages.length;
    if (added === 0) {
      return;
    }
    // A conversation opening or starting over: its end, at once. A pick or
    // the student's own message: back to the newest message.
    const last = messages[messages.length - 1];
    if (arriving.size === 0) {
      instantUntil.current = Date.now() + 500;
      goToEnd();
    } else if (added !== 1 || last?.author.id === STUDENT_ID) {
      goToEnd(!reduced);
    } else if (!atBottom.current) {
      setShowJump(true);
    }
    // goToEnd only touches refs and state setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  // Edge-to-edge (RN 0.81) stops Android from resizing the window for the
  // keyboard, so the screen makes room for it itself on both platforms. The
  // keyboard's position counts from the top of the window, but this view
  // starts below the status bar (App.tsx pads it): the offset is that gap.
  return (
    <KeyboardAvoidingView
      style={{flex: 1}}
      behavior="padding"
      keyboardVerticalOffset={insets.top}>
      <ChatWrapper>
        <ChatHeader
          topic={topic}
          subtitle={subtitle}
          subject={subject}
          newDisabled={loadingResponse}
          onHistory={openHistory}
          onNewConversation={newConversation}
        />

        <Announced>
          <Fade visible={!online} appear={opened.current}>
            <OfflineNotice>{t('chat.offline')}</OfflineNotice>
          </Fade>
        </Announced>

        <View style={{flex: 1}}>
          <FlatList
            style={{flex: 1}}
            ref={flatList}
            contentContainerStyle={{paddingVertical: 16}}
            // New content: a smooth scroll to it (A-5), or at once with
            // Reduce motion on.
            onContentSizeChange={follow}
            // Quick replies or the keyboard take room from the list; the
            // newest message stays in view. The same scroll as above, so it
            // takes over one already running towards the old end.
            onLayout={follow}
            onScrollBeginDrag={() => {
              dragging.current = true;
              flinging.current = false;
            }}
            onScrollEndDrag={event => {
              dragging.current = false;
              flinging.current = true;
              settle(event);
            }}
            onMomentumScrollEnd={event => {
              if (flinging.current) {
                flinging.current = false;
                settle(event);
              }
            }}
            onScroll={({nativeEvent}) => {
              if (isNearBottom(nativeEvent)) {
                atBottom.current = true;
                setShowJump(false);
              } else if (dragging.current) {
                atBottom.current = false;
              }
            }}
            scrollEventThrottle={100}
            data={messages}
            renderItem={({item}) => (
              <MessageRow
                item={item}
                appear={arriving.has(item.id)}
                onResend={resend}
                onReport={report}
              />
            )}
            keyExtractor={message => message.id}
            // The reply takes its place, so it goes at once.
            ListFooterComponent={
              <>
                <Announced>
                  <Fade visible={waitingForTutor} exit={false}>
                    <LoadingBotResponse />
                  </Fade>
                </Announced>
                {/* In the list, so with a large font it scrolls too. */}
                <Announced>
                  <Fade
                    visible={questionsLeft !== undefined}
                    appear={opened.current}>
                    <QuestionsLeft>
                      {questionsLeftText(questionsLeft)}
                    </QuestionsLeft>
                  </Fade>
                </Announced>
              </>
            }
          />
          <JumpToLatest visible={showJump} onPress={() => goToEnd(!reduced)} />
        </View>

        {/* With the keyboard up the choices don't all fit: they shrink and
            scroll, so the message field stays above the keyboard. */}
        <View style={{flexShrink: 1, justifyContent: 'flex-end', marginTop: 8}}>
          {canPickSubject ? (
            <Fade key="subject" appear={opened.current} style={{flexShrink: 1}}>
              <ScrollView
                style={{flexGrow: 0}}
                keyboardShouldPersistTaps="handled">
                <SubjectPicker onPick={pickSubject} />
              </ScrollView>
            </Fade>
          ) : canPickScenario ? (
            <Fade
              key="scenario"
              appear={opened.current}
              style={{flexShrink: 1}}>
              <ScrollView
                style={{flexGrow: 0}}
                keyboardShouldPersistTaps="handled">
                <ScenarioPicker onPick={pickScenario} />
              </ScrollView>
            </Fade>
          ) : (
            // In with each reply. They go at once when the student sends: a
            // fade out frees their room 200 ms later, and the conversation
            // jumped a second time.
            <Fade
              key="replies"
              visible={!loadingResponse}
              appear={opened.current}
              exit={false}
              style={{flexShrink: 1}}>
              <ScrollView
                style={{
                  flexGrow: 0,
                  maxHeight: fontScale > 1 ? height * REPLIES_SHARE : undefined,
                }}
                keyboardShouldPersistTaps="handled">
                {!!suggestedSubject && (
                  <SubjectSuggestion
                    subject={suggestedSubject}
                    onPress={openSuggestedSubject}
                  />
                )}
                <QuickReplies replies={quickReplies} onSelect={sendMessage} />
              </ScrollView>
            </Fade>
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
      <ReportAnswerDialog
        visible={!!reporting}
        onChoose={sendReport}
        onCancel={() => setReporting(null)}
      />
    </KeyboardAvoidingView>
  );
}
