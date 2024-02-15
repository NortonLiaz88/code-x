import React, {memo} from 'react';
import * as Progress from 'react-native-progress';
import {widthPercentageToDP as wp} from 'react-native-responsive-screen';
import {IconWrapper, ProgressWrapper, SizedBox} from './styles';
import Icon from 'react-native-vector-icons/Feather';

interface IProgress {
  progress: number;
  onGoBack: () => void;
}

const ProgressBar: React.FC<IProgress> = ({progress, onGoBack}: IProgress) => {
  return (
    <ProgressWrapper>
      <IconWrapper onPress={onGoBack}>
        <Icon name={'arrow-left'} size={32} color={'#212121'} />
      </IconWrapper>
      <Progress.Bar
        height={12}
        color={'#60B761'}
        unfilledColor="#EEEEEE"
        progress={progress}
        width={wp(70)}
        borderWidth={0}
      />
      <SizedBox />
    </ProgressWrapper>
  );
};

export default memo(ProgressBar);
