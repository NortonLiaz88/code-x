import React, {createContext, useContext, useMemo} from 'react';
import {
  FieldErrors,
  Control,
  useForm,
  useFieldArray,
  FieldArrayWithId,
  UseFieldArrayAppend,
  UseFieldArrayInsert,
  UseFieldArrayMove,
  UseFieldArrayRemove,
  UseFieldArraySwap,
} from 'react-hook-form';
import {yupResolver} from '@hookform/resolvers/yup';
import * as yup from 'yup';

import {questions} from '../constants/questions';
import {IRegisterUser} from '../models/register-form';
import {profileService} from '../service/profile-service';
import Toast from 'react-native-toast-message';
import {BaseFormError} from '../../../models/base-form-error';
import {ConnectionError} from '../../../models/connection-error';
import {ILoginForm} from '../../Auth/models/login-form';
import * as RootNavigation from '../../../utils/rootNavigation';
import {DayOfWeek, Language, TimeSlot} from '../../../enums';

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
  onRegister: () => Promise<void>;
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
  const [loading, setLoading] = React.useState(false);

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
    profile: yup.object({
      knowledge: yup
        .string()
        .oneOf(['NOVICE', 'BEGINNER', 'MIDDLE', 'PROFICIENT'])
        .required(),
      programmingLanguage: yup
        .string()
        .oneOf([
          'JAVASCRIPT',
          'PYTHON',
          'JAVA',
          'CSHARP',
          'CPLUSPLUS',
          'RUBY',
          'SWIFT',
          'GO',
          'KOTLIN',
          'PHP',
          'TYPESCRIPT',
          'RUST',
          'DART',
          'SCALA',
          'R',
        ])
        .required(),
      interests: yup
        .string()
        .oneOf(['ALGORITHMS', 'CONDITIONAL', 'LOOPS', 'VARIABLES'])
        .required(),
      destination: yup
        .string()
        .oneOf(['ACADEMIC', 'WEB', 'DATASCIENCE', 'MOBILE'])
        .required(),
    }),
    schedule: yup.object({
      name: yup.string().optional(),
      icon: yup.string().optional(),
      color: yup.string().optional(),
      goalCount: yup.number().required(),
      goalFrequency: yup.number().required(),
      days: yup
        .array()
        .of(yup.mixed().oneOf(Object.values(DayOfWeek)))
        .required(),
      timeSlot: yup.mixed().oneOf(Object.values(TimeSlot)).required(),
      remind: yup.boolean().default(true).required(),
    }),
  });

  const {
    control,
    setError,
    getValues,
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
  }, [currentStep]);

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

  const onRegister = async () => {
    try {
      setLoading(true);
      const values = getValues();
      console.log('FORM VALUES', values);
      delete values?.passwordConfirmation;
      const response = await profileService(values);
      RootNavigation.push('Login');

      console.log('RESPONSE', response);
    } catch (err) {
      let message = '';
      let code = '';
      if (err instanceof BaseFormError) {
        const httpError = err.code;
        console.log('Code', err.code);
        if (httpError === 422 || httpError === 400) {
          message = err.message;
          code = err.name;
          err.fields.forEach(key => {
            setError(key.field as keyof ILoginForm, {
              message: key.message,
              type: 'custom',
            });
          });
        }
      } else if (err instanceof ConnectionError) {
        console.log('Connection Error', err);
        message = err.message;
        code = err.name;
      }
      Toast.show({
        type: 'customError',
        visibilityTime: 3500,
        text1: code,
        text2: message,
        autoHide: true,
      });
    } finally {
      setLoading(false);
    }
    // });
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
        onRegister,
        handleValue,
        handleNextQuestion,
        handlePreviousQuestion,
        flushProvider,
        //Form
        control,
        isValid,
        errors,

        // fields,
        // append,
        // prepend,
        // remove,
        // swap,
        // move,
        // insert,
      }}>
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = (): ProfileContextData => {
  const context = useContext(ProfileContext);
  return context;
};
