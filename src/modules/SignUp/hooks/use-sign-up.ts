import {useEffect, useRef, useState} from 'react';
import {useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import {showToast} from '../../../utils/toast';

import {useAuthProvider} from '../../Auth/hooks/use-auth';
import {BaseFormError} from '../../../models/base-form-error';
import {ConnectionError} from '../../../models/connection-error';
import {SocialSignUp} from '../../SocialLogin/providers';
import {isExpired, signUpService} from '../service/sign-up-service';
import {fetchPrivacyPolicy} from '../../Privacy/service/privacy-service';
import {
  firstStepWithError,
  SignUpField,
  SignUpForm,
  signUpSchema,
  socialSignUpSchema,
  STEPS,
} from '../steps';
import {t} from '../../../i18n';

const showError = (title: string, message: string) =>
  showToast({
    type: 'error',
    title,
    message,
  });

/**
 * What Continuar did: the step had something to fix, the API refused the
 * account (a toast says why), or it went on.
 * `expired`: the time to sign up with a provider is over.
 */
export type NextResult = 'wrong' | 'refused' | 'expired' | 'done';

/**
 * One question per step. Continuar checks only the current step; the last
 * step creates the account and signs in, which opens the app.
 */
export function useSignUp(social?: SocialSignUp) {
  const {signInWith, signInWithSession} = useAuthProvider();
  const [step, setStep] = useState(0);
  const [sending, setSending] = useState(false);
  // The policy version the student is shown and accepts.
  const policyVersion = useRef<string | null>(null);

  useEffect(() => {
    fetchPrivacyPolicy()
      .then(policy => {
        policyVersion.current = policy.version;
      })
      .catch(() => undefined);
  }, []);

  const form = useForm<SignUpForm>({
    resolver: yupResolver(social ? socialSignUpSchema : signUpSchema),
    mode: 'onTouched',
    shouldFocusError: false,
    defaultValues: {
      username: '',
      email: social?.email ?? '',
      phoneNumber: '',
      password: '',
      adult: false,
      privacyAccepted: false,
      programmingLanguage: '',
      knowledge: '',
      interests: [],
      motivation: '',
    },
  });

  const isLast = step === STEPS.length - 1;

  const submit = async (): Promise<NextResult> => {
    const values = form.getValues();
    setSending(true);
    try {
      policyVersion.current ??= (await fetchPrivacyPolicy()).version;
      const session = await signUpService(
        values,
        policyVersion.current,
        !!social,
      );
      if (session) {
        await signInWithSession(session);
        setSending(false);
        return 'done';
      }
    } catch (err) {
      setSending(false);
      if (isExpired(err)) {
        showError(t('login.failedTitle'), t('socialLogin.expired'));
        return 'expired';
      }
      if (err instanceof BaseFormError) {
        err.fields.forEach(({field, message}) =>
          form.setError(field as SignUpField, {type: 'server', message}),
        );
        const back = firstStepWithError(err.fields);
        if (back >= 0) {
          setStep(back);
        }
        showError(err.name, err.message);
      } else if (err instanceof ConnectionError) {
        showError(t('common.noConnection'), err.message);
      } else {
        showError(t('common.error'), t('signUp.createFailed'));
      }
      return 'refused';
    }
    // The account exists now; if signing in fails, the toast says why and
    // the student can log in from the start screen.
    await signInWith({email: values.email.trim(), password: values.password});
    setSending(false);
    return 'done';
  };

  const next = async (): Promise<NextResult> => {
    const valid = await form.trigger(STEPS[step].fields);
    if (!valid) {
      return 'wrong';
    }
    if (isLast) {
      return submit();
    }
    setStep(step + 1);
    return 'done';
  };

  /** False on the first step, so the screen can leave sign-up. */
  const back = () => {
    if (step === 0) {
      return false;
    }
    setStep(step - 1);
    return true;
  };

  return {
    form,
    step: STEPS[step],
    stepIndex: step,
    progress: (step + 1) / STEPS.length,
    isLast,
    sending,
    next,
    back,
  };
}
