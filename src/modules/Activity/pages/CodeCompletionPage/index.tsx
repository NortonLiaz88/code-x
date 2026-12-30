import React, {useMemo, useState} from 'react';
import {NativeStackScreenProps} from '@react-navigation/native-stack';

import {ActivityType} from '../../../../enums';
import {t} from '../../../../i18n';
import {HomeStackParamList} from '../../../../routes/home.stack.routes';
import {LessonFrame} from '../../components/LessonFrame';
import {WordBank, wordsResponse} from '../../components/WordBank';
import {useLesson} from '../../hooks/use-lesson';
import {buildWordBank} from '../../utils/word-bank';

type Props = NativeStackScreenProps<
  HomeStackParamList,
  'CodeCompletionExercise'
>;

/**
 * A code completion lesson: code with a gap, and words to tap, in order,
 * to fill it. The API ignores spaces when it grades, so the words are
 * sent with one space between them.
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

  return (
    <LessonFrame
      state={state}
      response={wordsResponse(words, placed)}
      instruction={t('lesson.completion.instruction')}
      onBack={navigation.goBack}
      // Replaces the lesson, so Back from the result goes to the path.
      onContinue={result => navigation.replace('Finish', {activity: result})}>
      <WordBank
        words={words}
        placed={placed}
        locked={state.locked}
        onChange={next => {
          setPlaced(next);
          state.edited();
        }}
      />
    </LessonFrame>
  );
};
