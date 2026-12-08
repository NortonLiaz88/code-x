import {createContext, useContext} from 'react';
import React from 'react';
import {ActivityResponseDTO, AlternativeKey} from '../../../models/course';
import api from '../../../services/api';
import {feedback} from '../../../hooks/useFeedback';
import {Select} from '../../../models/select';
import {
  Alternatives,
  UserActivityResponseDto,
} from '../../../models/user-activity';
interface ActivityProviderProps {
  children: React.ReactNode;
}
interface ActivityContextData {
  activity: ActivityResponseDTO | null;
  userActivity: UserActivityResponseDto | null;
  options: Select[];
  sendingAnswer: boolean;
  userResponse: string | null;
  currentOption: any | null;
  response: string;
  currentResult: boolean;
  alternatives: string[];
  setAlternatives: React.Dispatch<React.SetStateAction<string[]>>;
  extractAlternatives: (alternatives: Alternatives) => string[];
  setSendingAnswer: (sending: boolean) => void;
  setUserResponse: (response: string) => void;
  setCurrentOption: (option: any) => void;
  sendAnswer: (
    courseName: string,
    activityId: string,
    answer: string,
  ) => Promise<void>;
  setCurrentResult: React.Dispatch<React.SetStateAction<boolean>>;
  setResponse: React.Dispatch<React.SetStateAction<string>>;
  fetchActivity: (course: string, activityId: string) => Promise<void>;
  reset: () => void;
  retry: () => void;
}

export const ActivityContext = createContext<ActivityContextData | null>(null);

const ActivityProvider: React.FC<ActivityProviderProps> = ({children}) => {
  const [activity, setActivity] = React.useState<ActivityResponseDTO | null>(
    null,
  );
  const [options, setOptions] = React.useState<Select[]>([]);
  const [currentOption, setCurrentOption] = React.useState<any | null>(null);
  const [sendingAnswer, setSendingAnswer] = React.useState(false);
  const [userResponse, setUserResponse] = React.useState<string | null>(null);
  const [userActivity, setUserActivity] =
    React.useState<UserActivityResponseDto | null>(null);

  // Stable, so screens can list them as effect dependencies.
  const fetchActivity = React.useCallback(
    async (course: string, activityId: string) => {
      const response = await api.get<ActivityResponseDTO>(
        `/activities/${course}/${activityId}`,
      );
      setActivity(response.data);

      const currentOptions = (
        Object.keys(response.data.alternatives) as AlternativeKey[]
      ).map(key => ({
        value: key,
        label: response.data.alternatives[key],
      }));
      setOptions(currentOptions);
    },
    [],
  );

  const [response, setResponse] = React.useState('');
  const [currentResult, setCurrentResult] = React.useState(false);
  const [alternatives, setAlternatives] = React.useState<string[]>([]);

  const sendAnswer = async (
    courseName: string,
    activityId: string,
    answer: string,
    findAlternatives: boolean = false,
  ) => {
    let userOption = answer;
    if (findAlternatives) {
      userOption = options.find(option => option.value === answer)?.label || '';
    }
    const apiResponse = await api.post('/user-activities', {
      courseName,
      activityId,
      response: userOption,
    });
    console.log('RESPONSE  ==>', apiResponse.data);
    setUserActivity(apiResponse.data);
    feedback(apiResponse.data?.correct ? 'correct' : 'wrong');
  };

  const extractAlternatives = (source: Alternatives) => {
    // Extrair as palavras e expressões individuais para um array e eliminar itens repetidos
    const alternativeStrings: string[] = Array.from(
      new Set(
        Object.values(source).flatMap(alternative => alternative.split(/\s+/)),
      ),
    );

    return alternativeStrings;
  };

  const retry = () => {
    setUserActivity(null);
    setUserResponse(null);
    setCurrentOption(null);
  };

  const reset = React.useCallback(() => {
    setActivity(null);
    setOptions([]);
    setUserResponse(null);
    setUserActivity(null);
    setCurrentOption(null);
  }, []);

  return (
    <ActivityContext.Provider
      value={{
        activity,
        options,
        userResponse,
        sendingAnswer,
        userActivity,
        currentOption,
        currentResult,
        response,
        alternatives,
        setAlternatives,
        setCurrentOption,
        setSendingAnswer,
        sendAnswer,
        fetchActivity,
        setUserResponse,
        reset,
        retry,
        setCurrentResult,
        setResponse,
        extractAlternatives,
      }}>
      {children}
    </ActivityContext.Provider>
  );
};

function useActivity(): ActivityContextData {
  const context = useContext(ActivityContext);
  if (!context) {
    throw new Error('useActivity must be used within an Activity');
  }
  return context;
}

export {ActivityProvider, useActivity};
