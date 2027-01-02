import {Language} from '../enums';
import {SocialProvider} from '../modules/SocialLogin/providers';
import {Destination, Interest} from './create-user';

// DTO para Profile
export interface ProfileDTO {
  id: number;
  userId: number;
  profileImage: string | null;
  programmingLanguages: Language[];
  activeProgrammingLanguage: Language;
  interests: Interest;
  destination: Destination;
  anotherInterest: string | null;
  anotherDestination: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * The student's totals, as `GET /profile/me` sends them. The app shows
 * the study days, the diamonds and the XP; the rest is the API's.
 */
export interface Progress {
  accumulatedDiamonds: number;
  accumulatedExpirience: number;
  exercises: number;
  done: number;
  chat: number;
  /** Days with a lesson this month and since sign-up. An older API sends neither. */
  studyDaysThisMonth?: number;
  studyDaysTotal?: number;
  consecutiveDays: number;
  /** Not measured: the API always sends null. */
  accumulatedTime: null;
}

// DTO para User
export interface ProfileResponseDTO {
  id: number;
  email: string;
  password: string;
  username: string;
  name: string;
  lastName: string;
  phoneNumber: string;
  createdAt: string;
  updatedAt: string;
  diamonds: number;
  experience: number;
  profile: ProfileDTO;
  /** False for an account that opens only with one of `socialLogins`. */
  hasPassword?: boolean;
  socialLogins?: SocialProvider[];
  /** Null until the student has any progress. */
  progress: Progress | null;
}
