import React, {useCallback, useEffect, useMemo, useRef} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {ArrowRight2} from 'iconsax-react-native';

import DefaultButton from '../../../../components/DefaultButton';
import {ListGroup} from '../../../../components/List';
import {useAnnounceHere} from '../../../../hooks/useAnnounceHere';
import {t} from '../../../../i18n';
import theme from '../../../../styles/theme';
import {languageName} from '../../../../utils/programming';
import {useHome} from '../../../Home/hooks/use-home';
import {
  buildPath,
  courseProgressText,
  levelText,
} from '../../../Home/utils/path';

/**
 * "Curso" in Conta (MVP 2): the student's course, how far they are in
 * it, and the way to its lessons. It reads the same course as the Início
 * tab and loads it again each time Conta comes into view, so a lesson
 * just finished is counted. A course that fails to load says so here and
 * leaves the rest of Conta as it is.
 */
export const CourseProgress: React.FC = () => {
  const {course, courseStatus, fetchCourses} = useHome();
  const {navigate} = useNavigation();

  useFocusEffect(
    useCallback(() => {
      fetchCourses();
    }, [fetchCourses]),
  );

  // Said here too: the Início tab is quiet while Conta is open. A failure
  // left from that tab is not news: the course is loading again.
  const announce = useAnnounceHere();
  const failed = !course && courseStatus === 'failed';
  const known = useRef(failed);
  useEffect(() => {
    if (failed && !known.current) {
      announce(t('account.courseFailed'));
    }
    known.current = failed;
  }, [failed, announce]);

  const path = useMemo(() => buildPath(course?.activities), [course]);
  // The tab, as tapping it would open it: a lesson left open stays open.
  const openLessons = () => navigate('HomeStack');

  const row = (
    title: string,
    caption: string,
    more: {bar?: boolean; hint?: string} = {},
  ) => (
    <Pressable
      accessibilityRole="button"
      // One sentence after another, whether or not the first has its stop.
      accessibilityLabel={`${title.replace(/\.$/, '')}. ${caption}`}
      accessibilityHint={more.hint}
      onPress={openLessons}
      style={({pressed}) => [styles.row, pressed && styles.pressed]}
      testID="account-course">
      <View style={styles.words}>
        <Text style={styles.name}>{title}</Text>
        {more.bar && (
          // Drawn only: the line under it says the same in words.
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
        )}
        <Text style={styles.caption}>{caption}</Text>
      </View>
      <ArrowRight2 color={theme.colors.muted} size={18} />
    </Pressable>
  );

  let content: React.ReactNode;
  if (course) {
    const name = [languageName(course.language), levelText(course.level)]
      .filter(Boolean)
      .join(' · ');
    content =
      path.total > 0
        ? row(name, courseProgressText(path.finished, path.total), {
            bar: true,
            hint: t('account.courseHint'),
          })
        : row(name, t('account.courseEmpty'), {hint: t('account.courseHint')});
  } else if (courseStatus === 'noCourse') {
    content = row(t('account.courseNone'), t('account.courseNoneHint'));
  } else if (courseStatus === 'failed') {
    content = (
      <View style={styles.message} testID="account-course-failed">
        <Text style={styles.messageText}>{t('account.courseFailed')}</Text>
        <DefaultButton
          type="SECONDARY"
          title={t('common.tryAgain')}
          onPress={fetchCourses}
          style={styles.retry}
          testID="account-course-retry"
        />
      </View>
    );
  } else {
    content = (
      <View style={styles.message} testID="account-course-loading">
        <Text style={styles.messageText} accessibilityLiveRegion="polite">
          {t('account.courseLoading')}
        </Text>
      </View>
    );
  }

  return <ListGroup title={t('account.course')}>{content}</ListGroup>;
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.m,
    paddingVertical: theme.spacing.m,
    paddingHorizontal: theme.spacing.l,
  },
  pressed: {
    backgroundColor: theme.colors.ground,
  },
  words: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  name: {
    fontFamily: theme.fonts.bold,
    fontSize: 16,
    lineHeight: 22,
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
  caption: {
    ...theme.type.caption,
    fontFamily: theme.fonts.regular,
    color: theme.colors.muted,
  },
  message: {
    gap: theme.spacing.m,
    paddingVertical: theme.spacing.m,
    paddingHorizontal: theme.spacing.l,
  },
  messageText: {
    ...theme.type.body,
    color: theme.colors.text,
  },
  retry: {
    width: 'auto',
    alignSelf: 'flex-start',
  },
});
