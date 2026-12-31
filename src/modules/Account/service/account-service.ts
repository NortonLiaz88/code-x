import {AxiosError} from 'axios';

import api from '../../../services/api';
import {BaseFormError, FieldError} from '../../../models/base-form-error';
import {ConnectionError} from '../../../models/connection-error';
import {IEditAccount} from '../../../models/account';
import {t} from '../../../i18n';

// API field name -> Account form field name.
const FORM_FIELDS: Record<string, keyof IEditAccount> = {
  username: 'username',
  currentPassword: 'currentPassword',
  newPassword: 'newPassword',
  soundEffects: 'soundEffects',
  vibration: 'hapticFeedback',
  chatAnimation: 'animations',
};

/** Turns an API failure into something the form can show. */
const formError = (err: unknown): Error => {
  if (!(err instanceof AxiosError)) {
    return err instanceof Error ? err : new Error(String(err));
  }
  if (!err.response) {
    return new ConnectionError('Network Error', t('common.connectionError'));
  }
  const {status, data} = err.response;
  const fields: FieldError[] = (data?.fields ?? [])
    .filter((field: FieldError) => FORM_FIELDS[field.field])
    .map((field: FieldError) => ({...field, field: FORM_FIELDS[field.field]}));
  if ((status === 400 || status === 409) && fields.length) {
    return new BaseFormError(
      t('account.checkFields'),
      fields[0].message,
      status,
      fields,
    );
  }
  return new BaseFormError(
    t('common.error'),
    t('common.serverError'),
    status ?? 500,
    [],
  );
};

/**
 * Saves the Account form: name and the accessibility switches, and the
 * password only when a new one was typed. The email has its own screen
 * and its own service (email-change-service): it changes with a code.
 */
export const saveAccount = async (form: IEditAccount): Promise<void> => {
  try {
    await api.patch('/profile/me', {
      username: form.username,
      soundEffects: form.soundEffects,
      vibration: form.hapticFeedback,
      chatAnimation: form.animations,
    });
    if (form.newPassword) {
      await api.patch('/profile/me/password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
    }
  } catch (err) {
    throw formError(err);
  }
};

/** The Account switches that save as soon as they are tapped. */
export type AccountSwitch = 'soundEffects' | 'hapticFeedback' | 'animations';

// Account form switch -> API field.
const SWITCH_FIELDS: Record<AccountSwitch, string> = {
  soundEffects: 'soundEffects',
  hapticFeedback: 'vibration',
  animations: 'chatAnimation',
};

/** Saves one switch on its own, without the password or other fields. */
export const saveSwitch = async (
  name: AccountSwitch,
  value: boolean,
): Promise<void> => {
  try {
    await api.patch('/profile/me', {[SWITCH_FIELDS[name]]: value});
  } catch (err) {
    throw formError(err);
  }
};
