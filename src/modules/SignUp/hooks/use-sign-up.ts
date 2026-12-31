import {useEffect, useRef, useState} from 'react';
import {useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import {showToast} from '../../../utils/toast';

import {useAuthProvider} from '../../Auth/hooks/use-auth';
import {BaseFormError} from '../../../models/base-form-error';
import {ConnectionError} from '../../../models/connection-error';
import {signUpService} from '../service/sign-up-service';
import {fetchPrivacyPolicy} from '../../Privacy/service/privacy-service';
import {
  firstStepWithError,
  SignUpField,
  SignUpForm,
  signUpSchema,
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
 * One question per step. Continuar checks only the current step; the last
 * step creates the account and signs in, which opens the app.
 */
export function useSignUp() {
  const {signInWith} = useAuthProvider();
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
    resolver: yupResolver(signUpSchema),
    mode: 'onTouched',
    defaultValues: {
      username: '',
      email: '',
      phoneNumber: '',
      password: '',
      privacyAccepted: false,
      programmingLanguage: '',
      knowledge: '',
      interests: [],
      motivation: '',
    },
  });

  const isLast = step === STEPS.length - 1;

  const submit = async () => {
    const values = form.getValues();
    setSending(true);
    try {
      policyVersion.current ??= (await fetchPrivacyPolicy()).version;
      await signUpService(values, policyVersion.current);
    } catch (err) {
      setSending(false);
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
      return;
    }
    // The account exists now; if signing in fails, the toast says why and
    // the student can log in from the start screen.
    await signInWith({email: values.email.trim(), password: values.password});
    setSending(false);
  };

  /** False when something needs fixing; the first such field gets the cursor. */
  const next = async () => {
    const valid = await form.trigger(STEPS[step].fields, {shouldFocus: true});
    if (!valid) {
      return false;
    }
    if (isLast) {
      await submit();
    } else {
      setStep(step + 1);
    }
    return true;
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
