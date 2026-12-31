import {AxiosError} from 'axios';

import api from '../../../services/api';
import {BaseFormError, FieldError} from '../../../models/base-form-error';
import {ConnectionError} from '../../../models/connection-error';
import {t} from '../../../i18n';

/** A code that was sent and can still be typed. */
export interface PendingEmailChange {
  /** The new email that was asked for. */
  email: string;
  /** The current email, masked by the API: where the code went. */
  sentTo: string;
  /** When the code stops working. */
  expiresAt: Date;
}

const PATH = '/profile/me/email-change';

/** The fields of the two steps, as the API names them. */
const FIELDS = ['email', 'code'];

const pendingFrom = (data: any): PendingEmailChange | null => {
  const expiresAt = new Date(data?.expiresAt);
  return typeof data?.email === 'string' &&
    typeof data?.sentTo === 'string' &&
    !Number.isNaN(expiresAt.getTime())
    ? {email: data.email, sentTo: data.sentTo, expiresAt}
    : null;
};

/**
 * Turns an API failure into something the screen can show, in the API's
 * own words where it sent some: next to a field (400 and 409), or as a
 * message (too many codes, the email that could not be sent).
 */
const shown = (err: unknown): Error => {
  if (!(err instanceof AxiosError)) {
    return err instanceof Error ? err : new Error(String(err));
  }
  if (!err.response) {
    return new ConnectionError('Network Error', t('common.connectionError'));
  }
  const {status, data} = err.response;
  const fields: FieldError[] = (
    Array.isArray(data?.fields) ? data.fields : []
  ).filter(
    (field: FieldError) =>
      FIELDS.includes(field?.field) && typeof field?.message === 'string',
  );
  if ((status === 400 || status === 409) && fields.length) {
    return new BaseFormError(
      t('account.checkFields'),
      fields[0].message,
      status,
      fields,
    );
  }
  const said =
    (status === 429 || status === 503) && typeof data?.message === 'string'
      ? data.message
      : undefined;
  return new BaseFormError(
    t('common.error'),
    said || t('common.serverError'),
    status ?? 500,
    [],
  );
};

/**
 * Asks for a code, which the API sends to the account's current email.
 * Asking again ends the earlier code.
 */
export const requestEmailChange = async (
  email: string,
): Promise<PendingEmailChange> => {
  try {
    const {data} = await api.post(PATH, {email: email.trim()});
    const pending = pendingFrom(data);
    if (!pending) {
      throw new BaseFormError(
        t('common.error'),
        t('common.serverError'),
        500,
        [],
      );
    }
    return pending;
  } catch (err) {
    throw shown(err);
  }
};

/**
 * The code that can still be typed, if there is one: for coming back to
 * the second step after the app was closed to read the email.
 */
export const pendingEmailChange =
  async (): Promise<PendingEmailChange | null> => {
    try {
      const {data} = await api.get(PATH);
      return pendingFrom(data?.pending);
    } catch (err) {
      throw shown(err);
    }
  };

/** Only the digits: a code copied as "482 913" is the same code. */
export const digitsOf = (code: string) => code.replace(/[^0-9]/g, '');

/** Changes the email with the code. Answers the account's new email. */
export const confirmEmailChange = async (code: string): Promise<string> => {
  try {
    const {data} = await api.post(`${PATH}/confirm`, {code: digitsOf(code)});
    return data?.email;
  } catch (err) {
    throw shown(err);
  }
};
