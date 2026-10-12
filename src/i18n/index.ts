import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';

import ptBR from './pt-BR';

export const resources = {'pt-BR': {translation: ptBR}} as const;

// Portuguese only in MVP 1; English is translation work after launch
// (RF-12): add an `en` file with the same keys and pick it from the device.
i18n.use(initReactI18next).init({
  resources,
  lng: 'pt-BR',
  fallbackLng: 'pt-BR',
  // Hermes has no Intl.PluralRules; the app has no plurals yet.
  compatibilityJSON: 'v3',
  interpolation: {escapeValue: false},
  // Load now, so text built when a module loads (yup messages, option
  // lists) is already translated. The language is picked once at startup.
  initImmediate: false,
  returnNull: false,
});

/** For code outside components: services, validation, toasts. */
export const t = i18n.t.bind(i18n);

export default i18n;
