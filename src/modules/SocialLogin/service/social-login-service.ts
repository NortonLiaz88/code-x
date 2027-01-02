import {AxiosError} from 'axios';
import {NativeModules, Platform} from 'react-native';

import api from '../../../services/api';
import {BaseFormError} from '../../../models/base-form-error';
import {ConnectionError} from '../../../models/connection-error';
import {ILoginResponse} from '../../Auth/models/login-response';
import {apiMessage} from '../../../utils/api-message';
import {t} from '../../../i18n';
import {
  isProvider,
  SOCIAL_PROVIDERS,
  SocialProvider,
  SocialSignUp,
} from '../providers';
import {forgetTripSecret, loadTripSecret, saveTripSecret} from './trip-store';

/** The time is over, or the sign-in was started somewhere else. */
export class SocialLoginExpired extends Error {
  constructor() {
    super(t('socialLogin.expired'));
    this.name = 'SocialLoginExpired';
  }
}

export type FinishResult =
  | ({status: 'signed_in'} & ILoginResponse)
  | ({status: 'new_account'} & SocialSignUp)
  | {
      status: 'account_exists';
      provider: SocialProvider;
      email: string;
      entersWith: ('password' | SocialProvider)[];
    };

const readable = (err: unknown): Error => {
  if (!(err instanceof AxiosError)) {
    return err instanceof Error ? err : new Error(String(err));
  }
  if (!err.response) {
    return new ConnectionError('Network Error', t('common.connectionError'));
  }
  const {status} = err.response;
  if (status === 410) {
    return new SocialLoginExpired();
  }
  return new BaseFormError(
    t('login.failedTitle'),
    apiMessage(err) ?? t('common.serverError'),
    status,
    [],
  );
};

/** Android only: an iPhone app with these also needs Sign in with Apple. */
const available = () =>
  Platform.OS === 'android' && !!NativeModules.Browser?.open;

/**
 * The providers the API has keys for. None when it can't be asked, or is
 * older than this: email and password are always there.
 */
export const fetchProviders = async (): Promise<SocialProvider[]> => {
  if (!available()) {
    return [];
  }
  try {
    const {data} = await api.get('/auth/social');
    const on: unknown[] = data?.providers ?? [];
    return SOCIAL_PROVIDERS.filter(provider => on.includes(provider));
  } catch {
    return [];
  }
};

/** Opens the provider's page. The answer comes as a codex:// link. */
export const startSocialLogin = async (
  provider: SocialProvider,
): Promise<void> => {
  let trip: {url: string; secret: string};
  try {
    trip = (await api.post(`/auth/social/${provider}/start`)).data;
  } catch (err) {
    throw readable(err);
  }
  await saveTripSecret(trip.secret);
  try {
    await NativeModules.Browser.open(trip.url);
  } catch {
    await forgetTripSecret();
    throw new Error(t('socialLogin.noBrowser'));
  }
};

/** Runs a step with the secret of the trip, which ends with the sign-in. */
const withSecret = async <T>(
  step: (secret: string) => Promise<{data: T}>,
): Promise<T> => {
  const secret = await loadTripSecret();
  if (!secret) {
    throw new SocialLoginExpired();
  }
  return (await step(secret)).data;
};

/** Trades the code of the link for what comes next. */
export const finishSocialLogin = async (
  code: string,
): Promise<FinishResult> => {
  try {
    const result = await withSecret<FinishResult>(secret =>
      api.post('/auth/social/finish', {secret, code}),
    );
    if (result.status === 'signed_in') {
      await forgetTripSecret();
    } else if (!isProvider(result.provider)) {
      throw new Error(t('common.somethingWrong'));
    }
    return result;
  } catch (err) {
    // A link that arrived cut. What the API says of it is for a developer.
    if (err instanceof AxiosError && err.response?.status === 400) {
      throw new BaseFormError(
        t('login.failedTitle'),
        t('socialLogin.failed'),
        400,
        [],
      );
    }
    throw readable(err);
  }
};

/** Links the provider to the account that has the same email. */
export const linkSocialLogin = async (
  password: string,
): Promise<ILoginResponse> => {
  try {
    const session = await withSecret<ILoginResponse>(secret =>
      api.post('/auth/social/link', {secret, password}),
    );
    await forgetTripSecret();
    return session;
  } catch (err) {
    if (err instanceof AxiosError && err.response?.status === 404) {
      const message = t('socialLogin.wrongPassword');
      throw new BaseFormError(t('login.failedTitle'), message, 404, [
        {field: 'password', message},
      ]);
    }
    throw readable(err);
  }
};

/** Creates the account without a password. Errors are axios's own. */
export const registerWithSocialLogin = async (
  body: object,
): Promise<ILoginResponse> => {
  const session = await withSecret<ILoginResponse>(secret =>
    api.post('/auth/social/register', {...body, secret}),
  );
  await forgetTripSecret();
  return session;
};
