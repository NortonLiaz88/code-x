import React, {useLayoutEffect, useRef} from 'react';
import {
  LayoutChangeEvent,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import {Flag} from 'iconsax-react-native';

import {AppHeader} from '../../../../components/AppHeader';
import DefaultButton from '../../../../components/DefaultButton';
import {Notice} from '../../../../components/Notice';
import {Pulse} from '../../../../components/Pulse';
import {useMotion} from '../../../../hooks/useMotion';
import {useReadWhenReady} from '../../../../hooks/useScreenTitle';
import {t} from '../../../../i18n';
import theme from '../../../../styles/theme';
import {translateConcepts} from '../../../../utils/programming';
import {Activity} from '../../../../models/course';
import {useReportProblem} from '../../../ProblemReport/hooks/use-report-problem';
import {ProblemContext} from '../../../ProblemReport/models';
import {lessonProblem} from '../../../ProblemReport/utils/what-goes';
import {LessonState} from '../../hooks/use-lesson';
import {LessonPhase} from '../../hooks/use-lesson-load';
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
  /** True for a lesson no teacher has reviewed yet: the header says so. */
  draft?: boolean;
  /** The lesson, as a problem report names it. */
  problem: ProblemContext;
  children: React.ReactNode;
}

/**
 * The header and ground every lesson screen shares. The flag in the
 * header opens "Relatar um problema" with this lesson attached: always
 * there and always in the same place, whatever the lesson shows.
 */
export const LessonScreen: React.FC<FrameProps> = ({
  onBack,
  subtitle,
  draft,
  problem,
  children,
}) => {
  const report = useReportProblem(problem);
  return (
    <View style={styles.screen}>
      <AppHeader
        title={t('lesson.title')}
        subtitle={subtitle}
        tag={draft ? t('lesson.draft') : undefined}
        onBack={onBack}
        actions={[
          {
            icon: Flag,
            label: t('report.title'),
            onPress: report,
            testID: 'lesson-report',
          },
        ]}
      />
      {children}
    </View>
  );
};

/** For a lesson the app can't show: an unknown kind, or a broken shape. */
export const LessonUnavailable: React.FC<{
  onBack: () => void;
  text?: string;
  problem: ProblemContext;
}> = ({onBack, text = t('lesson.unavailable'), problem}) => {
  const report = useReportProblem(problem);
  return (
    <Notice
      name="lesson-notice"
      text={text}
      action={{title: t('lesson.backToLessons'), onPress: onBack}}
      onReport={report}
    />
  );
};

interface WaitingProps {
  phase: LessonPhase;
  reload: () => void;
  onBack: () => void;
  problem: ProblemContext;
}

/**
 * What takes the place of a lesson that isn't on screen: the message
 * while it loads, or why it can't be shown, with a way to try again or
 * to go back. Nothing when the lesson is ready.
 */
export const LessonWaiting: React.FC<WaitingProps> = ({
  phase,
  reload,
  onBack,
  problem,
}) => {
  const report = useReportProblem(problem);
  return phase === 'loading' ? (
    <Loading />
  ) : phase === 'loadFailed' ? (
    <Notice
      name="lesson-notice"
      text={t('lesson.loadFailed')}
      action={{title: t('common.tryAgain'), onPress: reload}}
      onReport={report}
    />
  ) : phase === 'unavailable' ? (
    <LessonUnavailable onBack={onBack} problem={problem} />
  ) : phase === 'gone' ? (
    <LessonUnavailable
      onBack={onBack}
      text={t('lesson.gone')}
      problem={problem}
    />
  ) : null;
};

interface Props {
  state: LessonState;
  /** The lesson as the path has it, for a problem report. */
  activity: Activity;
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
  activity,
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
  // pushes the button off a small screen or a large font. A new one is
  // brought into view, and stays there through every layout that follows:
  // the first after an answer can still be the old message going away, and
  // the footer grows when the second button goes under Send. From the
  // moment the student scrolls, the place is theirs.
  // With a large font a message can be taller than the space for it. Then
  // its start is what shows, and the student scrolls down as they read.
  const {reduced} = useMotion();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const following = useRef(false);
  // The heights of the column and of the part of it on the screen, and
  // where each message starts, once it is laid out.
  const heights = useRef({content: 0, view: 0});
  const starts = useRef<{result?: number; revealFailed?: number}>({});
  // Names what is under the answer, so a new message scrolls into view
  // also when another one was already there.
  const hasResult =
    status === 'correct' ||
    status === 'notYet' ||
    status === 'sendFailed' ||
    status === 'shown';
  const shownResult =
    hasResult || revealFailed ? `${status} ${revealFailed}` : '';
  // Before any layout event of the same change can arrive.
  useLayoutEffect(() => {
    following.current = !!shownResult;
    if (!shownResult) {
      starts.current = {};
    }
  }, [shownResult]);
  const keepResultInView = () => {
    // A failed "Ver a resposta certa" comes under the message before it.
    const start = revealFailed
      ? starts.current.revealFailed
      : starts.current.result;
    if (!following.current || start === undefined) {
      return;
    }
    const end = heights.current.content - heights.current.view;
    scroll.current?.scrollTo({
      y: Math.max(0, Math.min(start - theme.spacing.m, end)),
      animated: !reduced,
    });
  };
  const startsAt =
    (message: 'result' | 'revealFailed') => (event: LayoutChangeEvent) => {
      starts.current[message] = event.nativeEvent.layout.y;
      keepResultInView();
    };

