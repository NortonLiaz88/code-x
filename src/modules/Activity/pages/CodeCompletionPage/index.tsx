import React, {useMemo, useState} from 'react';
import {NativeStackScreenProps} from '@react-navigation/native-stack';

import {ActivityType} from '../../../../enums';
import {t} from '../../../../i18n';
import {HomeStackParamList} from '../../../../routes/home.stack.routes';
import {LessonFrame} from '../../components/LessonFrame';
import {WordBank, wordsResponse} from '../../components/WordBank';
import {useLesson} from '../../hooks/use-lesson';
import {answerAsCode} from '../../utils/lesson-code';
import {spokenWord} from '../../utils/spoken-code';
import {buildWordBank, wordsForAnswer} from '../../utils/word-bank';

type Props = NativeStackScreenProps<
  HomeStackParamList,
  'CodeCompletionExercise'
>;

/**
 * A code completion lesson: code with a gap, and words to tap, in order,
 * to fill it. The API ignores spaces when it grades, so the words are
 * sent with one space between them. When the student asks to see the
 * right answer, its words are placed for them and the words lock.
 */
export const CodeCompletion: React.FC<Props> = ({route, navigation}) => {
  const {activity} = route.params;
  const state = useLesson(activity, ActivityType.code_completion_exercise);
  const [placed, setPlaced] = useState<number[]>([]);

  const alternatives = state.lesson?.alternatives;
  const words = useMemo(
    () => buildWordBank(alternatives ?? {}, activity.referenceId),
    [alternatives, activity.referenceId],
  );

  // A shown answer takes the place of the student's words. Some old
  // lessons have an answer their words can't build: then the answer box
  // is empty and the answer is written in the message.
  const shown = state.shownAnswer;
  const right = useMemo(
    () => (shown === null ? null : wordsForAnswer(words, shown)),
    [words, shown],
  );

  return (
    <LessonFrame
      state={state}
      activity={route.params.activity}
      onReport={problem => navigation.navigate('ProblemReport', problem)}
      response={wordsResponse(words, placed)}
      instruction={t('lesson.completion.instruction')}
      onBack={navigation.goBack}
      // Replaces the lesson, so Back from the result goes to the path.
      onContinue={result => navigation.replace('Finish', {activity: result})}
      shownCode={shown !== null && !right ? answerAsCode(shown) : null}
      // Symbols by name ("menor que"), as the words are read one by one.
      spokenAnswer={answer =>
        answer.split(/\s+/).filter(Boolean).map(spokenWord).join(' ')
      }>
      <WordBank
        words={words}
        placed={shown === null ? placed : right ?? []}
        locked={state.locked}
        onChange={next => {
          setPlaced(next);
          state.edited();
        }}
      />
    </LessonFrame>
  );
};
