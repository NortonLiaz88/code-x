import {DayOfWeek, TimeSlot} from '../enums';

export interface ScheduleApiResponse {
  id: number;
  userId: number;
  name: string;
  icon: string;
  color: string;
  goalCount: number;
  goalFrequency: number;
  days: DayOfWeek[];
  timeSlot: TimeSlot;
  remind: boolean;
}

export interface ScheduleFormModel {
  name?: string;
  icon?: string;
  color?: string;
  goalCount: number;
  goalFrequency: number;
  days: DayOfWeek[];
  timeSlot: TimeSlot;
  remind: boolean;
}
