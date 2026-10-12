import * as yup from 'yup';
import {t} from '../../i18n';

// The API's rule (IsAppPassword): every password a student sets also works
// at login.
export const passwordRule = () =>
  yup
    .string()
    .required(t('validation.required'))
    .min(6, t('validation.passwordMin'))
    .max(32, t('validation.passwordMax'))
    .matches(/[0-9]/, t('validation.passwordNumber'));
