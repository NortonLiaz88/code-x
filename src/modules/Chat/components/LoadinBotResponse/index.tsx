import React from 'react';
import {StyleSheet} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withRepeat,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import OctaviaLogo from '../../../../assets/vectors/octavia-logo.svg';
import {
  MessageBubbleWrapper,
  MessageLogoWrapper,
  MessageWrapper,
} from './styles';
import {Message} from '../../../../models/message';

interface Props {
  delay: number;
  isAuthor: boolean;
}

const Dot: React.FC<Props> = ({delay, isAuthor}) => {
  const move = useSharedValue(0);

  move.value = withDelay(
    delay,
    withRepeat(
      withSequence(
        withTiming(-17, {duration: 350}),
        withTiming(-15, {duration: 200}),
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

  return (
    <Animated.Text
      style={[
        styles.dot,
        animatedStyle,
        {color: isAuthor ? '#1e2137' : '#1ea0e7'},
      ]}>
      .
    </Animated.Text>
  );
};

export interface LoadingMessageProps {
  item: Message;
  currentUser: string;
}

const LoadingBotResponse = ({item, currentUser}: LoadingMessageProps) => {
  const currentUserStatus = item.author.id === currentUser;

  return (
    <MessageWrapper isAuthor={currentUserStatus}>
      {!currentUserStatus && (
        <MessageLogoWrapper>
          <OctaviaLogo width={40} />
        </MessageLogoWrapper>
      )}
      <MessageBubbleWrapper isAuthor={currentUserStatus}>
        <Dot isAuthor={currentUserStatus} delay={0} />
        <Dot isAuthor={currentUserStatus} delay={350} />
        <Dot isAuthor={currentUserStatus} delay={500} />
      </MessageBubbleWrapper>
    </MessageWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    fontSize: 35,
    fontWeight: 'bold',
    marginHorizontal: 2,
    color: '#1ea0e7',
  },
});

export default LoadingBotResponse;
