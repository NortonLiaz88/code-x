import React from 'react';
import {Platform, ScrollView, StyleSheet, Text, View} from 'react-native';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import {Controller, useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import {format} from 'date-fns';
import * as yup from 'yup';

import {AppHeader} from '../../../../components/AppHeader';
import {PageWrapper} from '../../../../components/Common/styles';
import DefaultButton from '../../../../components/DefaultButton';
import DefaultInput from '../../../../components/DefaultInput';
import {KeyboardRoom} from '../../../../components/KeyboardRoom';
import {Pulse} from '../../../../components/Pulse';
import {SUPPORT_EMAIL} from '../../../../config/support';
import {useFirstError} from '../../../../hooks/useFirstError';
import {t} from '../../../../i18n';
import {BaseFormError} from '../../../../models/base-form-error';
import {ConnectionError} from '../../../../models/connection-error';
import type {AccountStackParamList} from '../../../../routes/account.stack.routes';
import theme from '../../../../styles/theme';
import {announce, readFrom} from '../../../../utils/screenReader';
import {showToast} from '../../../../utils/toast';
import {ResultPanel} from '../../../Activity/components/ResultPanel';
import {
  confirmEmailChange,
  PendingEmailChange,
  pendingEmailChange,
  requestEmailChange,
} from '../../service/email-change-service';

interface EmailChangeForm {
  email: string;
  code: string;
}

type Step = 'email' | 'code';

/** What is being sent, so each button shows its own wait. */
type Busy = 'send' | 'resend' | 'confirm' | null;

// Six digits, however they were copied: "482913", "482 913", "482-913".
const SIX_DIGITS = /^[\s-]*([0-9][\s-]*){6}$/;

const schema: yup.ObjectSchema<EmailChangeForm> = yup.object({
  email: yup
    .string()
    .trim()
    .required(t('validation.required'))
    .email(t('validation.invalidEmail')),
  code: yup
    .string()
    .required(t('validation.required'))
    .matches(SIX_DIGITS, t('emailChange.codeFormat')),
});

// One-time codes: Android and iOS name them differently.
const CODE_AUTOCOMPLETE = Platform.select({
  android: 'sms-otp',
  default: 'one-time-code',
} as const);

const timeOf = (pending: PendingEmailChange) =>
  format(pending.expiresAt, t('emailChange.timeFormat'));

/**
 * Trocar email, in two steps on one screen. Step 1 asks for the new email
 * and says where the code goes; step 2 asks for the code. Nothing counts
 * down: the screen says until what time the code works. What was typed
 * stays through every error and when going back a step, until another code
 * takes the place of the one it was for.
 *
 * The API keeps the request, so a student who closed the app to read the
 * email finds step 2 again when the screen opens.
 */
export const EmailChangePage: React.FC = () => {
  const {goBack} = useNavigation();
  const {params} = useRoute<RouteProp<AccountStackParamList, 'AccountEmail'>>();
  const currentEmail = params?.currentEmail;

  const [step, setStep] = React.useState<Step>('email');
  const [pending, setPending] = React.useState<PendingEmailChange | null>(null);
  const [ready, setReady] = React.useState(false);
  const [busy, setBusy] = React.useState<Busy>(null);
  // Why the last try didn't work, when it is not about a field. It stays on
  // the screen until the next try: a toast leaves before it is read.
  const [failure, setFailure] = React.useState<{
    title: string;
    body: string;
  } | null>(null);

  const {
    control,
    getValues,
    resetField,
    setError,
    setValue,
    trigger,
    formState: {errors},
  } = useForm<EmailChangeForm>({
    resolver: yupResolver(schema),
    mode: 'onTouched',
    shouldFocusError: false,
    defaultValues: {email: '', code: ''},
  });
  const {showFirstError, place, scrollProps} = useFirstError(
    control,
    errors,
    step === 'email'
      ? [{name: 'email', label: t('emailChange.newEmail')}]
      : [{name: 'code', label: t('emailChange.code')}],
  );

  // A code that is waiting to be typed: the screen opens on step 2. When
  // this can't be asked, step 1 is the place to start, and to try again.
  React.useEffect(() => {
    let open = true;
    pendingEmailChange()
      .catch(() => null)
      .then(waiting => {
        if (!open) {
          return;
        }
        if (waiting) {
          setPending(waiting);
          setValue('email', waiting.email);
          setStep('code');
        }
        setReady(true);
      });
    return () => {
      open = false;
    };
  }, [setValue]);

  // A step that takes the place of another is read from its start.
  const stepTitle = React.useRef<React.ComponentRef<typeof Text>>(null);
  const moved = React.useRef(false);
  React.useEffect(() => {
    if (moved.current) {
      moved.current = false;
      readFrom(stepTitle.current);
    }
  }, [step]);
  const goTo = (next: Step) => {
    moved.current = next !== step;
    setFailure(null);
    setStep(next);
  };

  /** Puts the API's words under their fields. False when it sent none. */
  const underFields = (err: unknown) => {
    if (!(err instanceof BaseFormError) || !err.fields.length) {
      return false;
    }
    err.fields.forEach(({field, message}) =>
      setError(field as keyof EmailChangeForm, {type: 'server', message}),
    );
    // The code can't be used for an email someone else has: back to it.
    if (err.fields.some(({field}) => field === 'email')) {
      goTo('email');
    }
    showFirstError();
    return true;
  };

  const say = (err: unknown, whatFailed: string) => {
    if (underFields(err)) {
      return;
    }
    const title =
      err instanceof ConnectionError ? t('common.noConnection') : whatFailed;
    const body = err instanceof Error ? err.message : t('common.serverError');
    setFailure({title, body});
    announce(`${title}. ${body}`);
  };

  const sendCode = async (again: boolean) => {
    if (!(await trigger('email'))) {
      showFirstError();
      return;
    }
    setBusy(again ? 'resend' : 'send');
    setFailure(null);
    try {
      const sent = await requestEmailChange(getValues('email'));
      setPending(sent);
      // What was typed belongs to a code that no longer works.
      resetField('code');
      if (again) {
        showToast({
          type: 'success',
          title: t('emailChange.resent'),
          message: t('emailChange.resentHint', {time: timeOf(sent)}),
        });
      } else {
        goTo('code');
      }
    } catch (err) {
      say(err, t('emailChange.codeNotSent'));
    } finally {
      setBusy(null);
    }
  };

  const confirm = async () => {
    if (!(await trigger('code'))) {
      showFirstError();
      return;
    }
    setBusy('confirm');
    setFailure(null);
    try {
      const email = await confirmEmailChange(getValues('code'));
      showToast({
        type: 'success',
        title: t('emailChange.changed'),
        message: t('emailChange.changedHint', {
          email: email || pending?.email || getValues('email').trim(),
        }),
      });
      goBack();
    } catch (err) {
      say(err, t('emailChange.notChanged'));
    } finally {
      setBusy(null);
    }
  };

  // Between the fields and the buttons, where the student just pressed.
  const failed = failure && (
    <ResultPanel kind="sendFailed" title={failure.title} body={failure.body} />
  );

  const support = (
    <Text selectable style={styles.support}>
      {t('emailChange.noAccess', {support: SUPPORT_EMAIL})}
    </Text>
  );

  return (
    <PageWrapper>
      <KeyboardRoom>
        <AppHeader title={t('emailChange.title')} onBack={goBack} />
        {!ready ? (
          <View style={styles.loading}>
            {/* Alone on the screen, so it has to be seen. */}
            <Pulse color={theme.colors.primary} size={24} />
          </View>
        ) : (
          <ScrollView
            {...scrollProps}
            style={styles.scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled">
            <Text
              ref={stepTitle}
              accessibilityRole="header"
              style={styles.step}>
              {t(
                step === 'email'
                  ? 'emailChange.stepEmail'
                  : 'emailChange.stepCode',
              )}
            </Text>
            {step === 'email' ? (
              <>
                <View style={styles.card}>
                  <Text style={styles.text}>{t('emailChange.intro')}</Text>
                  <Text style={styles.text}>
                    {currentEmail
                      ? t('emailChange.whereCodeGoes', {email: currentEmail})
                      : t('emailChange.whereCodeGoesNoEmail')}
                  </Text>
                  <Controller
                    control={control}
                    name="email"
                    render={({field}) => (
                      <DefaultInput
                        label={t('emailChange.newEmail')}
                        keyboardType="email-address"
                        autoComplete="email"
                        textContentType="emailAddress"
                        autoCorrect={false}
                        value={field.value}
                        onChangeText={field.onChange}
                        onBlur={field.onBlur}
                        place={place('email')}
                        isError={!!errors.email?.message}
                        messageError={errors.email?.message}
                        testID="email-change-email"
                      />
                    )}
                  />
                </View>
                {failed}
                <View style={styles.buttons}>
                  <DefaultButton
                    title={t('emailChange.sendCode')}
                    type="PRIMARY"
                    loading={busy === 'send'}
                    disabled={!!busy}
                    onPress={() => sendCode(false)}
                  />
                </View>
              </>
            ) : (
              <>
                <View style={styles.card}>
                  <Text style={styles.text}>
                    {t('emailChange.sent', {sentTo: pending?.sentTo})}
                  </Text>
                  <Text style={styles.text}>
                    {t('emailChange.whatCodeDoes', {email: pending?.email})}
                  </Text>
                  {!!pending && (
                    <Text style={styles.text}>
                      {t('emailChange.validUntil', {time: timeOf(pending)})}
                    </Text>
                  )}
                  <Controller
                    control={control}
                    name="code"
                    render={({field}) => (
                      <DefaultInput
                        label={t('emailChange.code')}
                        hint={t('emailChange.codeHint')}
                        keyboardType="number-pad"
                        inputMode="numeric"
                        autoComplete={CODE_AUTOCOMPLETE}
                        textContentType="oneTimeCode"
                        autoCorrect={false}
                        value={field.value}
                        onChangeText={field.onChange}
                        onBlur={field.onBlur}
                        place={place('code')}
                        isError={!!errors.code?.message}
                        messageError={errors.code?.message}
                        testID="email-change-code"
                      />
                    )}
                  />
                </View>
                {failed}
                <View style={styles.buttons}>
                  <DefaultButton
                    title={t('emailChange.confirm')}
                    type="PRIMARY"
                    loading={busy === 'confirm'}
                    disabled={!!busy}
                    onPress={confirm}
                  />
                  <DefaultButton
                    title={t('emailChange.resend')}
                    type="SECONDARY"
                    loading={busy === 'resend'}
                    disabled={!!busy}
                    onPress={() => sendCode(true)}
                  />
                  <DefaultButton
                    title={t('emailChange.changeNewEmail')}
                    type="SECONDARY"
                    disabled={!!busy}
                    onPress={() => goTo('email')}
                  />
                </View>
              </>
            )}
            {support}
          </ScrollView>
        )}
      </KeyboardRoom>
    </PageWrapper>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: theme.colors.ground,
  },
  content: {
    padding: theme.spacing.l,
    gap: theme.spacing.s,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.ground,
  },
  step: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.muted,
    marginHorizontal: theme.spacing.xs,
  },
  // The white card the field sits in, as in Configurações.
  card: {
    padding: theme.spacing.l,
    paddingBottom: 0,
    borderRadius: theme.radii.card,
    borderWidth: 1,
    borderColor: theme.colors.line,
    backgroundColor: theme.colors.surface,
  },
  text: {
    ...theme.type.body,
    color: theme.colors.text,
    marginBottom: theme.spacing.m,
  },
  buttons: {
    gap: theme.spacing.s,
    marginTop: theme.spacing.s,
    marginBottom: theme.spacing.l,
  },
  support: {
    ...theme.type.caption,
    fontFamily: theme.fonts.regular,
    color: theme.colors.muted,
    marginHorizontal: theme.spacing.xs,
    marginBottom: theme.spacing.xl,
  },
});
