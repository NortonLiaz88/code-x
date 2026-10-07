import React from 'react';
import {HomeStackParamList} from '../../routes/home.stack.routes';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ActivityProvider} from '../../modules/Activity/hooks/use-activity.hook';
import {CodeCompletionChoice} from '../../modules/Activity/pages/CodeCompletionPage';

type Props = NativeStackScreenProps<
  HomeStackParamList,
  'CodeCompletionExercise'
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
