export interface UserActivityResponseDto {
  correct: boolean;
  activityId: number;
  id: number;
  userCourseId: number;
  finished: boolean;
  correctAnswer: string;
  completionDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
  progress: NewProgress;
}

export interface NewProgress {
  accumulatedDiamonds: number;
  accumulatedExpirience: number;
  accumulatedTime: number;
  consecutiveDays: number;
}

export interface Alternatives {
  [key: string]: string;
}

// const alternatives: Alternatives = {
//   a: "hora > 12",
//   b: "hora < 12",
//   c: "hora == 12",
//   d: "hora != 12",
// };

// // Extrair as palavras e expressões individuais para um array e eliminar itens repetidos
// const alternativeStrings: string[] = Array.from(new Set(
//   Object.values(alternatives)
//     .flatMap(alternative => alternative.split(/\s+/))
// ));

// console.log(alternativeStrings); // Saída: ["hora", ">", "12", "<", "==", "!="]
