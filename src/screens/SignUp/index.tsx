import React, {useEffect, useRef} from 'react';
import {BackHandler, ScrollView, StyleSheet} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {Controller} from 'react-hook-form';
import {Checkbox} from 'react-native-paper';

import StepProgress from '../../components/StepProgress';
import Interview from '../../components/Interview';
import DefaultInput from '../../components/DefaultInput';
import DefaultButton from '../../components/DefaultButton';
import {
  SelectButton,
  SelectMark,
  SelectMarkFill,
  SelectText,
} from '../../components/Select/styles';
import {useSignUp} from '../../modules/SignUp/hooks/use-sign-up';
import {MOTIVATION_MAX, SignUpField, STEPS} from '../../modules/SignUp/steps';
import {
  ButtonWrapper,
  Consent,
  ConsentLink,
  ConsentLinkText,
  ErrorText,
  Fields,
  Hint,
  Options,
  Wrapper,
} from './styles';
import {t} from '../../i18n';
import {Announced} from '../../components/Announced';
import {Fade} from '../../components/Fade';
import {KeyboardRoom} from '../../components/KeyboardRoom';
import {StepSlide} from '../../components/StepSlide';
import theme from '../../styles/theme';
import {announce} from '../../utils/screenReader';
import {useReadTitle} from '../../hooks/useScreenTitle';

const ACCOUNT_INPUTS: {
  name: SignUpField;
  label: string;
  keyboardType?: 'email-address' | 'phone-pad';
  secure?: boolean;
  hint?: string;
}[] = [
  {name: 'username', label: t('signUp.username')},
  {name: 'email', label: t('common.email'), keyboardType: 'email-address'},
  {
    name: 'phoneNumber',
    label: t('signUp.phone'),
    keyboardType: 'phone-pad',
  },
  {
    name: 'password',
    label: t('common.password'),
    secure: true,
    hint: t('common.passwordRule'),
  },
];

