import React from 'react';
import {HomeStackParamList} from '../../routes/home.stack.routes';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ActivityProvider} from '../../modules/Activity/hooks/use-activity.hook';
import {CodeCompletionChoice} from '../../modules/Activity/pages/CodeCompletionPage';

// Code ordering exercises use the same screen.
type Props = NativeStackScreenProps<
  HomeStackParamList,
  'CodeCompletionExercise' | 'CodeOrderingExercise'
>;
export const CodeCompletionChoiceWrapper: React.FC<Props> = ({
  route,
  navigation,
}) => {
  return (
    <ActivityProvider>
      <CodeCompletionChoice route={route} navigation={navigation} />
    </ActivityProvider>
  );
};
