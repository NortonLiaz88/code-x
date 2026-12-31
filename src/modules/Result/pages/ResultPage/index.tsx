import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {CalendarTick, Diamonds, Star1} from 'iconsax-react-native';

import DefaultButton from '../../../../components/DefaultButton';
import {Logi} from '../../../../components/Logi';
import {feedback} from '../../../../hooks/useFeedback';
import {useScreenTitle} from '../../../../hooks/useScreenTitle';
import {t} from '../../../../i18n';
import {HomeStackParamList} from '../../../../routes/home.stack.routes';
import theme from '../../../../styles/theme';
import {xpText} from '../../../../utils/amounts';
import {useHome} from '../../../Home/hooks/use-home';
import {diamondsText, lessonRoute, pathAfter} from '../../../Home/utils/path';
import {StatCard, StatRow} from '../../components/StatCard';
import {
  earnedOf,
  lessonBefore,
  nothingEarnedText,
  resultSpoken,
  resultTitle,
  studyDaysOf,
  studyDaysTexts,
} from '../../utils/result';

type Props = NativeStackScreenProps<HomeStackParamList, 'Finish'>;

// Below this height the space above Logi goes to the words.
const SHORT_SCREEN = 700;
// The footer stays at the bottom while it leaves this much of the screen
// to the result. With a large font on a short screen it would not, and
// goes to the end of the scrolling part instead.
const FOOTER_MAX_SHARE = 0.5;

/**
 * After a right answer: the lesson is finished, what it earned, the study
 * days, and two ways on. Nothing moves and no number counts up.
 *
 * The next lesson is the path's current one with this lesson finished. It
 * is worked out here from the course in memory, so it is right from the
 * first frame, while the provider loads the course again. Both buttons
 * leave this screen out of the stack: Back never returns to a result.
 */
export const ResultPage: React.FC<Props> = ({route, navigation}) => {
  const result = route.params.activity;
  const {course, finishLesson} = useHome();
  const {height} = useWindowDimensions();
  const title = useScreenTitle();

  // The lesson as it was before this answer was counted. Read once: the
  // title and the reason stay as they are while the course refreshes.
  const [before] = useState(() => lessonBefore(course, result.activityId));
  const earned = earnedOf(result.progress);
  const days = studyDaysOf(result.progress);

  // Only for a lesson the app found in the course: without it, a current
  // lesson could be this very one.
  const known = before.number !== null;
  const path = useMemo(
    () => pathAfter(known ? course : null, result.activityId),
    [course, known, result.activityId],
  );
  const next = path.current;
  const courseDone = path.allDone;

  useEffect(() => {
    feedback('activityDone');
    AccessibilityInfo.announceForAccessibility(resultSpoken(before, earned));
    finishLesson(result.activityId);
    // Once, when the result opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // One tap leaves; a second one, before the screen changes, does nothing.
  const leaving = useRef(false);
  const leave = (go: () => void) => () => {
    if (!leaving.current) {
      leaving.current = true;
      go();
    }
  };
  const openNext = leave(() => {
    if (next) {
      navigation.replace(lessonRoute(next.activity.type), {
        activity: next.activity,
      });
    }
  });
  const backToLessons = leave(() => navigation.popTo('Home'));

  const [room, setRoom] = useState<number | null>(null);
  const [footerHeight, setFooterHeight] = useState<number | null>(null);
  const footerScrolls =
    room !== null &&
    footerHeight !== null &&
    footerHeight > room * FOOTER_MAX_SHARE;

  const footer = (
    <View
      style={[styles.footer, footerScrolls && styles.footerInline]}
      onLayout={event => setFooterHeight(event.nativeEvent.layout.height)}
      testID="result-footer">
      <Text style={styles.saved} testID="result-saved">
        {t(courseDone ? 'result.savedCourseDone' : 'result.saved')}
      </Text>
      {courseDone && (
        <Text style={styles.saved} testID="result-next-step">
          {t('path.nextStep')}
        </Text>
      )}
      {next && (
        <DefaultButton
          type="PRIMARY"
          title={t('result.next', {number: next.number})}
          onPress={openNext}
          testID="result-next"
        />
      )}
      <DefaultButton
        // The main button when there is no next lesson to go to.
        type={next ? 'SECONDARY' : 'PRIMARY'}
        title={t('result.backToLessons')}
        onPress={backToLessons}
        testID="result-back"
      />
    </View>
  );

  const dayTexts = days && studyDaysTexts(days);

  return (
    <View
      style={styles.screen}
      onLayout={event => setRoom(event.nativeEvent.layout.height)}
      testID="result">
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrolled}>
        <View style={styles.main}>
          <View style={[styles.top, height < SHORT_SCREEN && styles.topShort]}>
            <Logi
              size={120}
              expression="glad"
              accessibilityLabel={t('logi.gladLabel')}
            />
            <Text
              ref={title}
              accessibilityRole="header"
              style={styles.title}
              testID="result-title">
              {resultTitle(before.number)}
            </Text>
            <Text style={styles.text}>{t('result.right')}</Text>
            {!earned && (
              <Text style={styles.text} testID="result-nothing-earned">
                {nothingEarnedText(before.nothingEarned)}
              </Text>
            )}
          </View>
          {earned && (
            <StatCard title={t('result.earned')} testID="result-earned">
              <StatRow
                icon={Diamonds}
                label={diamondsText(earned.diamonds)}
                testID="result-diamonds"
              />
              <StatRow
                icon={Star1}
                label={xpText(earned.xp)}
                hint={t('result.xpName')}
                testID="result-xp"
              />
            </StatCard>
          )}
          {days && dayTexts && (
            <StatCard title={t('result.studyDays')} testID="result-days">
              {days.thisMonth > 0 ? (
                <StatRow
                  icon={CalendarTick}
                  label={t('result.todayCounts')}
                  hint={`${dayTexts.inMonth} · ${dayTexts.inTotal}`}
                  testID="result-study-days"
                />
              ) : (
                // Never seen with today's API: it would not be true to
                // say that today counts.
                <StatRow
                  icon={CalendarTick}
                  label={dayTexts.inMonth}
                  hint={dayTexts.inTotal}
                  testID="result-study-days"
                />
              )}
            </StatCard>
          )}
        </View>
        {footerScrolls && footer}
      </ScrollView>
      {!footerScrolls && footer}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.ground,
  },
  scroll: {
    flex: 1,
  },
  scrolled: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  main: {
    gap: 20,
    padding: theme.spacing.l,
  },
  top: {
    alignItems: 'center',
    gap: theme.spacing.m,
    paddingTop: 36,
  },
  topShort: {
    paddingTop: 0,
  },
  title: {
    ...theme.type.title,
    color: theme.colors.ink,
    textAlign: 'center',
  },
  text: {
    ...theme.type.body,
    maxWidth: 320,
    color: theme.colors.text,
    textAlign: 'center',
  },
  footer: {
    gap: theme.spacing.m,
    padding: theme.spacing.l,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
  footerInline: {
    marginTop: theme.spacing.s,
  },
  saved: {
    ...theme.type.caption,
    color: theme.colors.muted,
    textAlign: 'center',
  },
});

export default ResultPage;
