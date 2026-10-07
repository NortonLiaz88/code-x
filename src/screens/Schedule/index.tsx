import React from 'react';
import {SchedulePage} from '../../modules/Schedule/pages/Schedule';
import {ScheduleProvider} from '../../modules/Schedule/hooks/use-schedule';

export const Schedule: React.FC = () => {
  return (
    <ScheduleProvider>
      <SchedulePage />
    </ScheduleProvider>
  );
};
