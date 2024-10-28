import {ActivityType, CourseLevel, Language} from '../enums';

// Interface para Activity
export interface Activity {
  id: number;
  name: string;
  description: string;
  level: CourseLevel;
  type: ActivityType; // Supondo que ActivityType seja um enum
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
