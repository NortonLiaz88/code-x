// Same names the API sends, so values from JSON compare equal.
export enum DayOfWeek {
  MONDAY = 'MONDAY',
  TUESDAY = 'TUESDAY',
  WEDNESDAY = 'WEDNESDAY',
  THURSDAY = 'THURSDAY',
  FRIDAY = 'FRIDAY',
  SATURDAY = 'SATURDAY',
  SUNDAY = 'SUNDAY',
}

export enum TimeSlot {
  MORNING = 'MORNING', // 07:00 - 11:00
  AFTERNOON = 'AFTERNOON', // 12:00 - 18:00
  EVENING = 'EVENING', // 18:00 - 00:00
}

// The names the API sends and expects: "CPlusPlus", never "C++". What the
// student reads comes from languageName() in utils/programming.
export enum Language {
  Python = 'Python',
  Java = 'Java',
  CPlusPlus = 'CPlusPlus',
  JavaScript = 'JavaScript',
  Ruby = 'Ruby',
  R = 'R',
  CSharp = 'CSharp',
  Kotlin = 'Kotlin',
  PHP = 'PHP',
  TypeScript = 'TypeScript',
  Rust = 'Rust',
  Perl = 'Perl',
}

export enum CourseLevel {
  beginner = 'beginner',
  intermediate = 'intermediate',
  advanced = 'advanced',
}

export enum ActivityType {
  code_organization = 'code_organization',
  multiple_choice = 'multiple_choice',
  code_completion_exercise = 'code_completion_exercise',
  /** A short explanation to read before the questions; it has no answer. */
  explanation = 'explanation',
}
