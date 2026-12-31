import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';

import {AppHeader} from '../../../../components/AppHeader';
import DefaultButton from '../../../../components/DefaultButton';
import {Notice} from '../../../../components/Notice';
import {Pulse} from '../../../../components/Pulse';
import {CourseLevel, Language} from '../../../../enums';
import {useReadWhenReady} from '../../../../hooks/useScreenTitle';
import {t} from '../../../../i18n';
import {CourseSummary} from '../../../../models/course';
import {HomeStackParamList} from '../../../../routes/home.stack.routes';
import theme from '../../../../styles/theme';
import {RadioRows} from '../../components/RadioRows';
import {useHome} from '../../hooks/use-home';
import {fetchCourseList} from '../../service/course-service';
import {useReportProblem} from '../../../ProblemReport/hooks/use-report-problem';
import {ProblemContext} from '../../../ProblemReport/models';
import {languageOptions, levelOptions} from '../../utils/courses';

type Props = NativeStackScreenProps<HomeStackParamList, 'Courses'>;

type Phase = 'loading' | 'loadFailed' | 'ready';

const announce = (message: string) =>
  AccessibilityInfo.announceForAccessibility(message);

/**
 * "Trocar de curso": the student picks a language and a level, and
 * "Usar este curso" makes that course their active one. It opens with
 * their course chosen. Nothing is lost by changing: the API keeps the
 * progress of each course.
 */
const COURSES_NOT_LOADED: ProblemContext = {screen: 'courses_not_loaded'};

export const CoursesPage: React.FC<Props> = ({navigation}) => {
  const {course, chooseCourse} = useHome();
  const reportProblem = useReportProblem(COURSES_NOT_LOADED);
  const [phase, setPhase] = useState<Phase>('loading');
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  // The student's course when the screen opened.
  const [own, setOwn] = useState<{
    language: Language;
    level: CourseLevel;
  } | null>(null);
  const [language, setLanguage] = useState<Language | null>(null);
  const [level, setLevel] = useState<CourseLevel | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const mounted = useRef(true);
  // Only the latest load may change the screen.
  const loadId = useRef(0);
  // Set at once, unlike state, so a double tap changes course once.
  const busy = useRef(false);
  // Read when the list arrives, not a reason to load it again.
  const current = useRef(course);
  current.current = course;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    const id = ++loadId.current;
    const latest = () => mounted.current && id === loadId.current;
    setPhase('loading');
    try {
      const list = await fetchCourseList();
      if (!latest()) {
        return;
      }
      const active = list.find(entry => entry.active) ?? current.current;
      setCourses(list);
      setOwn(active ? {language: active.language, level: active.level} : null);
      setLanguage(active?.language ?? null);
      setLevel(active?.level ?? null);
      setPhase('ready');
    } catch {
      if (latest()) {
        setPhase('loadFailed');
        announce(t('courses.loadFailed'));
      }
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const start = useReadWhenReady<React.ComponentRef<typeof Text>>(
    phase === 'ready',
  );
  const languages = useMemo(
    () => languageOptions(courses, own?.language),
    [courses, own],
  );
  const levels = useMemo(
    () => levelOptions(courses, language),
    [courses, language],
  );

  const use = async () => {
    if (busy.current || !language || !level) {
      return;
    }
    if (language === own?.language && level === own.level) {
      navigation.goBack();
      return;
    }
    busy.current = true;
    setSaving(true);
    setFailed(false);
    try {
      // The new course is in the provider before the path shows again.
      await chooseCourse(language, level);
      if (mounted.current) {
        navigation.goBack();
      }
    } catch {
      // Still locked from the tap: only a failure gives the button back.
      busy.current = false;
      if (mounted.current) {
        setSaving(false);
        setFailed(true);
        announce(
          `${t('courses.changeFailed')} ${t('courses.changeFailedBody')}`,
        );
      }
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader title={t('courses.title')} onBack={navigation.goBack} />

      {phase === 'loading' && (
        <View style={styles.loading}>
          <Pulse color={theme.colors.brand} announce={false} />
          <Text style={styles.message} accessibilityLiveRegion="polite">
            {t('courses.loading')}
          </Text>
        </View>
      )}

      {phase === 'loadFailed' && (
        <Notice
          name="courses-notice"
          text={t('courses.loadFailed')}
          action={{title: t('common.tryAgain'), onPress: load}}
          onReport={reportProblem}
        />
      )}

      {phase === 'ready' && (
        <>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}>
            <RadioRows
              title={t('courses.language')}
              titleRef={start}
              options={languages}
              selected={language}
              locked={saving}
              onSelect={value => {
                setLanguage(value);
                setFailed(false);
              }}
              testID="courses-language"
            />
            <RadioRows
              title={t('courses.level')}
              options={levels}
              selected={level}
              locked={saving}
              onSelect={value => {
                setLevel(value);
                setFailed(false);
              }}
              footnote={t('courses.kept')}
              testID="courses-level"
            />
          </ScrollView>
          <View style={styles.footer}>
            {failed && (
              <View testID="courses-failed">
                <Text style={styles.failedTitle}>
                  {t('courses.changeFailed')}
                </Text>
                <Text style={styles.failedText}>
                  {t('courses.changeFailedBody')}
                </Text>
              </View>
            )}
            <DefaultButton
              type="PRIMARY"
              title={t('courses.use')}
              loading={saving}
              disabled={!language || !level}
              onPress={use}
              testID="courses-use"
            />
          </View>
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
  scroll: {
    flex: 1,
  },
  content: {
    gap: theme.spacing.l,
    padding: theme.spacing.l,
  },
  footer: {
    gap: theme.spacing.m,
    padding: theme.spacing.l,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
  failedTitle: {
    ...theme.type.label,
    color: theme.colors.ink,
  },
  failedText: {
    ...theme.type.caption,
    fontFamily: theme.fonts.regular,
    color: theme.colors.text,
  },
});

export default CoursesPage;
