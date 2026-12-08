import React, {useEffect} from 'react';
import {StyleSheet} from 'react-native';
import {Wrapper} from '../components/Header/styles';
import {Header} from '../components/Header';
import {Score, ScoreType} from '../components/Score';
import {MultipleWrapper} from './styles';
import DefaultButton from '../../../components/DefaultButton';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {HomeStackParamList} from '../../../routes/home.stack.routes';
import {feedback} from '../../../hooks/useFeedback';

type Props = NativeStackScreenProps<HomeStackParamList, 'Finish'>;

export const FinishActivity: React.FC<Props> = ({route, navigation}) => {
  const {params} = route;

  useEffect(() => {
    feedback('activityDone');
  }, []);

  const handleNavigate = () => {
    navigation.navigate('Home');
  };

  return (
    <Wrapper>
      <Header />
      <MultipleWrapper>
        <Score
          type={ScoreType.GEM}
          text="Diamonds"
          score={params.activity.progress.accumulatedDiamonds}
        />
      </MultipleWrapper>
      <MultipleWrapper style={styles.lastRow}>
        <Score
          type={ScoreType.XP}
          text="XP"
          score={params.activity.progress.accumulatedExpirience}
        />
        <Score
          type={ScoreType.TIME}
          text="Time"
          score={params.activity.progress.accumulatedTime}
        />
        <Score
          type={ScoreType.PRECISION}
          text="Precision"
          score={params.activity.progress.consecutiveDays}
        />
      </MultipleWrapper>
      <DefaultButton
        title="Finalizar"
        type="PRIMARY"
        onPress={handleNavigate}
      />
    </Wrapper>
  );
};

const styles = StyleSheet.create({
  lastRow: {
    marginBottom: 22,
  },
});
