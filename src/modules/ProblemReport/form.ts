import * as yup from 'yup';

import {t} from '../../i18n';
import {MAX_PROBLEM_TEXT, PROBLEM_KINDS, ProblemForm} from './models';

/**
 * A kind from the list, and a text of up to 1000 characters, which only
 * "Outro problema" needs: the other kinds already say what happened.
 */
export const problemSchema = yup.object({
  kind: yup
    .string()
    .nullable()
    .required(t('report.chooseKind'))
    .oneOf([...PROBLEM_KINDS], t('report.chooseKind')),
  text: yup
    .string()
    .ensure()
    .max(MAX_PROBLEM_TEXT, t('validation.maxChars', {max: MAX_PROBLEM_TEXT}))
    .when('kind', {
      is: 'other',
      then: schema =>
        schema.test(
          'written',
          t('report.textNeeded'),
          value => !!value?.trim(),
        ),
    }),
}) as unknown as yup.ObjectSchema<ProblemForm>;
