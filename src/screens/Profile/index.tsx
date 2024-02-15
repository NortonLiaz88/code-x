/* eslint-disable react-native/no-inline-styles */
import React, {useEffect} from 'react';
import {useNavigation} from '@react-navigation/native';

import ProgressBar from '../../components/ProgressBar';
import Interview from '../../modules/Profile/components/Interview';
import Select from '../../modules/Profile/components/Select';
import DefaultButton from '../../components/DefaultButton';
import {useProfile} from '../../modules/Profile/hooks/use-profile';

import {ButtonWrapper, InterviewWrapper, Wrapper} from './styles';

export default function Profile() {
  const {navigate, goBack} = useNavigation();

  const {
    steps,
    progress,
    currentStep,
    currentQuestion,
    currentResponses,
    stepsResponses,
    isMultiple,
    flushProvider,
    handleValue,
    handleNextQuestion,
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
        <Select
          multiple={isMultiple}
          items={currentResponses}
          stepValue={stepsResponses[currentStep]}
          onSelect={value => handleValue(value)}
        />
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