  const start = useReadWhenReady<React.ComponentRef<typeof Text>>(
    phase === 'ready',
  );
  const topic = lesson?.topic ? translateConcepts(lesson.topic) : undefined;
  const code = phase === 'ready' ? parseLessonCode(lesson?.code) : null;
  const shown = status === 'shown' ? shownAnswerFeedback() : null;
  const problem = lessonProblem(activity, lesson, phase === 'ready');

  return (
    <LessonScreen
      onBack={onBack}
      subtitle={topic}
      draft={state.draft}
      problem={problem}>
      <LessonWaiting
        phase={phase}
        reload={state.reload}
        onBack={onBack}
        problem={problem}
      />

      {phase === 'ready' && lesson && (
        <>
          <ScrollView
            ref={scroll}
            style={styles.scroll}
            contentContainerStyle={styles.content}
            onLayout={event => {
              heights.current.view = event.nativeEvent.layout.height;
              keepResultInView();
            }}
            onContentSizeChange={(_width, height) => {
              heights.current.content = height;
              keepResultInView();
            }}
            onScrollBeginDrag={() => {
              following.current = false;
            }}>
            <Text
              ref={start}
              accessibilityRole="header"
              style={styles.question}>
              {lesson.question}
            </Text>
            {code && <LessonCode code={code.code} />}
            <Text style={styles.instruction}>{instruction}</Text>
            {children}

            {hasResult && (
              <View
                style={styles.message}
                onLayout={startsAt('result')}
                testID="lesson-message">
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
                {wrong?.explanation && (
                  <AgentExplanation {...wrong.explanation} />
                )}
                {status === 'sendFailed' && (
                  <ResultPanel
                    kind="sendFailed"
                    title={t('lesson.result.sendFailedTitle')}
                    body={t('lesson.result.sendFailed')}
                  />
                )}
              </View>
            )}
            {revealFailed && (
              <View onLayout={startsAt('revealFailed')} testID="lesson-message">
                <ResultPanel
                  kind="revealFailed"
                  title={t('lesson.result.revealFailedTitle')}
                  body={t('lesson.result.revealFailed')}
                />
              </View>
            )}
          </ScrollView>

          {status === 'correct' && result ? (
            <View style={lessonFooter.footer}>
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
            <View style={lessonFooter.footer}>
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
                lessonFooter.footer,
                state.canSeeAnswer && sideBySide && lessonFooter.row,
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
                  (sideBySide ? lessonFooter.half : lessonFooter.stacked)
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
                  style={sideBySide ? lessonFooter.half : lessonFooter.stacked}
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

/**
 * The buttons fixed at the bottom of a lesson: `row` puts two side by
 * side, each on `half` of it; `stacked` is for one under the other.
 */
export const lessonFooter = StyleSheet.create({
  footer: {
    gap: theme.spacing.m,
    padding: theme.spacing.l,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
  row: {
    flexDirection: 'row',
  },
  half: {
    flex: 1,
    width: 'auto',
    minWidth: 0,
    paddingHorizontal: BUTTON_PADDING,
  },
  // When their titles don't fit side by side.
  stacked: {
    paddingHorizontal: BUTTON_PADDING,
  },
});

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
  messageText: {
    ...theme.type.body,
    color: theme.colors.text,
    textAlign: 'center',
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: theme.spacing.l,
    padding: theme.spacing.l,
  },
  // A message and the explanation under it, as far apart as the rest.
  message: {
    gap: theme.spacing.l,
  },
  question: {
    ...theme.type.heading,
    color: theme.colors.ink,
  },
  instruction: {
    ...theme.type.body,
    color: theme.colors.text,
  },
});
