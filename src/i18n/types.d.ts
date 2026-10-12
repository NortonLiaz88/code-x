import 'i18next';
import ptBR from './pt-BR';

// Unknown keys fail the type check.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: {translation: typeof ptBR};
  }
}
