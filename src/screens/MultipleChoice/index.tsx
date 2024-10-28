import React from 'react';
import {HomeStackParamList} from '../../routes/home.stack.routes';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ActivityProvider} from '../../modules/Activity/hooks/use-activity.hook';
import {MultipleChoice} from '../../modules/Activity/components/MultipleChoicePage';

type Props = NativeStackScreenProps<
  HomeStackParamList,
  'MultipleChoiceExercise'
>;
export const MultipleChoiceWrapper: React.FC<Props> = ({route, navigation}) => {
  return (
    <ActivityProvider>
      <MultipleChoice route={route} navigation={navigation} />
    </ActivityProvider>
  );
};
