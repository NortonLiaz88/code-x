import * as yup from 'yup';

import {FieldError} from '../../models/base-form-error';
import {passwordRule} from '../Auth/password-rule';

// Sign-up steps 1 to 5 (RF-16). Values are the API's enum values; step 6,
// the study schedule, comes back with MVP 3.
export interface SignUpForm {
  username: string;
  email: string;
  phoneNumber?: string;
  password: string;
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

export const LANGUAGES: Option[] = [
  {value: 'Python', label: 'Python'},
  {value: 'JavaScript', label: 'JavaScript'},
  {value: 'Java', label: 'Java'},
  {value: 'CPlusPlus', label: 'C++'},
];

export const KNOWLEDGE_LEVELS: Option[] = [
  {value: 'NOVICE', label: 'Nunca programei'},
  {value: 'BEGINNER', label: 'Entendo a lógica'},
  {value: 'MIDDLE', label: 'Já fiz alguns programas simples'},
  {value: 'PROFICIENT', label: 'Já programo com confiança'},
];

export const INTERESTS: Option[] = [
  {value: 'ALGORITHMS', label: 'Algoritmos'},
  {value: 'CONDITIONAL', label: 'Condicionais'},
  {value: 'LOOPS', label: 'Laços de repetição'},
  {value: 'VARIABLES', label: 'Variáveis'},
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
    question:
      'Vamos criar sua conta. A senha precisa de pelo menos 6 caracteres e um número.',
    fields: ['username', 'email', 'phoneNumber', 'password', 'privacyAccepted'],
  },
  {
    kind: 'choice',
    question: 'Qual linguagem de programação você quer aprender?',
    fields: ['programmingLanguage'],
    options: LANGUAGES,
    multiple: false,
  },
  {
    kind: 'choice',
    question: 'Quanto você já sabe de programação?',
    fields: ['knowledge'],
    options: KNOWLEDGE_LEVELS,
    multiple: false,
  },
  {
    kind: 'choice',
    question: 'Quais tópicos te interessam? Pode escolher mais de um.',
    fields: ['interests'],
    options: INTERESTS,
    multiple: true,
  },
  {
    kind: 'text',
    question: 'Por que você quer aprender a programar? Se preferir, pule.',
    fields: ['motivation'],
  },
];

const REQUIRED = 'Esse campo é obrigatório.';
const CHOOSE = 'Escolha uma opção.';
const PRIVACY = 'Para criar a conta, aceite a política de privacidade.';

// The same rules the API checks, so most mistakes show before sending.
export const signUpSchema: yup.ObjectSchema<SignUpForm> = yup.object({
  username: yup
    .string()
    .trim()
    .required(REQUIRED)
    .min(3, 'Use pelo menos 3 caracteres.')
    .max(32, 'Use até 32 caracteres.')
    .matches(/^[\w.-]+$/, 'Use só letras, números, ponto, hífen ou _.'),
  email: yup.string().trim().required(REQUIRED).email('Email inválido.'),
  phoneNumber: yup
    .string()
    .trim()
    .optional()
    .matches(/^\+?[0-9]{8,15}$/, {
      message: 'Use só números, de 8 a 15 dígitos.',
      excludeEmptyString: true,
    }),
  password: passwordRule(),
  privacyAccepted: yup.boolean().required(PRIVACY).oneOf([true], PRIVACY),
  programmingLanguage: yup.string().required(CHOOSE),
  knowledge: yup.string().required(CHOOSE),
  interests: yup.array(yup.string().required()).min(1, CHOOSE).required(CHOOSE),
  motivation: yup
    .string()
    .trim()
    .optional()
    .max(MOTIVATION_MAX, `Use até ${MOTIVATION_MAX} caracteres.`),
});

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

/** The body of POST /auth/register. */
export const toRegisterBody = (
  form: SignUpForm,
  privacyPolicyVersion: string,
) => {
  const phoneNumber = form.phoneNumber?.trim();
  const motivation = form.motivation?.trim();
  return {
    username: form.username.trim(),
    email: form.email.trim(),
    password: form.password,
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
