import React, {useEffect, useRef} from 'react';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {PageWrapper} from '../../../../components/Common/styles';
import {HomeStackParamList} from '../../../../routes/home.stack.routes';
import {Header} from '../../components/Header';
import {useActivity} from '../../hooks/use-activity.hook';
import {useHome} from '../../../Home/hooks/use-home';
import DefaultButton from '../../../../components/DefaultButton';
import {renderActivityModal} from '../../utils/render-modal';
import {DragDrop} from '../../components/DragDrop';
import {Wrapper} from './styles';

// Code ordering exercises use the same screen.
type Props = NativeStackScreenProps<
  HomeStackParamList,
  'CodeCompletionExercise' | 'CodeOrderingExercise'
>;

export const CodeCompletionChoice: React.FC<Props> = ({route, navigation}) => {
  const {params} = route;
  const [disabled] = React.useState(false);
  const [alternatives, setAlternatives] = React.useState<string[]>([]);
  const {
    fetchActivity,
    sendAnswer,
    setSendingAnswer,
    reset,
    retry,
    activity,
    sendingAnswer,
    userResponse,
    userActivity,
    response,
    extractAlternatives,
  } = useActivity();

  const {course} = useHome();

  const language = course?.language;
  const activityId = params.activity.referenceId;

  useEffect(() => {
    console.log('CodeCompletionExercise', activityId);
    const fetch = async () => {
      await fetchActivity(language!, activityId);
    };
    fetch();

    return () => {
      reset();
    };
  }, [language, activityId, fetchActivity, reset]);

  useEffect(() => {
    if (activity) {
      const newAlternatives = extractAlternatives(activity.alternatives!);
      console.log('alternatives', newAlternatives);
      setAlternatives(newAlternatives);
    }
  }, [activity, extractAlternatives]);

  const handleSendAnswer = async () => {
    setSendingAnswer(true);
    await sendAnswer(
      course?.language.toLowerCase()!,
      params.activity.referenceId,
      response,
    );
    setSendingAnswer(false);
  };

  const octoDragDropRef = useRef<any>(null);

  return (
    <PageWrapper>
      {activity && <Header activity={activity} />}
      <Wrapper>
        <DragDrop
          gesturesDisabled={disabled}
          octoDragDropRef={octoDragDropRef}
          alternatives={alternatives}
          key={alternatives.join('')}
        />
      </Wrapper>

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
