import {ActivityType, CourseLevel, Language} from '../enums';

// Interface para Activity
export interface Activity {
  id: number;
  name: string;
  description: string;
  level: CourseLevel;
  type: ActivityType;
  /** The lesson's id in the lesson store; the API calls it activityId. */
  referenceId: string;
  courseId: number;
  enabled: boolean;
  finished: boolean;
}

// Interface para UserCourse
export interface Course {
  id: number;
  name: string;
  language: Language;
  level: CourseLevel;
  activities?: Activity[];
}
