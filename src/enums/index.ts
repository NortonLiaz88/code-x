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

export enum Language {
  Python = 'Python',
  Java = 'Java',
  CPlusPlus = 'C++',
  JavaScript = 'JavaScript',
  Ruby = 'Ruby',
  R = 'R',
  CSharp = 'C#',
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
}
