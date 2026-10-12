import * as yup from 'yup';

import {passwordRule} from '../Auth/password-rule';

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
      .required('Esse campo é obrigatório.')
      .email('Email inválido.'),
  });

export const resetPasswordSchema: yup.ObjectSchema<ResetPasswordForm> =
  yup.object({
    password: passwordRule(),
    confirmation: yup
      .string()
      .required('Repita a nova senha.')
      .oneOf([yup.ref('password')], 'As senhas não são iguais.'),
  });
