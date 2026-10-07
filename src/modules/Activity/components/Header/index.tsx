/* eslint-disable react-native/no-inline-styles */
/* eslint-disable react/self-closing-comp */
import React from 'react';
import {Container, LogoImageWrapper, TopicWrapper} from './styles';
import {Image, StyleSheet, View} from 'react-native';
import {ActivityResponseDTO} from '../../../../models/course';
import {translateConcepts} from '../../../../utils/programming';
import SvgBackground from '../../../../assets/vectors/activity/bubble.svg';
import {BubbleText} from '../../../../components/Bubble/styles';
import {widthPercentageToDP} from 'react-native-responsive-screen';
import {RFValue} from 'react-native-responsive-fontsize';
import Markdown from 'react-native-markdown-display';

interface Props {
  activity: ActivityResponseDTO;
}

interface BubbleProps {
  text: string;
}

export const Bubble: React.FC<BubbleProps> = ({text}) => {
  return (
    <View style={styles.buttonContainer}>
      <View style={styles.svgBackground}>
        <SvgBackground width="100%" height="100%" />
      </View>
      <BubbleText style={{fontSize: RFValue(16)}}>{text}</BubbleText>
    </View>
  );
};

export const Header: React.FC<Props> = ({activity}) => {
  return (
    <Container>
      <TopicWrapper>
        <LogoImageWrapper>
          <Image
            style={{flex: 1, aspectRatio: 1.5, resizeMode: 'contain'}}
            source={require('../../../../assets/images/logo/logo.png')}
          />
        </LogoImageWrapper>
        <Bubble
          text={`Nosso tópico é: \n${translateConcepts(
            activity.topic,
          )}`}></Bubble>
      </TopicWrapper>
      <BubbleText style={{fontSize: RFValue(14)}}>
        {activity.question}
      </BubbleText>

      <Markdown
        style={{
          body: {fontSize: RFValue(14), color: '#333', marginTop: 24},
          heading1: {fontSize: RFValue(14), fontWeight: 'bold'},
          code_inline: {
            backgroundColor: '#f4f4f4',
            padding: 4,
            borderRadius: 4,
          },
          code_block: {
            backgroundColor: '#f4f4f4',
            padding: 8,
            borderRadius: 4,
            fontSize: RFValue(16),
          },
        }}>
        {activity.code}
      </Markdown>
    </Container>
  );
};

const styles = StyleSheet.create({
  buttonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: widthPercentageToDP(60),
    height: widthPercentageToDP(35),
  },
  svgBackground: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
});
