import React, {createContext, useContext, useMemo} from 'react';
import {FieldErrors, Control, useForm} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import * as yup from 'yup';

import {questions} from '../constants/questions';
import {IRegisterUser} from '../models/register-form';

interface ProfileContextData {
  currentStep: any;
  currentValue: any;
  currentValues: any;
  currentQuestion: string;
  currentResponses: {
    label: string;
    value: string;
  }[];
  progress: number;
  isMultiple: boolean;
  stepsResponses: any[];
  steps: number;
  handleValue: (value: any) => void;
  handleNextQuestion: () => void;
  handlePreviousQuestion: () => void;
  flushProvider: () => void;
  //Form
  errors: FieldErrors<IRegisterUser>;
  control: Control<IRegisterUser, any>;
  isValid: boolean;
}

interface ProfileProviderProps {
  children: React.ReactNode;
}

const ProfileContext = createContext<ProfileContextData>(
  {} as ProfileContextData,
);

const steps = questions.length;

export const ProfileProvider: React.FC<ProfileProviderProps> = ({children}) => {
  const [currentStep, setCurrentStep] = React.useState(0);

  const [currentQuestion, setCurrentQuestion] = React.useState(
    questions[currentStep].label,
  );
  const [currentResponses, setCurrentResponses] = React.useState(
    questions[currentStep].responses,
  );

  const [isMultiple, setIsMultiple] = React.useState(false);

  const [currentValue, setCurrentValue] = React.useState(null);
  const [currentValues, setCurrentValues] = React.useState([]);

  const [stepsResponses, setStepsResponses] = React.useState<
    {
      step: number;
      data: never[];
    }[]
  >([]);

  const schema = yup.object().shape({
    username: yup
      .string()
      .required('Esse campo é obrigatório')
      .min(6, 'O username deve ter pelo menos 6 caracteres')
      .max(32, 'O username deve ter até 6 caracteres'),
    email: yup
      .string()
      .email('Email inválido.')
      .required('Esse campo é obrigatório'),
    password: yup
      .string()
      .min(6, 'A senha deve ter pelo menos 6 caracteres')
      .max(32, 'A senha deve ter até trinta e dois caracteres')
      .required('Esse campo é obrigatório'),
    passwordConfirmation: yup
      .string()
      .min(6, 'A senha deve ter pelo menos 6 caracteres')
      .max(32, 'A senha deve ter até trinta e dois caracteres')
      .required('Esse campo é obrigatório'),
  });

  const {
    control,
    setError,
    clearErrors,
    handleSubmit,
    reset,
    formState: {errors, isValid},
  } = useForm<IRegisterUser>({
    resolver: yupResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    criteriaMode: 'all',
  });

  const flushProvider = () => {
    setCurrentStep(0);
    setCurrentQuestion(questions[0].label);
    setCurrentResponses(questions[0].responses);
    setIsMultiple(false);
    setCurrentValue(null);
    setCurrentValues([]);
  };

  const handleValue = (value: any) => {
    if (isMultiple) {
      setCurrentValues(value);
    } else {
      setCurrentValue(value);
    }
  };

  const progress = useMemo(() => {
    return currentStep / steps;
  }, [currentStep, steps]);

  const handleNextQuestion = () => {
    if (currentStep === steps - 1) {
      return;
    }
    const stepResponse = isMultiple
      ? {step: currentStep + 1, data: currentValues}
      : currentValue!;

    setStepsResponses(oldValue => [...oldValue, stepResponse]);

    setCurrentStep(currentStep + 1);
    setIsMultiple(questions[currentStep + 1].isMultiple);
    setCurrentQuestion(questions[currentStep + 1].label);
    setCurrentResponses(questions[currentStep + 1].responses);
  };

  const handlePreviousQuestion = () => {
    if (currentStep === 0) {
      return;
    }
    setCurrentStep(currentStep - 1);
    setIsMultiple(questions[currentStep - 1].isMultiple);
    setCurrentQuestion(questions[currentStep - 1].label);
    setCurrentResponses(questions[currentStep - 1].responses);
  };

  return (
    <ProfileContext.Provider
      value={{
        currentStep,
        currentValue,
        currentValues,
        isMultiple,
        progress,
        currentQuestion,
        currentResponses,
        stepsResponses,
        steps,
        handleValue,
        handleNextQuestion,
        handlePreviousQuestion,
        flushProvider,
        //Form
        control,
        isValid,
        errors,
      }}>
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = (): ProfileContextData => {
  const context = useContext(ProfileContext);
  return context;
};
