import React, {useCallback, useEffect, useMemo, useRef} from 'react';
import {
  LayoutChangeEvent,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Diamonds} from 'iconsax-react-native';

import DefaultButton from '../../../../components/DefaultButton';
import {Logi} from '../../../../components/Logi';
import {Notice} from '../../../../components/Notice';
import {Pulse} from '../../../../components/Pulse';
import {useAnnounceHere} from '../../../../hooks/useAnnounceHere';
import {t} from '../../../../i18n';
import {Course} from '../../../../models/course';
import {useNotice} from '../../../../services/monitoring';
import {useReportProblem} from '../../../ProblemReport/hooks/use-report-problem';
import {ProblemContext} from '../../../ProblemReport/models';
import {HomeStackParamList} from '../../../../routes/home.stack.routes';
import theme from '../../../../styles/theme';
import {languageName} from '../../../../utils/programming';
import {Connector, LessonRow} from '../../components/LessonRow';
import {PathHeader} from '../../components/PathHeader';
import {useHome} from '../../hooks/use-home';
import {
  buildPath,
  courseProgressText,
  diamondsText,
  LearningPath,
  lessonRoute,
  levelText,
  PathLesson,
  PathSection,
  sectionProgressText,
} from '../../utils/path';

type Props = NativeStackScreenProps<HomeStackParamList, 'Home'>;

// How much of the path stays in view above the current lesson: the
// lesson before it, so the student sees where they came from.
const PATH_NOT_LOADED: ProblemContext = {screen: 'path_not_loaded'};

const ABOVE_CURRENT = 76;

// From this font size on, the progress and the line about drafts scroll
// with the lessons: fixed above them, they took half of a small screen.
const SUMMARY_SCROLLS_FROM = 1.5;

const connectorAfter = (lesson: PathLesson): Connector =>
  lesson.status === 'done' ? 'solid' : 'dotted';

/** The message while the course loads, at the top of the screen. */
const Loading: React.FC = () => (
  <View style={styles.loading}>
    <Pulse color={theme.colors.brand} announce={false} />
    <Text style={styles.message} accessibilityLiveRegion="polite">
      {t('path.loading')}
    </Text>
  </View>
);

/** A course that has no lessons yet: it says so, and offers the tutor. */
const EmptyPath: React.FC<{language: string; onTalk: () => void}> = ({
  language,
  onTalk,
}) => (
  <ScrollView contentContainerStyle={styles.empty} testID="path-empty">
    <Logi size={112} accessibilityLabel={t('logi.label')} />
    <Text accessibilityRole="header" style={styles.emptyTitle}>
      {t('path.empty.title', {language})}
    </Text>
    <Text style={styles.emptyText}>{t('path.empty.body')}</Text>
    <Text style={styles.emptyText}>{t('path.empty.tutor', {language})}</Text>
    <DefaultButton
      type="PRIMARY"
      title={t('path.empty.talk')}
      onPress={onTalk}
      style={styles.emptyButton}
      testID="path-talk"
    />
  </ScrollView>
);

/** How far the course is, and the student's diamonds once they are known. */
const ProgressBand: React.FC<{path: LearningPath; diamonds?: number}> = ({
  path,
  diamonds,
}) => (
  <View style={styles.band}>
    <View style={styles.bandProgress}>
      <Text style={styles.bandText} testID="path-progress">
        {courseProgressText(path.finished, path.total)}
      </Text>
      {/* Drawn only: the line above says the same in words. */}
      <View
        style={styles.bar}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <View
          style={[
            styles.barFill,
            {width: `${(100 * path.finished) / path.total}%`},
          ]}
        />
      </View>
    </View>
    {typeof diamonds === 'number' && (
      <View style={styles.diamonds}>
        <Diamonds size={20} color={theme.colors.primary} />
        <Text style={styles.bandText} testID="path-diamonds">
          {diamondsText(diamonds)}
        </Text>
      </View>
    )}
  </View>
);

