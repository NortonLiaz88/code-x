/* eslint-disable react-native/no-inline-styles */
import React, {useEffect} from 'react';
import {useNavigation} from '@react-navigation/native';

import ProgressBar from '../../components/ProgressBar';
import Interview from '../../modules/Profile/components/Interview';
import Select from '../../modules/Profile/components/Select';
import DefaultButton from '../../components/DefaultButton';
import {useProfile} from '../../modules/Profile/hooks/use-profile';

import {ButtonWrapper, InterviewWrapper, Wrapper} from './styles';
import {Controller} from 'react-hook-form';
import ScheduleForm from '../../modules/Schedule/components/ScheduleForm';

export default function Profile() {
  const {navigate, goBack} = useNavigation();

  const {
    control,
    steps,
    progress,
    currentStep,
    currentQuestion,
    currentResponses,
    isMultiple,
    flushProvider,
    handleNextQuestion,
    append,
    handlePreviousQuestion,
  } = useProfile();

  useEffect(() => {
    return () => {
      flushProvider();
    };
  }, []);

  const handleNext = () => {
    if (currentStep + 1 < steps) {
      handleNextQuestion();
    } else {
      navigate('Register');
    }
  };

  return (
    <Wrapper>
      <ProgressBar
        onGoBack={
          currentStep > 0 ? () => handlePreviousQuestion() : () => goBack()
        }
        progress={progress}
      />
      <InterviewWrapper>
        <Interview text={currentQuestion} />
        {(() => {
          switch (currentStep) {
            case 0:
              return (
                <Controller
                  control={control}
                  name={'profile.knowledge'}
                  rules={{required: true}}
                  render={({field}) => (
                    <Select
                      multiple={isMultiple}
                      items={currentResponses}
                      stepValue={field.value}
                      onSelect={value => {
                        field.onChange(value);
                      }}
                    />
                  )}
                />
              );
            case 1:
              return (
                <Controller
                  control={control}
                  name={'profile.programmingLanguage'}
                  rules={{required: true}}
                  render={({field}) => (
                    <Select
                      multiple={isMultiple}
                      items={currentResponses}
                      stepValue={field.value}
                      onSelect={value => {
                        field.onChange(value);
                      }}
                    />
                  )}
                />
              );
            case 2:
              return (
                <Controller
                  control={control}
                  name={'profile.interests'}
                  rules={{required: true}}
                  render={({field}) => (
                    <Select
                      multiple={isMultiple}
                      items={currentResponses}
                      stepValue={field.value}
                      onSelect={value => {
                        field.onChange(value);
                      }}
                    />
                  )}
                />
              );
            case 3:
              return (
                <Controller
                  control={control}
                  name={'profile.destination'}
                  rules={{required: true}}
                  render={({field}) => (
                    <Select
                      multiple={isMultiple}
                      items={currentResponses}
                      stepValue={field.value}
                      onSelect={value => {
                        field.onChange(value);
                      }}
                    />
                  )}
                />
              );
            case 4:
              return <ScheduleForm />;
            default:
              return <></>;
          }
        })()}
      </InterviewWrapper>

      <ButtonWrapper>
        <DefaultButton
          onPress={handleNext}
          title={'Continuar'}
          type={'PRIMARY'}
          style={{marginBottom: 16}}
        />
      </ButtonWrapper>
    </Wrapper>
  );
}
