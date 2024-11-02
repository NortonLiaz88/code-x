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
}