/** In the place of the current lesson once every lesson is finished. */
const AllDone: React.FC<{
  onChangeCourse: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
}> = ({onChangeCourse, onLayout}) => (
  <View style={styles.allDone} onLayout={onLayout} testID="path-all-done">
    <View style={styles.allDoneTop}>
      <View style={styles.allDoneWords}>
        <Text style={styles.allDoneTitle}>{t('path.allDone')}</Text>
        <Text style={styles.allDoneText}>{t('path.allDoneBody')}</Text>
        <Text style={styles.allDoneText}>{t('path.nextStep')}</Text>
      </View>
      <Logi size={56} expression="glad" />
    </View>
    <DefaultButton
      type="SECONDARY"
      title={t('path.changeCourse')}
      onPress={onChangeCourse}
      style={styles.allDoneButton}
      testID="path-all-done-change"
    />
  </View>
);

interface ListProps {
  /** The progress and the line about drafts, when they scroll with it. */
  summary?: React.ReactNode;
  course: Course;
  path: LearningPath;
  onOpen: (lesson: PathLesson) => void;
  onChangeCourse: () => void;
}

/**
 * The lessons, in sections by topic. It opens with the current lesson in
 * view and brings it back into view when another lesson becomes the
 * current one, at once and without animation. Nothing else moves it: not
 * a refresh that changes nothing, nor the student's own scrolling.
 */
