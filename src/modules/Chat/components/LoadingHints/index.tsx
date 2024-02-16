import React from 'react';
import {LoadingWrapper} from './styles';

import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withRepeat,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import {StyleSheet} from 'react-native';

interface Props {
  delay: number;
}

const Dot: React.FC<Props> = ({delay}) => {
  const move = useSharedValue(0);

  move.value = withDelay(
    delay,
    withRepeat(
      withSequence(
        withTiming(-10, {duration: 350}),
        withTiming(-5, {duration: 200}),
      ),
      -1, // repete infinitamente
      true, // inverte a animação a cada iteração
    ),
  );

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{translateY: move.value}],
    };
  });

  return <Animated.Text style={[styles.dot, animatedStyle]}>.</Animated.Text>;
};

export const LoadingHints: React.FC = () => {
  return (
    <LoadingWrapper>
      <Dot delay={0} />
      <Dot delay={350} />
      <Dot delay={500} />
    </LoadingWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    fontSize: 25,
    textAlign: 'center',
    fontWeight: 'bold',
    marginHorizontal: 2,
    color: '#fff',
  },
});
