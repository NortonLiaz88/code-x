import React from 'react';
import {Wrapper} from '../components/Header/styles';
import {Header} from '../components/Header';
import {Score, ScoreType} from '../components/Score';
import {MultipleWrapper} from './styles';
import DefaultButton from '../../../components/DefaultButton';
import {useNavigation} from '@react-navigation/native';

export const FinishActivity: React.FC = () => {
  const {navigate} = useNavigation();

  const handleNavigate = () => {
    navigate('Home');
  };

  return (
    <Wrapper>
      <Header />
      <MultipleWrapper>
        <Score type={ScoreType.GEM} text="Diamonds" score={12} />
      </MultipleWrapper>
      <MultipleWrapper style={{marginBottom: 22}}>
        <Score type={ScoreType.XP} text="XP" score={100} />
        <Score type={ScoreType.TIME} text="Time" score={100} />
        <Score type={ScoreType.PRECISION} text="Precision" score={100} />
      </MultipleWrapper>
      <DefaultButton
        title="Finalizar"
        type="PRIMARY"
        onPress={handleNavigate}
      />
    </Wrapper>
  );
};
