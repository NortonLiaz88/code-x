import React, {useMemo, useState} from 'react';
import {NativeStackScreenProps} from '@react-navigation/native-stack';

import {ActivityType} from '../../../../enums';
import {t} from '../../../../i18n';
import {HomeStackParamList} from '../../../../routes/home.stack.routes';
import {LessonFrame} from '../../components/LessonFrame';
import {LineOrder} from '../../components/LineOrder';
import {useLesson} from '../../hooks/use-lesson';
import {
  areCodeLines,
  buildCodeLines,
  orderForAnswer,
  orderResponse,
  spokenOrder,
} from '../../utils/code-ordering';

type Props = NativeStackScreenProps<HomeStackParamList, 'CodeOrderingExercise'>;

/**
 * A code ordering lesson: the lines of a program out of order, each with
 * a button to go up and one to go down. The lines are sent as they came,
 * indentation included, in the student's order. When the student asks to
 * see the right answer, the lines take its order and lock.
 */
export const CodeOrdering: React.FC<Props> = ({route, navigation}) => {
  const state = useLesson(
    route.params.activity,
    ActivityType.code_organization,
  );
  // Null until the student moves a line: the order the lesson came in.
  const [moved, setMoved] = useState<number[] | null>(null);

  const sent = state.lesson?.code_lines;
  const lines = useMemo(
    () => (areCodeLines(sent) ? buildCodeLines(sent) : []),
    [sent],
  );
  const order = moved ?? lines.map(line => line.id);

  // A shown answer takes the place of the student's order. If the
  // lesson's lines can't build it, they stay and the answer is written
  // in the message.
  const shown = state.shownAnswer;
  const right = useMemo(
    () => (shown === null ? null : orderForAnswer(lines, shown)),
    [lines, shown],
  );

  return (
    <LessonFrame
      state={state}
      activity={route.params.activity}
      onReport={problem => navigation.navigate('ProblemReport', problem)}
      response={lines.length ? orderResponse(lines, order) : null}
      instruction={t('lesson.ordering.instruction')}
      onBack={navigation.goBack}
      // Replaces the lesson, so Back from the result goes to the path.
      onContinue={result => navigation.replace('Finish', {activity: result})}
      shownCode={shown !== null && !right ? shown.replace(/\s+$/, '') : null}
      // Line by line, with the signs by name.
      spokenAnswer={answer => {
        const answerOrder = orderForAnswer(lines, answer);
        return answerOrder ? spokenOrder(lines, answerOrder) : answer;
      }}>
      <LineOrder
        lines={lines}
        order={right ?? order}
        locked={state.locked}
        final={state.status === 'correct' || !!right}
        quiet={state.status !== 'editing'}
        onChange={next => {
          setMoved(next);
          state.edited();
        }}
      />
    </LessonFrame>
  );
};
