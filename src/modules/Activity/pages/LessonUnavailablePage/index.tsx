import React from 'react';
import {NativeStackScreenProps} from '@react-navigation/native-stack';

import {HomeStackParamList} from '../../../../routes/home.stack.routes';
import {lessonProblem} from '../../../ProblemReport/utils/what-goes';
import {LessonScreen, LessonUnavailable} from '../../components/LessonFrame';

type Props = NativeStackScreenProps<HomeStackParamList, 'LessonUnavailable'>;

/**
 * For a kind of lesson this version of the app doesn't know, such as one
 * the API gained later: opening it says so in words and offers the way
 * back, instead of a broken screen.
 */
export const LessonUnavailablePage: React.FC<Props> = ({route, navigation}) => {
  const report = () =>
    navigation.navigate(
      'ProblemReport',
      lessonProblem(route.params?.activity, null, false),
    );
  return (
    <LessonScreen
      onBack={navigation.goBack}
      draft={route.params?.activity?.status === 'draft'}
      onReport={report}>
      <LessonUnavailable onBack={navigation.goBack} onReport={report} />
    </LessonScreen>
  );
};
