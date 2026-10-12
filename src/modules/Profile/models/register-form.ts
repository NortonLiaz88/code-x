import {DayOfWeek, TimeSlot} from '../../../enums';
import {
  Destination,
  Interest,
  Knowledge,
  ProgrammingLanguage,
} from '../../../models/create-user';

export type IRegisterUser = {
  username: string;
  email: string;
  password: string;
  passwordConfirmation: string;
  profile: {
    programmingLanguage: ProgrammingLanguage;
    knowledge: Knowledge;
    interests: Interest;
    destination: Destination;
  };
  schedule: {
    name?: string;
    icon?: string;
    color?: string;
    goalCount: number;
    goalFrequency: number;
    days: DayOfWeek[];
    timeSlot: TimeSlot;
    remind: boolean;
  };
};
