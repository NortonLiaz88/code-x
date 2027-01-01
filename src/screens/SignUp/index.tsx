import React, {useEffect, useRef} from 'react';
import {BackHandler, ScrollView, StyleSheet, View} from 'react-native';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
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
  SocialButtons,
  useSocialProviders,
} from '../../modules/SocialLogin/components/SocialButtons';
import {
  PROVIDER_NAMES,
  SocialSignUp,
} from '../../modules/SocialLogin/providers';
import {StackParamList} from '../../routes/auth.routes';
import {
  AccountNote,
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
import {Fade} from '../../components/Fade';
import {KeyboardRoom} from '../../components/KeyboardRoom';
import {StepSlide} from '../../components/StepSlide';
import theme from '../../styles/theme';
import {announce} from '../../utils/screenReader';
import {useFirstError} from '../../hooks/useFirstError';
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

// In the order of the steps. The choices and the consent have errors that
// need no name.
const ALL_FIELDS = STEPS.flatMap(step =>
  step.fields.map(name => ({
    name,
    label:
      name === 'motivation'
        ? t('signUp.motivation')
        : ACCOUNT_INPUTS.find(input => input.name === name)?.label,
  })),
);

// Each says one thing, so each has its own box.
const CHECKS = ['adult', 'privacyAccepted'] as const;

/** Coming back from a provider starts sign-up again, with its email. */
export default function SignUp() {
  const {params} = useRoute<RouteProp<StackParamList, 'SignUp'>>();
  const social = params?.social;
  return <SignUpSteps key={social?.provider ?? 'email'} social={social} />;
}

function SignUpSteps({social}: {social?: SocialSignUp}) {
  const {goBack, navigate, popTo} =
    useNavigation<NativeStackNavigationProp<StackParamList>>();
  const {form, step, stepIndex, isLast, sending, next, back} =
    useSignUp(social);
  const inputs = ACCOUNT_INPUTS.filter(
    input => !social || input.name !== 'password',
  );
  const providers = useSocialProviders();
  // Which way the student is going, for the step's slide.
  const lastIndex = useRef(stepIndex);
  const direction: 1 | -1 = stepIndex >= lastIndex.current ? 1 : -1;
  const {
    control,
    clearErrors,
    formState: {errors},
  } = form;
  const {showFirstError, place, scrollProps} = useFirstError(
    control,
    errors,
    ALL_FIELDS,
  );
  const scroll = scrollProps.ref;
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
  }, [stepIndex, readTitle, scroll]);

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

  const onNext = async () => {
    const result = await next();
    if (result === 'expired') {
      popTo('Login');
    } else if (result !== 'done') {
      showFirstError(result === 'wrong');
    }
  };

  const renderStep = () => {
    switch (step.kind) {
      case 'account':
        return (
          <Fields>
            {social ? (
              <AccountNote>
                {t('socialLogin.signUpNoPassword', {
                  provider: PROVIDER_NAMES[social.provider],
                })}
              </AccountNote>
            ) : (
              providers.length > 0 && (
                <>
                  <SocialButtons
                    providers={providers}
                    title={t('socialLogin.signUp')}
                  />
                  <AccountNote>{t('socialLogin.orEmail')}</AccountNote>
                </>
              )
            )}
            {inputs.map(input => (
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
                    place={place(input.name)}
                    keyboardType={input.keyboardType}
                    secureTextEntry={input.secure}
                    hint={input.hint}
                    isError={!!errorOf(input.name)}
                    messageError={errorOf(input.name)}
                  />
                )}
              />
            ))}
            {CHECKS.map(name => (
              <Consent key={name}>
                <Controller
                  control={control}
                  name={name}
                  render={({field}) => (
                    <Checkbox.Item
                      label={t(
                        name === 'adult' ? 'signUp.adult' : 'signUp.consent',
                      )}
                      status={field.value ? 'checked' : 'unchecked'}
                      onPress={() => field.onChange(!field.value)}
                      color={theme.colors.primary}
                      position={'leading'}
                      mode={'android'}
                      labelStyle={styles.consentLabel}
                      // Paper stops the label at 150 %; 0 is no limit.
                      labelMaxFontSizeMultiplier={0}
                    />
                  )}
                />
                {name === 'privacyAccepted' && (
                  <ConsentLink
                    accessibilityRole="link"
                    onPress={() => navigate('PrivacyPolicy')}>
                    <ConsentLinkText>{t('signUp.readPolicy')}</ConsentLinkText>
                  </ConsentLink>
                )}
                <View style={styles.consentError} ref={place(name)}>
                  <Fade visible={!!errorOf(name)}>
                    <ErrorText>{errorOf(name)}</ErrorText>
                  </Fade>
                </View>
              </Consent>
            ))}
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
            <View ref={place(name)}>
              <Fade visible={!!errorOf(name)}>
                <ErrorText>{errorOf(name)}</ErrorText>
              </Fade>
            </View>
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
                  place={place(name)}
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
          {...scrollProps}
          style={styles.fill}
          keyboardShouldPersistTaps="handled">
          <StepSlide key={stepIndex} direction={direction}>
            <Interview
              text={
                social && step.kind === 'account'
                  ? t('socialLogin.signUpQuestion')
                  : step.question
              }
            />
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
  // Back in line with the fields.
  consentError: {marginLeft: 16},
  consentLabel: {
    textAlign: 'left',
    color: theme.colors.ink,
    fontFamily: theme.fonts.bold,
    fontSize: 15,
  },
});
