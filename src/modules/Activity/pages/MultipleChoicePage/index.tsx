import React, {useMemo, useState} from 'react';
import {NativeStackScreenProps} from '@react-navigation/native-stack';

import {ActivityType} from '../../../../enums';
import {t} from '../../../../i18n';
import {HomeStackParamList} from '../../../../routes/home.stack.routes';
import {
  ChoiceList,
  ChoiceOption,
  choiceOptions,
} from '../../components/ChoiceList';
import {LessonFrame} from '../../components/LessonFrame';
import {ScreenChoices} from '../../components/ScreenChoices';
import {useLesson} from '../../hooks/use-lesson';
import {answerAsCode} from '../../utils/lesson-code';
import {spokenOutput} from '../../utils/spoken-code';

type Props = NativeStackScreenProps<
  HomeStackParamList,
  'MultipleChoiceExercise'
>;

/**
 * The option that is the right answer. The API sends the answer's text;
 * spaces around it don't count.
 */
const optionWithText = (options: ChoiceOption[], answer: string) =>
  options.find(option => option.text === answer) ??
  options.find(option => option.text.trim() === answer.trim());

/**
 * A multiple choice lesson: a question, sometimes with code, and one
 * option to pick. The API grades the text of the option, not its letter.
 * When the student asks to see the right answer, its option is chosen
 * for them and the options lock.
 *
 * "What does this code show?" is the same lesson with the options drawn
 * as small screens.
 */
export const MultipleChoice: React.FC<Props> = ({route, navigation}) => {
  const state = useLesson(route.params.activity, ActivityType.multiple_choice);
  const [selected, setSelected] = useState<string | null>(null);

  const alternatives = state.lesson?.alternatives;
  const asScreens = !!state.lesson?.options_are_output;
  const Choices = asScreens ? ScreenChoices : ChoiceList;
  const options = useMemo(() => choiceOptions(alternatives), [alternatives]);
  const chosen = options.find(option => option.key === selected);

  // A shown answer takes the place of the student's choice. Some old
  // lessons have an answer that is none of their options: then no option
  // is marked and the answer is written in the message.
  const shown = state.shownAnswer;
  const right = shown === null ? undefined : optionWithText(options, shown);

  return (
    <LessonFrame
      state={state}
      activity={route.params.activity}
      onReport={problem => navigation.navigate('ProblemReport', problem)}
      response={chosen ? chosen.text : null}
      instruction={t(
        asScreens ? 'lesson.output.instruction' : 'lesson.choice.instruction',
      )}
      onBack={navigation.goBack}
      // Replaces the lesson, so Back from the result goes to the path.
      onContinue={result => navigation.replace('Finish', {activity: result})}
      shownCode={shown !== null && !right ? answerAsCode(shown) : null}
      spokenAnswer={asScreens ? spokenOutput : undefined}>
      <Choices
        options={options}
        selected={shown === null ? selected : right?.key ?? null}
        locked={state.locked}
        onSelect={key => {
          setSelected(key);
          state.edited();
        }}
      />
    </LessonFrame>
  );
};
