import React, {useEffect, useRef, useState} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import {AppHeader} from '../../../../components/AppHeader';
import DefaultButton from '../../../../components/DefaultButton';
import {Pulse} from '../../../../components/Pulse';
import {
  RESTING_LOGI_HEIGHT,
  RestingLogi,
} from '../../../../components/RestingLogi';
import {useMotion} from '../../../../hooks/useMotion';
import {t} from '../../../../i18n';
import theme from '../../../../styles/theme';
import {translateConcepts} from '../../../../utils/programming';
import {LessonState} from '../../hooks/use-lesson';
import {AnswerResult} from '../../models/lesson';
import {parseLessonCode} from '../../utils/lesson-code';
import {shownAnswerFeedback} from '../../utils/wrong-answer';
import {AgentExplanation} from '../AgentExplanation';
import {LessonCode} from '../LessonCode';
import {ResultPanel} from '../ResultPanel';

/** The message while the lesson loads, at the top of the screen. */
const Loading: React.FC = () => (
  <View style={styles.loading}>
    <Pulse color={theme.colors.brand} announce={false} />
    <Text style={styles.messageText} accessibilityLiveRegion="polite">
      {t('lesson.loading')}
    </Text>
  </View>
);

// Below this height the drawing is too small to read, and goes away.
const ART_MIN_HEIGHT = 96;
// Under the drawing: the column's gap and 8 dp more, as in the design.
const ART_MARGIN = theme.spacing.s;
const NOTICE_PADDING_BOTTOM = 64;

interface NoticeProps {
  text: string;
  action: {title: string; onPress: () => void};
}

/**
 * What went wrong and what to do, in the centre of the screen under a
 * resting Logi. The drawing is decoration: on a short screen or with a
 * large font it shrinks to the room left by the words and the button, and
 * goes away when there is too little. The words and the button never
 * shrink; if even they don't fit, the screen scrolls.
 */
const Notice: React.FC<NoticeProps> = ({text, action}) => {
  const [room, setRoom] = useState<number | null>(null);
  const [words, setWords] = useState<number | null>(null);
  const artHeight =
    room === null || words === null
      ? RESTING_LOGI_HEIGHT
      : Math.min(
          RESTING_LOGI_HEIGHT,
          Math.floor(
            room -
              theme.spacing.xl -
              NOTICE_PADDING_BOTTOM -
              words -
              theme.spacing.l -
              ART_MARGIN,
          ),
        );

  return (
    <View
      style={styles.scroll}
      onLayout={event => setRoom(event.nativeEvent.layout.height)}
      testID="lesson-notice">
      <ScrollView contentContainerStyle={styles.notice}>
        {artHeight >= ART_MIN_HEIGHT && (
          <View style={styles.noticeArt}>
            <RestingLogi height={artHeight} testID="lesson-notice-art" />
          </View>
        )}
        <View
          style={styles.noticeWords}
          onLayout={event => setWords(event.nativeEvent.layout.height)}
          testID="lesson-notice-words">
          <Text style={styles.messageText}>{text}</Text>
          <DefaultButton
            type="SECONDARY"
            title={action.title}
            onPress={action.onPress}
            style={styles.messageButton}
          />
        </View>
      </ScrollView>
    </View>
  );
};

// The footer's buttons, from the design: 16 sp extra bold with 6 dp at
// each side. In Nunito ExtraBold their titles are 0.48 to 0.52 em wide
// for each character.
const BUTTON_FONT_SIZE = 16;
const BUTTON_EM_PER_CHARACTER = 0.5;
const BUTTON_PADDING = 6;

/**
 * Whether two buttons with these titles fit side by side, each on half
 * of the footer, with their titles on one line. They don't on a 320 dp
 * screen, nor with the font at 200 %: then they are stacked.
 */
export const fitSideBySide = (
  titles: string[],
  width: number,
  fontScale: number,
) => {
  const half =
    (width - 2 * theme.spacing.l - theme.spacing.m) / 2 - 2 * BUTTON_PADDING;
  return titles.every(
    title =>
      title.length * BUTTON_FONT_SIZE * fontScale * BUTTON_EM_PER_CHARACTER <=
      half,
  );
};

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
  <Notice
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
  /**
   * The shown right answer as code, when the controls can't hold it: no
   * option has that text, or the words can't build it. It then goes in
   * the message, so it is never left out.
   */
  shownCode?: string | null;
  /** The right answer as a screen reader says it. */
  spokenAnswer?: (answer: string) => string;
  /** The controls that build the answer. */
  children: React.ReactNode;
}

/**
 * A lesson from top to bottom, the same for every kind: header, question,
 * code, the answer controls and what happened to the last answer, all in
 * one scrolling column, and the buttons fixed at the bottom: Send, with
 * "Ver a resposta certa" beside it once the API allows it, or Continue
 * alone at the end. While the lesson loads or fails to load, a message
 * takes the place of all that, with a way to try again.
 */
