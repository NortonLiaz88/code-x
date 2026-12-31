import React, {useEffect} from 'react';
import {StyleSheet, Text, useWindowDimensions, View} from 'react-native';

import DefaultButton from '../../../../components/DefaultButton';
import {ListGroup} from '../../../../components/List';
import {useAnnounceHere} from '../../../../hooks/useAnnounceHere';
import {t} from '../../../../i18n';
import {ProfileResponseDTO} from '../../../../models/profile';
import theme from '../../../../styles/theme';
import {countOf, daysText, monthName, xpText} from '../../../../utils/amounts';
import {diamondsText} from '../../../Home/utils/path';
import {useAccount} from '../../hooks/account';

/** One number of "Progresso": the amount with its unit, over what it counts. */
export interface Stat {
  key: 'daysThisMonth' | 'daysTotal' | 'diamonds' | 'xp';
  amount: string;
  caption: string;
}

/**
 * The student's numbers, from the profile. A student with no progress
 * yet has zeros, in words. Study days are left out when the API doesn't
 * send them (an older one): a zero there would be wrong.
 */
export function progressStats(
  profile: ProfileResponseDTO,
  today: Date = new Date(),
): Stat[] {
  const progress = profile.progress;
  const thisMonth = progress ? countOf(progress.studyDaysThisMonth) : 0;
  const total = progress ? countOf(progress.studyDaysTotal) : 0;
  const diamonds = countOf(progress?.accumulatedDiamonds) ?? 0;
  const xp = countOf(progress?.accumulatedExpirience) ?? 0;
  const days: Stat[] =
    thisMonth === null || total === null
      ? []
      : [
          {
            key: 'daysThisMonth',
            amount: daysText(thisMonth),
            caption: t('account.daysThisMonth', {month: monthName(today)}),
          },
          {
            key: 'daysTotal',
            amount: daysText(total),
            caption: t('account.daysTotal'),
          },
        ];
  return [
    ...days,
    {
      key: 'diamonds',
      amount: diamondsText(diamonds),
      caption: t(
        diamonds === 1
          ? 'account.diamondsEarnedOne'
          : 'account.diamondsEarnedMany',
      ),
    },
    {key: 'xp', amount: xpText(xp), caption: t('account.xpName')},
  ];
}

// A cell holds "de estudo em dezembro" on one or two lines from this
// width; under it, or with a large font, the cells go one under another.
const CELL_MIN_WIDTH = 140;
const SCREEN_PADDING = theme.spacing.l;

/** Whether two cells fit side by side in a card as wide as the screen. */
export const statsInTwoColumns = (width: number, fontScale: number) =>
  (width - 2 * SCREEN_PADDING - 2) / 2 >= CELL_MIN_WIDTH * fontScale;

/**
 * "Progresso" in Conta (MVP 2): study days this month and in total,
 * diamonds and XP. Until the profile arrives it says it is loading, and
 * when it doesn't arrive it says so with a way to try again: a number is
 * shown only when the API sent it. Each cell is one item for a screen
 * reader: "6 dias de estudo em dezembro".
 */
export const ProgressStats: React.FC = () => {
  const {profile, profileStatus, fetchProfile} = useAccount();
  const {width, fontScale} = useWindowDimensions();
  const twoColumns = statsInTwoColumns(width, fontScale);

  // Said once for each failure, while Conta is the screen that is open.
  const announce = useAnnounceHere();
  const failed = profileStatus === 'failed';
  const stale = failed && !!profile;
  useEffect(() => {
    if (failed) {
      announce(t(stale ? 'account.progressStale' : 'account.progressFailed'));
    }
  }, [failed, stale, announce]);

  if (!profile) {
    return (
      <ListGroup title={t('account.progress')}>
        {failed ? (
          <View style={styles.message} testID="account-progress-failed">
            <Text style={styles.messageText}>
              {t('account.progressFailed')}
            </Text>
            <DefaultButton
              type="SECONDARY"
              title={t('common.tryAgain')}
              onPress={fetchProfile}
              style={styles.retry}
              testID="account-progress-retry"
            />
          </View>
        ) : (
          <View style={styles.message} testID="account-progress-loading">
            <Text style={styles.messageText} accessibilityLiveRegion="polite">
              {t('account.progressLoading')}
            </Text>
          </View>
        )}
      </ListGroup>
    );
  }

  return (
    <ListGroup
      title={t('account.progress')}
      // The numbers on screen are the last ones that arrived.
      footnote={stale ? t('account.progressStale') : undefined}>
      <View style={styles.grid} testID="account-progress">
        {progressStats(profile).map((stat, index) => (
          <View
            key={stat.key}
            accessible
            accessibilityLabel={`${stat.amount} ${stat.caption}`}
            style={[
              styles.cell,
              twoColumns ? styles.half : styles.whole,
              twoColumns && index % 2 === 1 && styles.lineLeft,
              index >= (twoColumns ? 2 : 1) && styles.lineTop,
            ]}
            testID={`account-stat-${stat.key}`}>
            <Text style={styles.amount}>{stat.amount}</Text>
            <Text style={styles.caption}>{stat.caption}</Text>
          </View>
        ))}
      </View>
    </ListGroup>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    paddingVertical: theme.spacing.m,
    paddingHorizontal: theme.spacing.l,
  },
  half: {
    width: '50%',
  },
  whole: {
    width: '100%',
  },
  lineLeft: {
    borderLeftWidth: 1,
    borderLeftColor: theme.colors.line,
  },
  lineTop: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.line,
  },
  amount: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 20,
    lineHeight: 26,
    color: theme.colors.ink,
  },
  caption: {
    ...theme.type.caption,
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
