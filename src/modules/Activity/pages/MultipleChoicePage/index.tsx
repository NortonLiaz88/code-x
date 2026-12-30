import React, {useMemo, useState} from 'react';
import {NativeStackScreenProps} from '@react-navigation/native-stack';

import {ActivityType} from '../../../../enums';
import {t} from '../../../../i18n';
import {HomeStackParamList} from '../../../../routes/home.stack.routes';
import {ChoiceList, choiceOptions} from '../../components/ChoiceList';
import {LessonFrame} from '../../components/LessonFrame';
import {useLesson} from '../../hooks/use-lesson';

type Props = NativeStackScreenProps<
  HomeStackParamList,
  'MultipleChoiceExercise'
>;

/**
 * A multiple choice lesson: a question, sometimes with code, and one
 * option to pick. The API grades the text of the option, not its letter.
 */
export const MultipleChoice: React.FC<Props> = ({route, navigation}) => {
  const state = useLesson(route.params.activity, ActivityType.multiple_choice);
  const [selected, setSelected] = useState<string | null>(null);

  const alternatives = state.lesson?.alternatives;
  const options = useMemo(() => choiceOptions(alternatives), [alternatives]);
  const chosen = options.find(option => option.key === selected);

  return (
    <LessonFrame
      state={state}
      response={chosen ? chosen.text : null}
      instruction={t('lesson.choice.instruction')}
      onBack={navigation.goBack}
      // Replaces the lesson, so Back from the result goes to the path.
      onContinue={result => navigation.replace('Finish', {activity: result})}>
      <ChoiceList
        options={options}
        selected={selected}
        locked={state.locked}
        onSelect={key => {
          setSelected(key);
          state.edited();
        }}
      />
    </LessonFrame>
  );
};
