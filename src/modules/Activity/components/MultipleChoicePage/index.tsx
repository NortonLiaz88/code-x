import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect} from 'react';
import {PageWrapper} from '../../../../components/Common/styles';
import {HomeStackParamList} from '../../../../routes/home.stack.routes';
import {Header} from '../Header';
import {useActivity} from '../../hooks/use-activity.hook';
import {useHome} from '../../../Home/hooks/use-home';
import Select from '../../../Profile/components/Select';

type Props = NativeStackScreenProps<
  HomeStackParamList,
  'MultipleChoiceExercise'
>;
export const MultipleChoice: React.FC<Props> = ({route}) => {
  const {params} = route;
  const {fetchActivity, activity, options} = useActivity();
  const {course} = useHome();

  useEffect(() => {
    console.log('MultipleChoice', params.activity);
    const fetch = async () => {
      await fetchActivity(course?.language!, params.activity.referenceId);
    };
    fetch();
  }, []);

  return (
    <PageWrapper>
      {activity && <Header activity={activity} />}
      <Select items={options} onSelect={() => {}} />
    </PageWrapper>
  );
};
