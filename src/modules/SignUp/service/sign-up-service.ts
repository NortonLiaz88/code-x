import {AxiosError} from 'axios';

import api from '../../../services/api';
import {BaseFormError, FieldError} from '../../../models/base-form-error';
import {ConnectionError} from '../../../models/connection-error';
import {ILoginResponse} from '../../Auth/models/login-response';
import {
  registerWithSocialLogin,
  SocialLoginExpired,
} from '../../SocialLogin/service/social-login-service';
import {formFieldOf, SignUpForm, toRegisterBody} from '../steps';
import {t} from '../../../i18n';

/** Signing up with a provider took too long: it has to start again. */
export const isExpired = (err: unknown) => err instanceof SocialLoginExpired;

/**
 * Creates the account. With `social`, it opens with Google, GitHub or
 * Facebook and the answer is its session. A 400 or 409 becomes a BaseFormError whose fields name
 * form fields; no answer from the server becomes a ConnectionError.
 */
export const signUpService = async (
  form: SignUpForm,
  privacyPolicyVersion: string,
  social = false,
): Promise<ILoginResponse | null> => {
  const body = toRegisterBody(form, privacyPolicyVersion);
  try {
    if (social) {
      return await registerWithSocialLogin(body);
    }
    await api.post('/auth/register', body);
    return null;
  } catch (err) {
    if (!(err instanceof AxiosError)) {
      throw err;
    }
    const status = err.response?.status;
    if (!err.response) {
      throw new ConnectionError('Network Error', t('common.connectionError'));
    }
    if (status === 410) {
      throw new SocialLoginExpired();
    }
    if (status === 400 || status === 409) {
      const fields: FieldError[] = (err.response.data?.fields ?? []).map(
        (field: FieldError) => ({
          field: formFieldOf(field.field),
          message: field.message,
        }),
      );
      throw new BaseFormError(
        status === 409 ? t('signUp.accountExists') : t('signUp.checkData'),
        status === 409
          ? t('signUp.accountExistsMessage')
          : t('signUp.checkDataMessage'),
        status,
        fields,
      );
    }
    throw new BaseFormError(
      'Server Error',
      t('common.serverError'),
      status ?? 500,
      [],
    );
  }
};
