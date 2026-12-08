import React, {useEffect, useRef} from 'react';
import {BackHandler, Platform, StyleSheet} from 'react-native';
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
  Content,
  ErrorText,
  Fields,
  Hint,
  Options,
  Wrapper,
} from './styles';
import {t} from '../../i18n';
import {Fade} from '../../components/Fade';
import {StepSlide} from '../../components/StepSlide';
import theme from '../../styles/theme';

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
  useEffect(() => {
    lastIndex.current = stepIndex;
  }, [stepIndex]);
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
                    onPress={() => field.onChange(!field.value)}
                    color={theme.colors.primary}
                    position={'leading'}
                    mode={'android'}
                    labelStyle={styles.consentLabel}
                  />
                  <ConsentLink
                    accessibilityRole="link"
                    onPress={() => navigate('PrivacyPolicy')}>
                    {t('signUp.readPolicy')}
                  </ConsentLink>
                </Consent>
              )}
            />
            <Fade visible={!!errorOf('privacyAccepted')}>
              <ErrorText>{errorOf('privacyAccepted')}</ErrorText>
            </Fade>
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
            <Fade visible={!!errorOf(name)}>
              <ErrorText>{errorOf(name)}</ErrorText>
            </Fade>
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
    <Wrapper behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StepProgress
        step={stepIndex + 1}
        total={STEPS.length}
        onGoBack={onGoBack}
      />
      <Content keyboardShouldPersistTaps="handled">
        <StepSlide key={stepIndex} direction={direction}>
          <Interview text={step.question} />
          {renderStep()}
        </StepSlide>
      </Content>
      <ButtonWrapper>
        <DefaultButton
          onPress={next}
          title={isLast ? t('signUp.create') : t('common.continue')}
          type={'PRIMARY'}
          loading={sending}
          disabled={sending}
        />
      </ButtonWrapper>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  consentLabel: {
    textAlign: 'left',
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: 15,
  },
});
