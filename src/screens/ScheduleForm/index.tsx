import React from 'react';
import {ScheduleProvider} from '../../modules/Schedule/hooks/use-schedule';
import EditScheduleForm from '../../modules/Schedule/pages/EditScheduleForm';

export const ScheduleForm: React.FC = () => {
  return (
    <ScheduleProvider>
      <EditScheduleForm />
    </ScheduleProvider>
  );
};