const LessonList: React.FC<ListProps> = ({
  summary,
  course,
  path,
  onOpen,
  onChangeCourse,
}) => {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // What should be in view: the current lesson, or the closing card.
  const target = path.current
    ? `${course.id}:${path.current.activity.id}`
    : path.allDone
    ? `${course.id}:done`
    : null;
  // Where things are: each section in the list and its card in the
  // section, the current lesson in its card, and the closing card. Every
  // section is kept, since one that doesn't move isn't measured again
  // when the current lesson arrives in it.
  const tops = useRef<{
    sections: Record<string, number>;
    cards: Record<string, number>;
    row?: number;
    done?: number;
  }>({sections: {}, cards: {}});
  // Set when the target changes, cleared once it has been scrolled to.
  // Kept in step while rendering, so it is there before any layout event.
  const pending = useRef<string | null>(null);
  const lastTarget = useRef<string | null>(null);
  if (lastTarget.current !== target) {
    lastTarget.current = target;
    pending.current = target;
    // The place of the lesson that was the current one is no use now.
    tops.current.row = undefined;
  }
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  // The places arrive one layout event at a time: wait for the others of
  // the same pass, then scroll once.
  const measured = () => {
    if (pending.current === null || timer.current) {
      return;
    }
    timer.current = setTimeout(() => {
      timer.current = null;
      const {sections, cards, row, done} = tops.current;
      const key = path.sections.find(section =>
        section.lessons.some(lesson => lesson === path.current),
      )?.key;
      const section = key === undefined ? undefined : sections[key];
      const card = key === undefined ? undefined : cards[key];
      const top = path.current
        ? section !== undefined && card !== undefined && row !== undefined
          ? section + card + row
          : undefined
        : done;
      if (pending.current === null || top === undefined) {
        return;
      }
      pending.current = null;
      scroll.current?.scrollTo({
        y: Math.max(0, top - ABOVE_CURRENT),
        animated: false,
      });
    }, 0);
  };

  const renderSection = (section: PathSection) => {
    const {lessons} = section;
    return (
      <View
        key={section.key}
        style={styles.section}
        onLayout={event => {
          tops.current.sections[section.key] = event.nativeEvent.layout.y;
          measured();
        }}
        testID={`path-section-${section.key}`}>
        {!!section.title && (
          <View style={styles.sectionHeader}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {section.title}
            </Text>
            <Text style={styles.sectionCount}>
              {sectionProgressText(section.finished, lessons.length)}
            </Text>
          </View>
        )}
        <View
          style={styles.card}
          onLayout={event => {
            tops.current.cards[section.key] = event.nativeEvent.layout.y;
            measured();
          }}
          testID={`path-card-${section.key}`}>
          {lessons.map((lesson, index) => {
            const row = (
              <LessonRow
                lesson={lesson}
                above={index ? connectorAfter(lessons[index - 1]!) : 'none'}
                below={
                  index < lessons.length - 1 ? connectorAfter(lesson) : 'none'
                }
                onOpen={onOpen}
              />
            );
            return lesson === path.current ? (
              <View
                key={lesson.activity.id}
                onLayout={event => {
                  tops.current.row = event.nativeEvent.layout.y;
                  measured();
                }}
                testID="path-current">
                {row}
              </View>
            ) : (
              <React.Fragment key={lesson.activity.id}>{row}</React.Fragment>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <ScrollView
      ref={scroll}
      style={styles.scroll}
      contentContainerStyle={styles.list}
      testID="path-list">
      {!!summary && <View style={styles.summary}>{summary}</View>}
      {path.sections.map(renderSection)}
      {path.allDone && (
        <AllDone
          onChangeCourse={onChangeCourse}
          onLayout={event => {
            tops.current.done = event.nativeEvent.layout.y;
            measured();
          }}
        />
      )}
    </ScrollView>
  );
};

/**
 * The Início tab: the student's course as a path of lessons, in order.
 * It loads the course each time the tab or the screen comes back into
 * view, so a lesson just finished shows as done and the next one as the
 * current lesson. While a refresh runs, or when it fails, the path that
 * is already on screen stays.
 */
export const PathPage: React.FC<Props> = ({navigation}) => {
  const {course, courseStatus, profile, fetchCourses, fetchProfile} = useHome();
  const {fontScale} = useWindowDimensions();
  // Knows every screen by name: the tutor is another tab.
  const tabs = useNavigation();
  // A line from the team, such as a service down for maintenance. It is
  // read when the app starts, and goes away when its end date passes.
  const notice = useNotice();
  const reportProblem = useReportProblem(PATH_NOT_LOADED);

  // The lessons and the diamonds: a try again needs both, like opening.
  const load = useCallback(() => {
    fetchCourses();
    fetchProfile();
  }, [fetchCourses, fetchProfile]);
  useFocusEffect(load);

  const path = useMemo(() => buildPath(course?.activities), [course]);
  const failed = courseStatus === 'failed';
  const stale = failed && !!course;

  // Said once for each failure: the words are also on screen. Not while
  // another tab is open: this screen stays alive under it, and loads again
  // when the student comes back.
  const announce = useAnnounceHere();
  useEffect(() => {
    if (failed) {
      announce(t(stale ? 'path.refreshFailed' : 'path.loadFailed'));
    }
  }, [failed, stale, announce]);

  // The end of "Carregando a trilha…": what came in its place. Not said
  // again when the path is refreshed.
  const waiting = useRef(!course);
  const arrived = course
    ? path.total > 0
      ? courseProgressText(path.finished, path.total)
      : t('path.empty.title', {language: languageName(course.language)})
    : courseStatus === 'noCourse'
    ? t('path.noCourse')
    : null;
  useEffect(() => {
    if (arrived && waiting.current) {
      announce(arrived);
    }
    waiting.current = !arrived;
  }, [arrived, announce]);

  const changeCourse = () => navigation.navigate('Courses');
  const open = (lesson: PathLesson) =>
    navigation.navigate(lessonRoute(lesson.activity.type), {
      activity: lesson.activity,
    });

  if (!course) {
    return (
      <View style={styles.screen}>
        <PathHeader title={t('path.title')} />
        {failed ? (
          <Notice
            name="path-notice"
            text={t('path.loadFailed')}
            action={{title: t('common.tryAgain'), onPress: load}}
            onReport={reportProblem}
          />
        ) : courseStatus === 'noCourse' ? (
          <Notice
            name="path-notice"
            text={t('path.noCourse')}
            action={{
              title: t('path.chooseCourse'),
              onPress: changeCourse,
              type: 'PRIMARY',
            }}
          />
        ) : (
          <Loading />
        )}
      </View>
    );
  }

  const language = languageName(course.language);
  // What the student has earned; left out until the profile arrives.
  const diamonds =
    profile?.progress?.accumulatedDiamonds ?? profile?.diamonds ?? undefined;

  const summary = (
    <>
      <ProgressBand path={path} diamonds={diamonds} />
      {!!notice && (
        <Text style={styles.drafts} testID="path-notice-team">
          {notice}
        </Text>
      )}
      {path.hasDrafts && (
        // Once for the course, above the list: not on every lesson.
        <Text style={styles.drafts} testID="path-drafts">
          {t('path.drafts')}
        </Text>
      )}
    </>
  );
  const summaryScrolls = fontScale >= SUMMARY_SCROLLS_FROM;

  return (
    <View style={styles.screen}>
      <PathHeader
        title={language}
        subtitle={levelText(course.level)}
        onChangeCourse={changeCourse}
      />
      {path.total === 0 ? (
        <EmptyPath language={language} onTalk={() => tabs.navigate('Chat')} />
      ) : (
        <>
          {!summaryScrolls && summary}
          {stale && (
            // Above the list, not in it: it shows wherever the list is.
            <View style={styles.stale} testID="path-stale">
              <Text style={styles.staleText}>{t('path.refreshFailed')}</Text>
              <DefaultButton
                type="SECONDARY"
                title={t('common.tryAgain')}
                onPress={load}
                style={styles.staleButton}
                testID="path-stale-retry"
              />
            </View>
          )}
          <LessonList
            // A new course starts from its own current lesson.
            key={course.id}
            summary={summaryScrolls && summary}
            course={course}
            path={path}
            onOpen={open}
            onChangeCourse={changeCourse}
          />
        </>
      )}
    </View>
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
  message: {
    ...theme.type.body,
    color: theme.colors.text,
    textAlign: 'center',
  },
  band: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: theme.spacing.l,
    rowGap: theme.spacing.s,
    paddingVertical: theme.spacing.m,
    paddingHorizontal: theme.spacing.l,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.line,
  },
  // Wide enough for its words on a 320 dp screen; the diamonds go under
  // it when both don't fit.
  bandProgress: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 150,
    gap: 6,
  },
  bandText: {
    ...theme.type.label,
    color: theme.colors.ink,
  },
  bar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: theme.colors.line,
  },
  barFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.brand,
  },
  diamonds: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scroll: {
    flex: 1,
  },
  list: {
    gap: theme.spacing.l,
    padding: theme.spacing.l,
  },
  // As wide as the screen: it takes back the list's padding.
  summary: {
    marginTop: -theme.spacing.l,
    marginHorizontal: -theme.spacing.l,
  },
  section: {
    gap: theme.spacing.s,
  },
  sectionHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: theme.spacing.m,
    marginHorizontal: theme.spacing.xs,
  },
  sectionTitle: {
    flexGrow: 1,
    flexShrink: 1,
    fontFamily: theme.fonts.extraBold,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.muted,
  },
  sectionCount: {
    ...theme.type.caption,
    color: theme.colors.muted,
  },
  card: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.line,
    borderRadius: theme.radii.card,
    backgroundColor: theme.colors.surface,
  },
  drafts: {
    ...theme.type.caption,
    paddingVertical: theme.spacing.s,
    paddingHorizontal: theme.spacing.l,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.line,
    color: theme.colors.text,
  },
  stale: {
    gap: theme.spacing.s,
    paddingVertical: theme.spacing.m,
    paddingHorizontal: theme.spacing.l,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.line,
  },
  staleText: {
    ...theme.type.label,
    fontFamily: theme.fonts.semiBold,
    color: theme.colors.text,
  },
  staleButton: {
    width: 'auto',
    alignSelf: 'flex-start',
  },
  allDone: {
    gap: theme.spacing.m,
    padding: theme.spacing.l,
    borderWidth: 1,
    borderColor: theme.colors.tintBorder,
    borderRadius: theme.radii.card,
    backgroundColor: theme.colors.tint,
  },
  allDoneTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.m,
  },
  allDoneWords: {
    flex: 1,
    minWidth: 0,
    gap: theme.spacing.xs,
  },
  allDoneTitle: {
    ...theme.type.heading,
    color: theme.colors.ink,
  },
  allDoneText: {
    ...theme.type.body,
    color: theme.colors.text,
  },
  // On the green card a soft green button would vanish: white instead.
  allDoneButton: {
    backgroundColor: theme.colors.surface,
  },
  empty: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.l,
    paddingTop: theme.spacing.l,
    paddingHorizontal: theme.spacing.xxl,
    paddingBottom: 40,
  },
  emptyTitle: {
    ...theme.type.title,
    maxWidth: 300,
    color: theme.colors.ink,
    textAlign: 'center',
  },
  emptyText: {
    ...theme.type.body,
    maxWidth: 310,
    color: theme.colors.text,
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: theme.spacing.s,
  },
});

export default PathPage;
