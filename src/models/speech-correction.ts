import {Message} from './message';

export interface SpeechCorrectionRequest {
  message: string;
}

export interface SpeechCorrection extends Message {
  id: string;
  transcript: string;
  correction: string;
  explanation?: string;
  grade?: CorrectionGrade;
}

export enum CorrectionGrade {
  A = 'A',
  B = 'B',
  C = 'C',
}
