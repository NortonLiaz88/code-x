export enum Knowledge {
  novice = 'NOVICE',
  begginer = 'BEGINNER',
  middle = 'MIDDLE',
  proficient = 'PROFICIENT',
}

export enum Interest {
  Algorithms = 'ALGORITHMS',
  Conditional = 'CONDITIONAL',
  Loops = 'LOOPS',
  Variables = 'VARIABLES',
}

export enum Destination {
  Academic = 'ACADEMIC',
  Web = 'WEB',
  DataScience = 'DATASCIENCE',
  Mobile = 'MOBILE',
}

export const PROGRAMMING_LANGUAGES = [
  'JAVASCRIPT',
  'PYTHON',
  'JAVA',
  'CSHARP',
  'CPLUSPLUS',
  'RUBY',
  'SWIFT',
  'GO',
  'KOTLIN',
  'PHP',
  'TYPESCRIPT',
  'RUST',
  'DART',
  'SCALA',
  'R',
] as const;

export type ProgrammingLanguage = (typeof PROGRAMMING_LANGUAGES)[number];
