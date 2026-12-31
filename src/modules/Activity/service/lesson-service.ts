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
 * The API no longer sends `correctAnswer` here. An older API that still
 * does has it dropped, so the answer reaches a screen only through
 * `revealAnswer` (see utils/wrong-answer.ts).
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

/**
 * Says the student read an explanation to its end, which opens the next
 * lesson. It earns nothing, and reading it again is safe.
 */
export async function markRead(
  language: string,
  referenceId: string,
): Promise<void> {
  const {data} = await api.post('/user-activities/read', {
    courseName: courseName(language),
    activityId: referenceId,
  });
  if (data?.finished !== true) {
    throw new Error('Unexpected read result');
  }
}

/**
 * Asks for the right answer of a lesson. The API refuses (409) until the
 * student has answered wrong three times, and asking twice is safe: it
 * sends the same answer and records nothing new.
 */
export async function revealAnswer(
  language: string,
  referenceId: string,
): Promise<string> {
  const {data} = await api.post('/user-activities/answer', {
    courseName: courseName(language),
    activityId: referenceId,
  });
  const answer = data?.correctAnswer;
  if (typeof answer !== 'string' || !answer.trim()) {
    throw new Error('Unexpected lesson answer');
  }
  return answer;
}