export default function SignUp() {
  const {goBack, navigate} = useNavigation();
  const {form, step, stepIndex, isLast, sending, next, back} = useSignUp();
  // Which way the student is going, for the step's slide.
  const lastIndex = useRef(stepIndex);
  const direction: 1 | -1 = stepIndex >= lastIndex.current ? 1 : -1;
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const readTitle = useReadTitle();
  // Another step starts at its top, and a screen reader goes to its
  // question. The first one is read as the screen opens.
  useEffect(() => {
    if (lastIndex.current === stepIndex) {
      return;
    }
    lastIndex.current = stepIndex;
    scroll.current?.scrollTo({y: 0, animated: false});
    readTitle();
    announce(t('signUp.step', {step: stepIndex + 1, total: STEPS.length}));
  }, [stepIndex, readTitle]);
  const {
    control,
    clearErrors,
    formState: {errors},
  } = form;

  const onGoBack = () => {
    if (!back()) {
      goBack();
    }
  };

  // Android's back button goes to the previous question, like the arrow.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => back());
    return () => sub.remove();
  }, [back]);

  const errorOf = (name: SignUpField) => errors[name]?.message as string;

  // An error under the options or the consent is at the end of the step,
  // which a large font puts below the screen: bring it into view. An
  // error in a field needs no help, since the field gets the cursor. Once
  // the student chooses something, the place is theirs again.
  const showEnd = useRef(false);
  const scrollToError = () => {
    if (showEnd.current) {
      scroll.current?.scrollToEnd({animated: false});
    }
  };
  const onNext = async () => {
    showEnd.current = false;
    const done = await next();
    showEnd.current =
      !done &&
      !ACCOUNT_INPUTS.some(({name}) => form.getFieldState(name).invalid);
    scrollToError();
  };

  const renderStep = () => {
    switch (step.kind) {
      case 'account':
        return (
          <Fields>
            {ACCOUNT_INPUTS.map(input => (
              <Controller
                key={input.name}
                control={control}
                name={input.name}
                render={({field}) => (
                  <DefaultInput
                    label={input.label}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    keyboardType={input.keyboardType}
                    secureTextEntry={input.secure}
                    hint={input.hint}
                    isError={!!errorOf(input.name)}
                    messageError={errorOf(input.name)}
                  />
                )}
              />
            ))}
            <Controller
              control={control}
              name={'privacyAccepted'}
              render={({field}) => (
                <Consent>
                  <Checkbox.Item
                    label={t('signUp.consent')}
                    status={field.value ? 'checked' : 'unchecked'}
                    onPress={() => {
                      showEnd.current = false;
                      field.onChange(!field.value);
                    }}
                    color={theme.colors.primary}
                    position={'leading'}
                    mode={'android'}
                    labelStyle={styles.consentLabel}
                    // Paper stops the label at 150 %; 0 is no limit.
                    labelMaxFontSizeMultiplier={0}
                  />
                  <ConsentLink
                    accessibilityRole="link"
                    onPress={() => navigate('PrivacyPolicy')}>
                    <ConsentLinkText>{t('signUp.readPolicy')}</ConsentLinkText>
                  </ConsentLink>
                </Consent>
              )}
            />
            <Announced>
              <Fade visible={!!errorOf('privacyAccepted')}>
                <ErrorText>{errorOf('privacyAccepted')}</ErrorText>
              </Fade>
            </Announced>
          </Fields>
        );
      case 'choice': {
        const name = step.fields[0];
        return (
          <>
            <Controller
              control={control}
              name={name}
              render={({field}) => {
                const value = field.value as string | string[] | undefined;
                const chosen = Array.isArray(value)
                  ? value
                  : value
                  ? [value]
                  : [];
                const toggle = (option: string) => {
                  showEnd.current = false;
                  clearErrors(name);
                  field.onChange(
                    step.multiple
                      ? chosen.includes(option)
                        ? chosen.filter(v => v !== option)
                        : [...chosen, option]
                      : option,
                  );
                };
                return (
                  <Options
                    accessibilityRole={
                      step.multiple ? undefined : 'radiogroup'
                    }>
                    {step.options.map(option => (
                      <SelectButton
                        key={option.value}
                        active={chosen.includes(option.value)}
                        accessibilityRole={step.multiple ? 'checkbox' : 'radio'}
                        accessibilityState={{
                          checked: chosen.includes(option.value),
                        }}
                        onPress={() => toggle(option.value)}>
                        <SelectMark
                          active={chosen.includes(option.value)}
                          square={step.multiple}>
                          {chosen.includes(option.value) && (
                            <SelectMarkFill square={step.multiple} />
                          )}
                        </SelectMark>
                        <SelectText>{option.label}</SelectText>
                      </SelectButton>
                    ))}
                  </Options>
                );
              }}
            />
            <Announced>
              <Fade visible={!!errorOf(name)}>
                <ErrorText>{errorOf(name)}</ErrorText>
              </Fade>
            </Announced>
          </>
        );
      }
      case 'text': {
        const name = step.fields[0];
        return (
          <Fields>
            <Controller
              control={control}
              name={name}
              render={({field}) => (
                <DefaultInput
                  label={t('signUp.motivation')}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  multiline
                  maxLength={MOTIVATION_MAX}
                  autoCapitalize="sentences"
                  isError={!!errorOf(name)}
                  messageError={errorOf(name)}
                />
              )}
            />
            <Hint>{t('signUp.motivationHint', {max: MOTIVATION_MAX})}</Hint>
          </Fields>
        );
      }
    }
  };

  return (
    <KeyboardRoom>
      <Wrapper>
        <StepProgress
          step={stepIndex + 1}
          total={STEPS.length}
          onGoBack={onGoBack}
        />
        <ScrollView
          ref={scroll}
          style={styles.fill}
          onContentSizeChange={scrollToError}
          keyboardShouldPersistTaps="handled">
          <StepSlide key={stepIndex} direction={direction}>
            <Interview text={step.question} />
            {renderStep()}
          </StepSlide>
        </ScrollView>
        <ButtonWrapper>
          <DefaultButton
            onPress={onNext}
            title={isLast ? t('signUp.create') : t('common.continue')}
            type={'PRIMARY'}
            loading={sending}
            disabled={sending}
          />
        </ButtonWrapper>
      </Wrapper>
    </KeyboardRoom>
  );
}

const styles = StyleSheet.create({
  fill: {flex: 1},
  consentLabel: {
    textAlign: 'left',
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: 15,
  },
});
