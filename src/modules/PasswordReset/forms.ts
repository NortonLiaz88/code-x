import * as yup from 'yup';

import {passwordRule} from '../Auth/password-rule';
import {t} from '../../i18n';

export interface ForgotPasswordForm {
  email: string;
}

export interface ResetPasswordForm {
  password: string;
  confirmation: string;
}

export const forgotPasswordSchema: yup.ObjectSchema<ForgotPasswordForm> =
  yup.object({
    email: yup
      .string()
      .trim()
      .required(t('validation.required'))
      .email(t('validation.invalidEmail')),
  });

export const resetPasswordSchema: yup.ObjectSchema<ResetPasswordForm> =
  yup.object({
    password: passwordRule(),
    confirmation: yup
      .string()
      .required(t('validation.repeatPassword'))
      .oneOf([yup.ref('password')], t('validation.passwordsDiffer')),
  });
