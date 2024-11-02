import {createContext, useContext} from 'react';
import React from 'react';
import {ActivityResponseDTO, AlternativeKey} from '../../../models/course';
import api from '../../../services/api';
import {Select} from '../../../models/select';
import {UserActivityResponseDto} from '../../../models/user-activity';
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
  setSendingAnswer: (sending: boolean) => void;
  setUserResponse: (response: string) => void;
  setCurrentOption: (option: any) => void;
  sendAnswer: (
    courseName: string,
    activityId: string,
    answer: string,
  ) => Promise<void>;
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

  const fetchActivity = async (course: string, activityId: string) => {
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
  };

  const sendAnswer = async (
    courseName: string,
    activityId: string,
    answer: string,
  ) => {
    const response = await api.post('/user-activities', {
      courseName,
      activityId,
      answer,
    });
    console.log('RESPONSE  ==>', response);
    setUserActivity(response.data);
  };

  const retry = () => {
    setUserActivity(null);
    setUserResponse(null);
    setCurrentOption(null);
  };

  const reset = () => {
    setActivity(null);
    setOptions([]);
    setUserResponse(null);
    setUserActivity(null);
    setCurrentOption(null);
  };

  return (
    <ActivityContext.Provider
      value={{
        activity,
        options,
        userResponse,
        sendingAnswer,
        userActivity,
        currentOption,
        setCurrentOption,
        setSendingAnswer,
        sendAnswer,
        fetchActivity,
        setUserResponse,
        reset,
        retry,
      }}>
      {children}
    </ActivityContext.Provider>
  );
};

function useActivity(): ActivityContextData {
  const context = useContext(ActivityContext);
  if (!context) {
    throw new Error('useActivity must be used within an AudioProvider');
  }
  return context;
}

export {ActivityProvider, useActivity};
