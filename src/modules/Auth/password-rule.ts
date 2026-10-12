import * as yup from 'yup';

// The API's rule (IsAppPassword): every password a student sets also works
// at login.
export const passwordRule = () =>
  yup
    .string()
    .required('Esse campo é obrigatório.')
    .min(6, 'A senha deve ter pelo menos 6 caracteres.')
    .max(32, 'A senha deve ter até 32 caracteres.')
    .matches(/[0-9]/, 'A senha deve ter pelo menos um número.');
