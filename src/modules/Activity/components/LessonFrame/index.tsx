import React, {useEffect, useRef} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';

import {AppHeader} from '../../../../components/AppHeader';
import DefaultButton from '../../../../components/DefaultButton';
import {Pulse} from '../../../../components/Pulse';
import {useMotion} from '../../../../hooks/useMotion';
import {t} from '../../../../i18n';
import theme from '../../../../styles/theme';
import {translateConcepts} from '../../../../utils/programming';
import {LessonState} from '../../hooks/use-lesson';
import {AnswerResult} from '../../models/lesson';
import {parseLessonCode} from '../../utils/lesson-code';
import {wrongAnswerFeedback} from '../../utils/wrong-answer';
import {LessonCode} from '../LessonCode';
import {ResultPanel} from '../ResultPanel';

interface MessageProps {
  text: string;
  loading?: boolean;
  action?: {title: string; onPress: () => void};
}

/** A screen-wide message: loading, or what went wrong and what to do. */
const Message: React.FC<MessageProps> = ({text, loading, action}) => (
  <View style={styles.message}>
    {loading && <Pulse color={theme.colors.brand} announce={false} />}
    <Text
      style={styles.messageText}
      accessibilityLiveRegion={loading ? 'polite' : 'none'}>
      {text}
    </Text>
    {action && (
      <DefaultButton
        type="SECONDARY"
        title={action.title}
        onPress={action.onPress}
        style={styles.messageButton}
      />
    )}
  </View>
);

interface FrameProps {
  /** What the header's back arrow does. */
  onBack: () => void;
  subtitle?: string;
  children: React.ReactNode;
}

/** The header and ground every lesson screen shares. */
export const LessonScreen: React.FC<FrameProps> = ({
  onBack,
  subtitle,
  children,
}) => (
  <View style={styles.screen}>
    <AppHeader title={t('lesson.title')} subtitle={subtitle} onBack={onBack} />
    {children}
  </View>
);

/** For a kind of lesson the app can't show yet, such as code ordering. */
export const LessonUnavailable: React.FC<{onBack: () => void}> = ({onBack}) => (
  <Message
    text={t('lesson.unavailable')}
    action={{title: t('lesson.backToLessons'), onPress: onBack}}
  />
);

interface Props {
  state: LessonState;
  /** The answer as it stands, or null while there is nothing to send. */
  response: string | null;
  /** One line that says how to answer this kind of lesson. */
  instruction: string;
  onBack: () => void;
  /** After a right answer, with what the API graded. */
  onContinue: (result: AnswerResult) => void;
  /** The controls that build the answer. */
  children: React.ReactNode;
}

/**
 * A lesson from top to bottom, the same for every kind: header, question,
 * code, the answer controls and what happened to the last answer, all in
 * one scrolling column, and one main button fixed at the bottom. While
 * the lesson loads or fails to load, a message takes the place of all
 * that, with a way to try again.
 */
export const LessonFrame: React.FC<Props> = ({
  state,
  response,
  instruction,
  onBack,
  onContinue,
  children,
}) => {
  const {phase, lesson, status, result} = state;
  // A second tap on Continue must not open a second result screen.
  const left = useRef(false);

  // The result is the last thing in the scrolling part, so it never
  // pushes the button off a small screen or a large font. When it
  // appears, the screen scrolls down to it: at once with Reduce motion on.
  const {reduced} = useMotion();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const resultPending = useRef(false);
  const hasResult =
    status === 'correct' || status === 'notYet' || status === 'sendFailed';
  useEffect(() => {
    resultPending.current = hasResult;
  }, [hasResult]);
  const showResult = () => {
    if (resultPending.current) {
      resultPending.current = false;
      scroll.current?.scrollToEnd({animated: !reduced});
    }
  };

  const topic = lesson?.topic ? translateConcepts(lesson.topic) : undefined;
  const code = phase === 'ready' ? parseLessonCode(lesson?.code) : null;
  const wrong =
    status === 'notYet' && lesson ? wrongAnswerFeedback(lesson) : null;

  return (
    <LessonScreen onBack={onBack} subtitle={topic}>
      {phase === 'loading' && <Message loading text={t('lesson.loading')} />}

      {phase === 'loadFailed' && (
        <Message
          text={t('lesson.loadFailed')}
          action={{title: t('common.tryAgain'), onPress: state.reload}}
        />
      )}

      {phase === 'unavailable' && <LessonUnavailable onBack={onBack} />}

      {phase === 'ready' && lesson && (
        <>
          <ScrollView
            ref={scroll}
            style={styles.scroll}
            contentContainerStyle={styles.content}
            onContentSizeChange={showResult}>
            <Text style={styles.question}>{lesson.question}</Text>
            {code && <LessonCode code={code.code} />}
            <Text style={styles.instruction}>{instruction}</Text>
            {children}

            {status === 'correct' && (
              <ResultPanel
                kind="correct"
                title={t('lesson.result.correct')}
                body={t('lesson.result.correctBody')}
              />
            )}
            {wrong && <ResultPanel kind="notYet" {...wrong} />}
            {status === 'sendFailed' && (
              <ResultPanel
                kind="sendFailed"
                title={t('lesson.result.sendFailedTitle')}
                body={t('lesson.result.sendFailed')}
              />
            )}
          </ScrollView>

          <View style={styles.footer}>
            {status === 'correct' && result ? (
              <DefaultButton
                type="PRIMARY"
                title={t('common.continue')}
                onPress={() => {
                  if (!left.current) {
                    left.current = true;
                    onContinue(result);
                  }
                }}
                testID="lesson-continue"
              />
            ) : (
              <DefaultButton
                type="PRIMARY"
                title={t('lesson.send')}
                loading={status === 'sending'}
                disabled={response === null}
                onPress={() => response !== null && state.send(response)}
                testID="lesson-send"
              />
            )}
          </View>
        </>
      )}
    </LessonScreen>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.ground,
  },
  message: {
    alignItems: 'center',
    gap: theme.spacing.l,
    padding: theme.spacing.xl,
  },
  messageText: {
    ...theme.type.body,
    color: theme.colors.text,
    textAlign: 'center',
  },
  messageButton: {
    width: 'auto',
    alignSelf: 'center',
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: theme.spacing.l,
    padding: theme.spacing.l,
  },
  question: {
    ...theme.type.heading,
    color: theme.colors.ink,
  },
  instruction: {
    ...theme.type.body,
    color: theme.colors.text,
  },
  footer: {
    gap: theme.spacing.m,
    padding: theme.spacing.l,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
});