export const LessonFrame: React.FC<Props> = ({
  state,
  response,
  instruction,
  onBack,
  onContinue,
  shownCode,
  spokenAnswer,
  children,
}) => {
  const {phase, lesson, status, result, wrong, revealFailed} = state;
  // A second tap on Continue must not open a second result screen.
  const left = useRef(false);
  const leave = (go: () => void) => {
    if (!left.current) {
      left.current = true;
      go();
    }
  };

  const {width, fontScale} = useWindowDimensions();
  const sideBySide = fitSideBySide(
    [t('lesson.send'), t('lesson.seeAnswer')],
    width,
    fontScale,
  );

  // The result is the last thing in the scrolling part, so it never
  // pushes the button off a small screen or a large font. When it
  // appears, the screen scrolls down to it: at once with Reduce motion on.
  const {reduced} = useMotion();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const resultPending = useRef(false);
  // Names what is under the answer, so a new message scrolls into view
  // also when another one was already there.
  const hasResult =
    status === 'correct' ||
    status === 'notYet' ||
    status === 'sendFailed' ||
    status === 'shown';
  const shownResult =
    hasResult || revealFailed ? `${status} ${revealFailed}` : '';
  useEffect(() => {
    resultPending.current = !!shownResult;
  }, [shownResult]);
  const showResult = () => {
    if (resultPending.current) {
      resultPending.current = false;
      scroll.current?.scrollToEnd({animated: !reduced});
    }
  };
  // The footer grows when the second button goes under Send, and would
  // cover the end of the message: the message comes back into view.
  const keepResultInView = () => {
    if (shownResult) {
      scroll.current?.scrollToEnd({animated: !reduced});
    }
  };

  const topic = lesson?.topic ? translateConcepts(lesson.topic) : undefined;
  const code = phase === 'ready' ? parseLessonCode(lesson?.code) : null;
  const shown = status === 'shown' ? shownAnswerFeedback() : null;

  return (
    <LessonScreen onBack={onBack} subtitle={topic}>
      {phase === 'loading' && <Loading />}

      {phase === 'loadFailed' && (
        <Notice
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
            onLayout={keepResultInView}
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
            {shown && (
              <ResultPanel
                kind="shown"
                title={shown.title}
                body={shown.body}
                code={shownCode ?? undefined}
              />
            )}
            {wrong && (
              <ResultPanel
                kind="notYet"
                title={wrong.title}
                body={wrong.body}
                hint={wrong.hint}
              />
            )}
            {wrong?.explanation && <AgentExplanation {...wrong.explanation} />}
            {status === 'sendFailed' && (
              <ResultPanel
                kind="sendFailed"
                title={t('lesson.result.sendFailedTitle')}
                body={t('lesson.result.sendFailed')}
              />
            )}
            {revealFailed && (
              <ResultPanel
                kind="revealFailed"
                title={t('lesson.result.revealFailedTitle')}
                body={t('lesson.result.revealFailed')}
              />
            )}
          </ScrollView>

          {status === 'correct' && result ? (
            <View style={styles.footer}>
              <DefaultButton
                type="PRIMARY"
                title={t('common.continue')}
                onPress={() => leave(() => onContinue(result))}
                testID="lesson-continue"
              />
            </View>
          ) : shown ? (
            // Nothing was earned, so there is no result to show: back to
            // the lesson path, where the next lesson is open.
            <View style={styles.footer}>
              <DefaultButton
                type="PRIMARY"
                title={t('common.continue')}
                onPress={() => leave(onBack)}
                testID="lesson-continue"
              />
            </View>
          ) : (
            <View
              style={[
                styles.footer,
                state.canSeeAnswer && sideBySide && styles.footerRow,
              ]}
              testID="lesson-footer">
              <DefaultButton
                type="PRIMARY"
                title={t('lesson.send')}
                loading={status === 'sending'}
                disabled={response === null || state.revealing}
                onPress={() => response !== null && state.send(response)}
                style={
                  state.canSeeAnswer &&
                  (sideBySide ? styles.halfButton : styles.stackedButton)
                }
                testID="lesson-send"
              />
              {state.canSeeAnswer && (
                <DefaultButton
                  type="SECONDARY"
                  title={t('lesson.seeAnswer')}
                  loading={state.revealing}
                  disabled={status === 'sending'}
                  onPress={() => state.reveal(spokenAnswer)}
                  style={sideBySide ? styles.halfButton : styles.stackedButton}
                  testID="lesson-see-answer"
                />
              )}
            </View>
          )}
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
  loading: {
    alignItems: 'center',
    gap: theme.spacing.l,
    padding: theme.spacing.xl,
  },
  notice: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.l,
    padding: theme.spacing.xl,
    paddingBottom: NOTICE_PADDING_BOTTOM,
  },
  noticeArt: {
    marginBottom: ART_MARGIN,
  },
  noticeWords: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: theme.spacing.l,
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
  // Two buttons, each on half of the footer.
  footerRow: {
    flexDirection: 'row',
  },
  halfButton: {
    flex: 1,
    width: 'auto',
    minWidth: 0,
    paddingHorizontal: BUTTON_PADDING,
  },
  // One under the other, when their titles don't fit side by side.
  stackedButton: {
    paddingHorizontal: BUTTON_PADDING,
  },
});
