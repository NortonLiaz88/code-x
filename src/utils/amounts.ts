import {format} from 'date-fns';
import {ptBR} from 'date-fns/locale';

import {t} from '../i18n';

/** "1 dia", "6 dias" and "0 dias". */
export const daysText = (count: number) =>
  t(count === 1 ? 'amount.daysOne' : 'amount.daysMany', {count});

/** "20 XP": the unit has no plural. */
export const xpText = (count: number) => t('amount.xp', {count});

/** The month's name as it goes in a sentence: "dezembro". */
export const monthName = (date: Date = new Date()) =>
  format(date, 'MMMM', {locale: ptBR});

/**
 * A count the API sent, or null for anything else: a missing field must
 * never show as a zero the student didn't earn.
 */
export const countOf = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : null;
