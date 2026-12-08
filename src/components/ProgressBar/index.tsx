import React, {memo} from 'react';
import * as Progress from 'react-native-progress';
import {widthPercentageToDP as wp} from 'react-native-responsive-screen';
import {IconWrapper, ProgressWrapper, SizedBox} from './styles';
import Icon from 'react-native-vector-icons/Feather';
import {useMotion} from '../../hooks/useMotion';
import theme from '../../styles/theme';

interface IProgress {
  progress: number;
  onGoBack: () => void;
}

const ProgressBar: React.FC<IProgress> = ({progress, onGoBack}: IProgress) => {
  // Fills smoothly to the new step, with no spring; at once with Reduce
  // motion on.
  const {reduced, duration, easing} = useMotion();
  return (
    <ProgressWrapper>
      <IconWrapper onPress={onGoBack}>
        <Icon name={'arrow-left'} size={32} color={'#212121'} />
      </IconWrapper>
      <Progress.Bar
        height={12}
        color={theme.colors.primary}
        unfilledColor="#EEEEEE"
        progress={progress}
        width={wp(70)}
        borderWidth={0}
        animated={!reduced}
        animationType="timing"
        animationConfig={{duration: duration.medium, easing}}
      />
      <SizedBox />
    </ProgressWrapper>
  );
};

export default memo(ProgressBar);
