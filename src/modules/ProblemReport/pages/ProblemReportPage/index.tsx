import React, {useEffect, useMemo, useRef, useState} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import {Controller, useForm, useWatch} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';

import {AppHeader} from '../../../../components/AppHeader';
import DefaultButton from '../../../../components/DefaultButton';
import DefaultInput from '../../../../components/DefaultInput';
import {MessageHelper} from '../../../../components/DefaultInput/styles';
import {DoneMark} from '../../../../components/DoneMark';
import {Fade} from '../../../../components/Fade';
import {KeyboardRoom} from '../../../../components/KeyboardRoom';
import {useFirstError} from '../../../../hooks/useFirstError';
import {t} from '../../../../i18n';
import {BaseFormError} from '../../../../models/base-form-error';
import {ConnectionError} from '../../../../models/connection-error';
import theme from '../../../../styles/theme';
import {announce, readFrom} from '../../../../utils/screenReader';
import {ResultPanel} from '../../../Activity/components/ResultPanel';
import {RadioRows} from '../../../Home/components/RadioRows';
import {problemSchema} from '../../form';
import {
  MAX_PROBLEM_TEXT,
  PROBLEM_KINDS,
  ProblemContext,
  ProblemForm,
  ProblemKind,
} from '../../models';
import {
  reportOf,
  sendProblemReport,
} from '../../service/problem-report-service';
import {deviceDetails} from '../../utils/device';
import {forgetDraft, keepDraft, readDraft} from '../../utils/draft';
import {whatGoes} from '../../utils/what-goes';

type Route = RouteProp<{ProblemReport: ProblemContext | undefined}>;

const KIND_OPTIONS = PROBLEM_KINDS.map(kind => ({
  value: kind,
  label: t(`report.kinds.${kind}`),
  hint: t(`report.kindHints.${kind}`),
}));

// Opened without saying from where: Conta is where its row is.
const FROM_ACCOUNT: ProblemContext = {screen: 'account'};

/**
 * "Relatar um problema": the student chooses what happened, may write
 * about it, reads everything that goes with the report, and sends it to
 * the person who runs CodeX. One screen, one button, no timer.
 *
 * What they chose and wrote is kept in memory until it is sent: leaving
 * the screen, a failed send or no internet lose nothing. After sending,
 * the screen says who reads it and that an answer may come by email,
 * without saying when.
 */
