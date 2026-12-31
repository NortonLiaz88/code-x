import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';

import DefaultButton from '../../../../components/DefaultButton';
import {ActivityType} from '../../../../enums';
import {useReadWhenReady} from '../../../../hooks/useScreenTitle';
import {t} from '../../../../i18n';
import {HomeStackParamList} from '../../../../routes/home.stack.routes';
import theme from '../../../../styles/theme';
import {isGone} from '../../../../utils/api-message';
import {translateConcepts} from '../../../../utils/programming';
import {announce, readFrom} from '../../../../utils/screenReader';
import {useHome} from '../../../Home/hooks/use-home';
import {lessonAfter, lessonRoute, pathAfter} from '../../../Home/utils/path';
import {ExplanationStep, StepBar} from '../../components/ExplanationStep';
import {
  fitSideBySide,
  lessonFooter,
  LessonScreen,
  LessonWaiting,
} from '../../components/LessonFrame';
import {ResultPanel} from '../../components/ResultPanel';
import {useLessonLoad} from '../../hooks/use-lesson-load';
import {markRead} from '../../service/lesson-service';
import {shownSteps} from '../../utils/lesson-shape';
import {lessonProblem} from '../../../ProblemReport/utils/what-goes';
import {reportError, trackEvent} from '../../../../services/monitoring';

type Props = NativeStackScreenProps<HomeStackParamList, 'Explanation'>;

/** Telling the API the explanation was read: not yet, on its way, failed. */
type ReadStatus = 'idle' | 'sending' | 'failed';

/**
 * "Explain first": a few short steps to read before the questions, one
 * at a time, forward and back at the student's pace. There is no timer
 * and nothing to answer.
 *
 * The last step's button tells the API the explanation was read, which
 * opens the lesson after it, and puts that lesson in this screen's
 * place: Back from it goes to the path. It earns nothing, so there is
 * no result screen. After the last lesson of a course the button says
 * where it goes: back to the lessons.
 */
export const Explanation: React.FC<Props> = ({route, navigation}) => {
  const {activity} = route.params;
  const {course, finishLesson} = useHome();
  const {phase, lesson, draft, reload, leftCourse, language, mounted} =
    useLessonLoad(activity, ActivityType.explanation);
  const steps = useMemo(() => shownSteps(lesson), [lesson]);
  const [index, setIndex] = useState(0);
  const [read, setRead] = useState<ReadStatus>('idle');

  const total = steps.length;
  const step = steps[Math.min(index, total - 1)];
  const last = index >= total - 1;

  // The lesson after this one, from the course in memory, as the result
  // screen works out its own.
  const next = useMemo(
    () => lessonAfter(pathAfter(course, activity.id), activity.id),
    [course, activity.id],
  );
  const forward = !last
    ? t('common.continue')
    : next
    ? t('lesson.steps.toQuestions')
    : t('lesson.backToLessons');

  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const title = step?.title;
  // The first step gets the screen reader's focus once it has loaded.
  const heading = useReadWhenReady<React.ComponentRef<typeof Text>>(
    phase === 'ready' && !!step,
  );
  // A new step starts at its top. A screen reader goes to its title, off
  // the button at the end that opened it, and hears which step it is.
  const opened = useRef(false);
  useEffect(() => {
    if (!title) {
      return;
    }
    if (!opened.current) {
      opened.current = true;
      return;
    }
    scroll.current?.scrollTo({y: 0, animated: false});
    readFrom(heading.current);
    announce(t('lesson.steps.step', {step: index + 1, total}));
  }, [index, total, title, heading]);

  const go = (to: number) => {
    setRead('idle');
    setIndex(Math.max(0, Math.min(to, total - 1)));
  };

  // Set at once, unlike state, so a double tap sends one request, and a
  // tap after it arrived doesn't open a second lesson.
  const busy = useRef(false);
  const finish = async () => {
    const courseLanguage = language.current;
    if (busy.current || !courseLanguage) {
      return;
    }
    busy.current = true;
    setRead('sending');
    try {
      await markRead(courseLanguage, activity.referenceId);
      trackEvent('lesson_finished', {
        kind: activity.type,
        unit: activity.topic ?? 'none',
        language: courseLanguage,
      });
    } catch (err) {
      reportError(err, 'lesson.read');
      busy.current = false;
      if (mounted.current && isGone(err)) {
        leftCourse();
      } else if (mounted.current) {
        setRead('failed');
        announce(
          `${t('lesson.steps.readFailedTitle')} ${t('lesson.steps.readFailed', {
            button: forward,
          })}`,
        );
      }
      return;
    }
    // The path shows it as done at once, and loads the course again.
    finishLesson(activity.id);
    if (next) {
      navigation.replace(lessonRoute(next.activity.type), {
        activity: next.activity,
      });
    } else {
      navigation.popTo('Home');
    }
  };

  const {width, fontScale} = useWindowDimensions();
  const back = t('lesson.steps.back');
  const sideBySide = fitSideBySide([back, forward], width, fontScale);
  const buttonStyle = sideBySide ? lessonFooter.half : lessonFooter.stacked;
  const backButton = (
    <DefaultButton
      type="SECONDARY"
      title={back}
      disabled={index === 0 || read === 'sending'}
      onPress={() => go(index - 1)}
      style={buttonStyle}
      testID="explanation-back"
    />
  );
  const forwardButton = (
    <DefaultButton
      type="PRIMARY"
      title={forward}
      loading={read === 'sending'}
      onPress={last ? finish : () => go(index + 1)}
      style={buttonStyle}
      testID="explanation-forward"
    />
  );

  const report = () =>
    navigation.navigate(
      'ProblemReport',
      lessonProblem(activity, lesson, phase === 'ready'),
    );

  return (
    <LessonScreen
      onBack={navigation.goBack}
      draft={draft}
      onReport={report}
      subtitle={lesson?.topic ? translateConcepts(lesson.topic) : undefined}>
      <LessonWaiting
        phase={phase}
        reload={reload}
        onBack={navigation.goBack}
        onReport={report}
      />
      {phase === 'ready' && step && (
        <>
          <ScrollView
            ref={scroll}
            style={styles.scroll}
            contentContainerStyle={styles.content}
            // A failed request is said at the end of the step: in view.
            onContentSizeChange={() => {
              if (read === 'failed') {
                scroll.current?.scrollToEnd({animated: false});
              }
            }}>
            <StepBar step={index + 1} total={total} />
            <ExplanationStep
              step={step}
              number={index + 1}
              total={total}
              titleRef={heading}
            />
            {read === 'failed' && (
              <ResultPanel
                kind="sendFailed"
                title={t('lesson.steps.readFailedTitle')}
                body={t('lesson.steps.readFailed', {button: forward})}
              />
            )}
          </ScrollView>
          {/* Back at the left, forward at the right; forward on top when
              they don't fit side by side. */}
          <View
            style={[lessonFooter.footer, sideBySide && lessonFooter.row]}
            testID="explanation-footer">
            {sideBySide ? backButton : forwardButton}
            {sideBySide ? forwardButton : backButton}
          </View>
        </>
      )}
    </LessonScreen>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    gap: theme.spacing.l,
    padding: theme.spacing.l,
  },
});
