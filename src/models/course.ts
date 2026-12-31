import {ActivityType, CourseLevel, Language} from '../enums';

/** One lesson of a course, as `GET /courses/active` sends it. */
export interface Activity {
  id: number;
  name: string;
  description: string;
  level: CourseLevel;
  type: ActivityType;
  /** The lesson's id in the lesson store; the API calls it activityId. */
  referenceId: string;
  courseId: number;
  position?: number;
  /**
   * The topic's English name, as translateConcepts() knows it. Null or
   * missing when the lesson has none, or the API is an older one.
   */
  topic?: string | null;
  enabled: boolean;
  finished: boolean;
  /** True when the student asked to see the right answer. */
  revealed?: boolean;
}

/** The student's active course: a language at a level, with its lessons. */
export interface Course {
  id: number;
  name: string;
  language: Language;
  level: CourseLevel;
  /** In the order the student does them. Empty when none are ready. */
  activities?: Activity[];
}

/** One course of `GET /courses`: every language at every level. */
export interface CourseSummary {
  id: number;
  name: string;
  language: Language;
  level: CourseLevel;
  /** How many lessons it has. */
  lessons: number;
  /** How many of them this student has finished. */
  finished: number;
  /** True for the student's course. */
  active: boolean;
}