export const ProblemReportPage: React.FC = () => {
  const {goBack} = useNavigation();
  const context = useRoute<Route>().params ?? FROM_ACCOUNT;
  const device = useMemo(deviceDetails, []);
  const attached = useMemo(() => whatGoes(context, device), [context, device]);

  const [sending, setSending] = useState(false);
  // The report's number, once it was sent.
  const [sent, setSent] = useState<number | null>(null);
  // Why the last try didn't send it, in words for the student.
  const [failure, setFailure] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    trigger,
    formState: {errors, isSubmitted},
  } = useForm<ProblemForm>({
    resolver: yupResolver(problemSchema),
    shouldFocusError: false,
    defaultValues: readDraft(context),
  });

  const kind = useWatch({control, name: 'kind'});
  const text = useWatch({control, name: 'text'});
  // Kept as it is typed, so it is there when the student comes back.
  useEffect(() => {
    if (sent === null) {
      keepDraft(context, {kind, text});
    }
  }, [context, kind, text, sent]);

  const needsText = kind === 'other';
  const textLabel = t(needsText ? 'report.text' : 'report.textOptional');
  const {showFirstError, place, scrollProps} = useFirstError(control, errors, [
    {name: 'kind'},
    {name: 'text', label: textLabel},
  ]);

  const choose = (chosen: ProblemKind) => {
    setValue('kind', chosen, {shouldDirty: true});
    // The text is asked for by one kind only: its error follows the kind.
    if (isSubmitted) {
      trigger(['kind', 'text']);
    }
  };

  const scroll = scrollProps.ref;
  const doneTitle = useRef<React.ComponentRef<typeof Text>>(null);
  // Set at once, unlike state: a double tap sends one report.
  const busy = useRef(false);

  const send = async (form: ProblemForm) => {
    if (busy.current || !form.kind) {
      return;
    }
    busy.current = true;
    setSending(true);
    setFailure(null);
    try {
      const id = await sendProblemReport(
        reportOf(form.kind, form.text, context, device),
      );
      forgetDraft(context);
      setSent(id);
      announce(
        `${t('report.sentTitle')}. ${t('report.sentNumber', {id})} ${t(
          'report.sentBody',
        )}`,
      );
    } catch (err) {
      if (err instanceof BaseFormError && err.fields.length) {
        err.fields.forEach(({field, message}) =>
          setError(field as keyof ProblemForm, {type: 'server', message}),
        );
        showFirstError();
      } else {
        const why =
          err instanceof ConnectionError || err instanceof BaseFormError
            ? err.message
            : t('report.failed');
        setFailure(why);
        announce(`${t('report.failedTitle')}. ${why}`);
      }
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  // The sent message takes the form's place: the focus goes to its title.
  useEffect(() => {
    if (sent !== null) {
      scroll.current?.scrollTo({y: 0, animated: false});
      readFrom(doneTitle.current);
    }
  }, [sent, scroll]);

  return (
    <View style={styles.page}>
      <KeyboardRoom>
        <AppHeader title={t('report.title')} onBack={goBack} />
        <ScrollView
          {...scrollProps}
          // The message that it wasn't sent is the last thing: in view.
          onContentSizeChange={() => {
            scrollProps.onContentSizeChange();
            if (failure) {
              scroll.current?.scrollToEnd({animated: false});
            }
          }}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled">
          {sent !== null ? (
            <Fade>
              <View style={styles.done} testID="report-sent">
                <DoneMark />
                <Text
                  ref={doneTitle}
                  accessibilityRole="header"
                  style={styles.doneTitle}>
                  {t('report.sentTitle')}
                </Text>
                <Text style={styles.body}>
                  {t('report.sentNumber', {id: sent})}
                </Text>
                <Text style={styles.body}>{t('report.sentBody')}</Text>
                <DefaultButton
                  type="PRIMARY"
                  title={t('common.back')}
                  onPress={goBack}
                  testID="report-done"
                />
              </View>
            </Fade>
          ) : (
            <>
              <Text style={styles.body}>{t('report.intro')}</Text>
              {context.lesson && (
                <Text style={styles.body} testID="report-lesson-attached">
                  {t('report.lessonAttached')}
                </Text>
              )}

              <View ref={place('kind')}>
                <RadioRows
                  title={t('report.kindTitle')}
                  options={KIND_OPTIONS}
                  selected={kind}
                  onSelect={choose}
                  locked={sending}
                  testID="report-kind"
                />
                <Fade visible={!!errors.kind?.message}>
                  <MessageHelper isError testID="report-kind-error">
                    {errors.kind?.message}
                  </MessageHelper>
                </Fade>
              </View>

              <Controller
                control={control}
                name="text"
                render={({field}) => (
                  <DefaultInput
                    multiline
                    label={textLabel}
                    hint={t('report.textHint', {
                      max: MAX_PROBLEM_TEXT,
                      used: field.value.length,
                    })}
                    // No maxLength: it would cut a pasted text without
                    // a word. The form says the limit instead.
                    autoCapitalize="sentences"
                    editable={!sending}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    place={place('text')}
                    isError={!!errors.text?.message}
                    messageError={errors.text?.message}
                    testID="report-text"
                  />
                )}
              />

              <View style={styles.group}>
                <Text accessibilityRole="header" style={styles.groupTitle}>
                  {t('report.goesTitle')}
                </Text>
                <View style={styles.card} testID="report-goes">
                  {attached.map(({field, line}) => (
                    <Text key={field} style={styles.line}>
                      {line}
                    </Text>
                  ))}
                </View>
                <Text style={styles.note}>{t('report.notSent')}</Text>
              </View>

              {failure && (
                <ResultPanel
                  kind="sendFailed"
                  title={t('report.failedTitle')}
                  body={failure}
                />
              )}

              <DefaultButton
                type="PRIMARY"
                title={t('report.send')}
                loading={sending}
                onPress={() => handleSubmit(send, () => showFirstError())()}
                testID="report-send"
              />
            </>
          )}
        </ScrollView>
      </KeyboardRoom>
    </View>
  );
};

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  content: {
    gap: theme.spacing.l,
    padding: theme.spacing.l,
    paddingBottom: theme.spacing.xxl,
  },
  body: {
    ...theme.type.body,
    color: theme.colors.text,
  },
  group: {
    gap: theme.spacing.s,
  },
  groupTitle: {
    fontFamily: theme.fonts.extraBold,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.muted,
    marginHorizontal: theme.spacing.xs,
  },
  card: {
    gap: theme.spacing.s,
    padding: theme.spacing.l,
    borderWidth: 1,
    borderColor: theme.colors.line,
    borderRadius: theme.radii.card,
    backgroundColor: theme.colors.surface,
  },
  line: {
    ...theme.type.body,
    color: theme.colors.text,
  },
  note: {
    ...theme.type.caption,
    fontFamily: theme.fonts.regular,
    color: theme.colors.muted,
    marginHorizontal: theme.spacing.xs,
  },
  done: {
    gap: theme.spacing.l,
    paddingTop: theme.spacing.xl,
  },
  doneTitle: {
    ...theme.type.title,
    color: theme.colors.ink,
    textAlign: 'center',
  },
});
