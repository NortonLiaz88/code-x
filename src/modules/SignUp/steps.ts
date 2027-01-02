import * as yup from 'yup';

import {FieldError} from '../../models/base-form-error';
import {passwordRule} from '../Auth/password-rule';
import {Language} from '../../enums';
import {t} from '../../i18n';
import {languageName} from '../../utils/programming';

// Sign-up steps 1 to 5 (RF-16). Values are the API's enum values; step 6,
// the study schedule, comes back with MVP 3.
export interface SignUpForm {
  username: string;
  email: string;
  phoneNumber?: string;
  password: string;
  /** CodeX is for adults. The student says so; nothing about it is sent. */
  adult: boolean;
  /** Consent to the privacy policy (LGPD); sign-up sends its version. */
  privacyAccepted: boolean;
  programmingLanguage: string;
  knowledge: string;
  interests: string[];
  motivation?: string;
}

export type SignUpField = keyof SignUpForm;

export interface Option {
  value: string;
  label: string;
}

// Also the languages of "Trocar de curso", in the same order.
export const LANGUAGES: Option[] = [
  Language.Python,
  Language.JavaScript,
  Language.Java,
  Language.CPlusPlus,
].map(value => ({value, label: languageName(value)}));

export const KNOWLEDGE_LEVELS: Option[] = [
  {value: 'NOVICE', label: t('signUp.knowledge.NOVICE')},
  {value: 'BEGINNER', label: t('signUp.knowledge.BEGINNER')},
  {value: 'MIDDLE', label: t('signUp.knowledge.MIDDLE')},
  {value: 'PROFICIENT', label: t('signUp.knowledge.PROFICIENT')},
];

export const INTERESTS: Option[] = [
  {value: 'ALGORITHMS', label: t('signUp.interests.ALGORITHMS')},
  {value: 'CONDITIONAL', label: t('signUp.interests.CONDITIONAL')},
  {value: 'LOOPS', label: t('signUp.interests.LOOPS')},
  {value: 'VARIABLES', label: t('signUp.interests.VARIABLES')},
];

export const MOTIVATION_MAX = 500;

export type SignUpStep =
  | {kind: 'account'; question: string; fields: SignUpField[]}
  | {
      kind: 'choice';
      question: string;
      fields: [SignUpField];
      options: Option[];
      multiple: boolean;
    }
  | {kind: 'text'; question: string; fields: [SignUpField]};

export const STEPS: SignUpStep[] = [
  {
    kind: 'account',
    question: t('signUp.questions.account'),
    fields: [
      'username',
      'email',
      'phoneNumber',
      'password',
      'adult',
      'privacyAccepted',
    ],
  },
  {
    kind: 'choice',
    question: t('signUp.questions.language'),
    fields: ['programmingLanguage'],
    options: LANGUAGES,
    multiple: false,
  },
  {
    kind: 'choice',
    question: t('signUp.questions.knowledge'),
    fields: ['knowledge'],
    options: KNOWLEDGE_LEVELS,
    multiple: false,
  },
  {
    kind: 'choice',
    question: t('signUp.questions.interests'),
    fields: ['interests'],
    options: INTERESTS,
    multiple: true,
  },
  {
    kind: 'text',
    question: t('signUp.questions.motivation'),
    fields: ['motivation'],
  },
];

const REQUIRED = t('validation.required');
const CHOOSE = t('validation.choose');
const ADULT = t('signUp.adultRequired');
const PRIVACY = t('signUp.consentRequired');

// The same rules the API checks, so most mistakes show before sending.
export const signUpSchema: yup.ObjectSchema<SignUpForm> = yup.object({
  username: yup
    .string()
    .trim()
    .required(REQUIRED)
    .min(3, t('validation.usernameMin'))
    .max(32, t('validation.usernameMax'))
    .matches(/^[\w.-]+$/, t('validation.usernameChars')),
  email: yup
    .string()
    .trim()
    .required(REQUIRED)
    .email(t('validation.invalidEmail')),
  phoneNumber: yup
    .string()
    .trim()
    .optional()
    .matches(/^\+?[0-9]{8,15}$/, {
      message: t('validation.phone'),
      excludeEmptyString: true,
    }),
  password: passwordRule(),
  adult: yup.boolean().required(ADULT).oneOf([true], ADULT),
  privacyAccepted: yup.boolean().required(PRIVACY).oneOf([true], PRIVACY),
  programmingLanguage: yup.string().required(CHOOSE),
  knowledge: yup.string().required(CHOOSE),
  interests: yup.array(yup.string().required()).min(1, CHOOSE).required(CHOOSE),
  motivation: yup
    .string()
    .trim()
    .optional()
    .max(MOTIVATION_MAX, t('validation.maxChars', {max: MOTIVATION_MAX})),
});

/** Without a password, for who signs up with Google, GitHub or Facebook. */
export const socialSignUpSchema = signUpSchema.shape({
  password: yup.string().defined(),
}) as yup.ObjectSchema<SignUpForm>;

/** The step that asks for a field, or -1. */
export const stepOfField = (field: string): number =>
  STEPS.findIndex(step => step.fields.includes(field as SignUpField));

/** The API names profile fields as `profile.<name>`; the form doesn't. */
export const formFieldOf = (apiField: string): string =>
  apiField === 'privacyPolicyVersion'
    ? 'privacyAccepted'
    : apiField.replace(/^profile\./, '');

/** The first step with one of these errors, or -1. */
export const firstStepWithError = (errors: FieldError[]): number => {
  const steps = errors
    .map(error => stepOfField(formFieldOf(error.field)))
    .filter(step => step >= 0);
  return steps.length ? Math.min(...steps) : -1;
};

/** The body of POST /auth/register. An empty password is left out. */
export const toRegisterBody = (
  form: SignUpForm,
  privacyPolicyVersion: string,
) => {
  const phoneNumber = form.phoneNumber?.trim();
  const motivation = form.motivation?.trim();
  return {
    username: form.username.trim(),
    email: form.email.trim(),
    ...(form.password ? {password: form.password} : {}),
    privacyPolicyVersion,
    ...(phoneNumber ? {phoneNumber} : {}),
    profile: {
      programmingLanguage: form.programmingLanguage,
      knowledge: form.knowledge,
      interests: form.interests,
      ...(motivation ? {motivation} : {}),
    },
  };
};
