import {createContext, useContext} from 'react';

import React from 'react';
import api from '../../../services/api';
import {DayOfWeek, TimeSlot} from '../../../enums';
import {ScheduleApiResponse, ScheduleFormModel} from '../../../models/schedule';
import {yupResolver} from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {Control, FieldErrors, useForm} from 'react-hook-form';
import {Days, DaysLabel, SelectedDay} from '../../../components/DailyButtons';

interface ScheduleProviderProps {
  children: React.ReactNode;
}

interface ScheduleContextData {
  loadDates: () => Promise<void>;
  loadSchedule: () => Promise<void>;
  updateSchedule: () => Promise<void>;
  sendingForm: boolean;
  dates: string[];
  parsedData: any;
  timeSlot: TimeSlot | null;
  schedule: ScheduleApiResponse | null;
  selectedDays: SelectedDay[];

  errors: FieldErrors<ScheduleFormModel>;
  control: Control<ScheduleFormModel, any>;
  isValid: boolean;
}

const days = [
  {key: Days.MONDAY, label: DaysLabel.MONDAY},
  {key: Days.TUESDAY, label: DaysLabel.TUESDAY},
  {key: Days.WEDNESDAY, label: DaysLabel.WEDNESDAY},
  {key: Days.THURSDAY, label: DaysLabel.THURSDAY},
  {key: Days.FRIDAY, label: DaysLabel.FRIDAY},
  {key: Days.SATURDAY, label: DaysLabel.SATURDAY},
  {key: Days.SUNDAY, label: DaysLabel.SUNDAY},
];

export const ScheduleContext = createContext<ScheduleContextData | null>(null);

// Converts an array of dates to the calendar's markedDates format.
const parseDatesToMarkedDates = (datesArray: string[]) => {
  return datesArray.reduce((acc, date) => {
    acc[date] = {
      selected: true,
      selectedColor: '#18C6AB',
    };
    return acc;
  }, {} as Record<string, {selected: boolean; selectedColor: string}>);
};

const parseSelectedDaysToObjects = (
  picked: string[],
  options: SelectedDay[],
) => {
  return options.filter(day => picked.includes(day.key));
};

const ScheduleProvider: React.FC<ScheduleProviderProps> = ({children}) => {
  const [dates, setDates] = React.useState([]);
  const [parsedData, setParsedData] = React.useState({});
  const [timeSlot, setTimeSlot] = React.useState<TimeSlot | null>(null);
  const [schedule, setSchedule] = React.useState<ScheduleApiResponse | null>(
    null,
  );
  const [selectedDays, setSelectedDays] = React.useState<SelectedDay[]>([]);
  const [sendingForm, setSendingForm] = React.useState(false);

  const schema = yup.object().shape({
    name: yup.string().optional(),
    icon: yup.string().optional(),
    color: yup.string().optional(),
    goalCount: yup.number().required(),
    goalFrequency: yup.number().required(),
    days: yup
      .array()
      .of(yup.mixed<DayOfWeek>().oneOf(Object.values(DayOfWeek)).required())
      .required(),
    timeSlot: yup.mixed<TimeSlot>().oneOf(Object.values(TimeSlot)).required(),
    remind: yup.boolean().default(true).required(),
  });

  const {
    control,
    reset,
    getValues,
    formState: {errors, isValid},
  } = useForm<ScheduleFormModel>({
    resolver: yupResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    criteriaMode: 'all',
  });

  // Stable, so screens can list them as effect dependencies.
  const loadDates = React.useCallback(
    async (month = new Date().getMonth() + 1) => {
      try {
        const response = await api.get(`progress/calendar/${month}`);
        setDates(response.data.calendar);
        const markedDates = parseDatesToMarkedDates(response.data.calendar);
        setParsedData(markedDates);
        setTimeSlot(response.data.timeSlot);
      } catch {
        // The screen keeps what it had; MVP 3 says it in words (#130).
      }
    },
    [],
  );

  const loadSchedule = React.useCallback(async () => {
    try {
      const response = await api.get('profile/schedule');
      setSchedule(response.data);
      reset({
        name: response.data.name,
        icon: response.data.icon,
        color: response.data.color,
        goalCount: response.data.goalCount,
        goalFrequency: response.data.goalFrequency,
        days: response.data.days,
        timeSlot: response.data.timeSlot,
        remind: response.data.remind,
      });
      const markedDates = parseSelectedDaysToObjects(response.data.days, days);
      setSelectedDays(markedDates as unknown as SelectedDay[]);
    } catch {
      // The screen keeps what it had; MVP 3 says it in words (#130).
    }
  }, [reset]);

  const updateSchedule = async () => {
    try {
      setSendingForm(true);
      await api.put(`profile/schedule/${schedule?.id}`, getValues());
    } catch {
      // The screen keeps what it had; MVP 3 says it in words (#130).
    } finally {
      setSendingForm(false);
    }
  };

  return (
    <ScheduleContext.Provider
      value={{
        parsedData,
        timeSlot,
        dates,
        schedule,
        selectedDays,
        sendingForm,
        control,
        errors,
        isValid,
        loadDates,
        loadSchedule,
        updateSchedule,
      }}>
      {children}
    </ScheduleContext.Provider>
  );
};

function useScheduleProvider(): ScheduleContextData {
  const context = useContext(ScheduleContext);
  if (!context) {
    throw new Error('useHome must be used within an Schedule Provider');
  }
  return context;
}

export {ScheduleProvider, useScheduleProvider};
