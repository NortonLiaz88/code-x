import {AxiosError} from 'axios';

import api from '../../../services/api';
import {BaseFormError, FieldError} from '../../../models/base-form-error';
import {ConnectionError} from '../../../models/connection-error';
import {t} from '../../../i18n';

/** The reset link is unknown, already used or expired. */
export class ExpiredResetLink extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ExpiredResetLink';
  }
}

export const EXPIRED_LINK_MESSAGE = t('passwordReset.expired');

const connectionError = () =>
  new ConnectionError('Network Error', t('common.connectionError'));

const serverError = (status?: number) =>
  new BaseFormError('Server Error', t('common.serverError'), status ?? 500, []);

/**
 * Asks for a reset link by email. The API answers the same whether or not
 * the email has an account; this returns its message.
 */
export const requestPasswordReset = async (email: string): Promise<string> => {
  try {
    const {data} = await api.post('/auth/forgot-password', {
      email: email.trim(),
    });
    return data?.message;
  } catch (err) {
    if (!(err instanceof AxiosError)) {
      throw err;
    }
    if (!err.response) {
      throw connectionError();
    }
    if (err.response.status === 400) {
      const message = t('validation.invalidEmail');
      throw new BaseFormError(t('passwordReset.checkEmail'), message, 400, [
        {field: 'email', message},
      ]);
    }
    throw serverError(err.response.status);
  }
};

/**
 * Sets the new password with the token from the link. A 400 that names
 * fields is a password the API refused; any other 400 is a dead link.
 */
export const resetPassword = async (
  token: string,
  password: string,
): Promise<void> => {
  try {
    await api.post('/auth/reset-password', {token, password});
  } catch (err) {
    if (!(err instanceof AxiosError)) {
      throw err;
    }
    if (!err.response) {
      throw connectionError();
    }
    if (err.response.status === 400) {
      const fields: FieldError[] = (err.response.data?.fields ?? []).filter(
        (field: FieldError) => field.field === 'password',
      );
      if (fields.length) {
        throw new BaseFormError(
          t('passwordReset.checkPassword'),
          fields[0].message,
          400,
          fields,
        );
      }
      throw new ExpiredResetLink(EXPIRED_LINK_MESSAGE);
    }
    throw serverError(err.response.status);
  }
};
