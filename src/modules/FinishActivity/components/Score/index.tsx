/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {ScoreHeader, ScoreWrapper, ScoreText, ScoreBody} from './style';
import Gem from '../../../../assets/vectors/activity/gem.svg';
import Xp from '../../../../assets/vectors/activity/speed.svg';
import Time from '../../../../assets/vectors/activity/clock.svg';
import Precision from '../../../../assets/vectors/activity/accuracy.svg';

interface Props {
  type: ScoreType;
  text: string;
  score: number;
}

export enum ScoreType {
  GEM = 'gem',
  XP = 'xp',
  TIME = 'time',
  PRECISION = 'precision',
}

const scoreTypeToColor = (type: ScoreType) => {
  switch (type) {
    case ScoreType.GEM:
      return '#5089FD';
    case ScoreType.XP:
      return '#FFAB38';
    case ScoreType.TIME:
      return '#71E3BB';
    case ScoreType.PRECISION:
      return '#FF5A5F';
  }
};

const scoreTypeToIcon = (type: ScoreType) => {
  switch (type) {
    case ScoreType.GEM:
      return <Gem />;
    case ScoreType.XP:
      return <Xp />;
    case ScoreType.TIME:
      return <Time />;
    case ScoreType.PRECISION:
      return <Precision />;
  }
};

export const Score: React.FC<Props> = ({type, text, score}) => {
  return (
    <ScoreWrapper color={scoreTypeToColor(type)}>
      <ScoreHeader color={scoreTypeToColor(type)}>
        <ScoreText>{text}</ScoreText>
      </ScoreHeader>
      <ScoreBody color={scoreTypeToColor(type)}>
        {scoreTypeToIcon(type)}
        <ScoreText
          style={{
            color: '#212121',
          }}>
          {score}
        </ScoreText>
      </ScoreBody>
    </ScoreWrapper>
  );
};
