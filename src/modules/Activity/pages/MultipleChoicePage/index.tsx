import React, {useEffect} from 'react';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {PageWrapper} from '../../../../components/Common/styles';
import {HomeStackParamList} from '../../../../routes/home.stack.routes';
import {Header} from '../../components/Header';
import {useActivity} from '../../hooks/use-activity.hook';
import {useHome} from '../../../Home/hooks/use-home';
import DefaultButton from '../../../../components/DefaultButton';
import {renderActivityModal} from '../../utils/render-modal';
import Select from '../../../../components/Select';

type Props = NativeStackScreenProps<
  HomeStackParamList,
  'MultipleChoiceExercise'
>;

export const MultipleChoice: React.FC<Props> = ({route, navigation}) => {
  const {params} = route;

  const {
    fetchActivity,
    sendAnswer,
    setSendingAnswer,
    setUserResponse,
    reset,
    retry,
    currentOption,
    setCurrentOption,
    activity,
    options,
    sendingAnswer,
    userResponse,
    userActivity,
  } = useActivity();

  const {course} = useHome();

  const language = course?.language;
  const activityId = params.activity.referenceId;

  useEffect(() => {
    console.log('MultipleChoice', activityId);
    const fetch = async () => {
      await fetchActivity(language!, activityId);
    };
    fetch();

    return () => {
      reset();
    };
  }, [language, activityId, fetchActivity, reset]);

  const handleSendAnswer = async () => {
    setSendingAnswer(true);
    await sendAnswer(
      course?.language.toLowerCase()!,
      params.activity.referenceId,
      userResponse!,
    );
    setSendingAnswer(false);
  };

  return (
    <PageWrapper>
      {activity && <Header activity={activity} />}
      <Select
        currentValue={currentOption}
        setCurrentValue={setCurrentOption}
        items={options}
        onSelect={value => setUserResponse(value)}
      />
      <DefaultButton
        type="PRIMARY"
        title="Enviar"
        loading={sendingAnswer}
        disabled={!userResponse}
        onPress={handleSendAnswer}
      />

      {userActivity &&
        renderActivityModal({
          open: !!userActivity,
          props: userActivity!,
          onPress: () => {
            navigation.navigate('Finish', {activity: userActivity});
            reset();
          },
          retry,
        })}
    </PageWrapper>
  );
};
