import {createContext, useContext} from 'react';

import React from 'react';
import {ActivityResponseDTO, AlternativeKey} from '../../../models/course';
import api from '../../../services/api';
import {Select} from '../../../models/select';

interface ActivityProviderProps {
  children: React.ReactNode;
}

interface ActivityContextData {
  activity: ActivityResponseDTO | null;
  fetchActivity: (course: string, activityId: string) => Promise<void>;
  options: Select[];
}

export const ActivityContext = createContext<ActivityContextData | null>(null);

const ActivityProvider: React.FC<ActivityProviderProps> = ({children}) => {
  const [activity, setActivity] = React.useState<ActivityResponseDTO | null>(
    null,
  );
  const [options, setOptions] = React.useState<Sele[]>([]);

  const fetchActivity = async (course: string, activityId: string) => {
    const response = await api.get<ActivityResponseDTO>(
      `/activities/${course}/${activityId}`,
    );
    setActivity(response.data);

    const options = (
      Object.keys(response.data.alternatives) as AlternativeKey[]
    ).map(key => ({
      value: key,
      label: response.data.alternatives[key],
    }));
    setOptions(options);
  };

  return (
    <ActivityContext.Provider
      value={{
        activity,
        options,
        fetchActivity,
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
