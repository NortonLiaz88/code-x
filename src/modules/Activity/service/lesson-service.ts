import api from '../../../services/api';
import {AnswerResult, Lesson} from '../models/lesson';

// The API names a course by its language in lower case ("python").
const courseName = (language: string) => language.toLowerCase();

/** One lesson, without its answer. */
export async function fetchLesson(
  language: string,
  referenceId: string,
): Promise<Lesson> {
  const {data} = await api.get<Lesson>(
    `/activities/${encodeURIComponent(
      courseName(language),
    )}/${encodeURIComponent(referenceId)}`,
  );
  if (!data || typeof data.question !== 'string') {
    throw new Error('Unexpected lesson');
  }
  return data;
}

/**
 * Sends an answer to be graded. `response` is the text of the chosen
 * option in multiple choice, and the placed words in code completion.
 *
 * The API also sends `correctAnswer`, even after a wrong answer. It is
 * dropped here so that no screen can show it (see utils/wrong-answer.ts).
 */
export async function sendAnswer(
  language: string,
  referenceId: string,
  response: string,
): Promise<AnswerResult> {
  const {data} = await api.post('/user-activities', {
    courseName: courseName(language),
    activityId: referenceId,
    response,
  });
  if (typeof data?.correct !== 'boolean') {
    throw new Error('Unexpected answer result');
  }
  const {correctAnswer: _correctAnswer, ...result} = data;
  return result;
}
