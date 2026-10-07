import React from 'react';
import BowIcon from '../../../../assets/vectors/activity/bow.svg';
import {MotivationWrapper, TextMotivation} from './styles';

export const Motivation: React.FC = () => {
  return (
    <MotivationWrapper>
      <BowIcon />
      <TextMotivation>
        "O sucesso não é final, o fracasso não é fatal: é a coragem de continuar
        que conta." — Winston Churchill
      </TextMotivation>
    </MotivationWrapper>
  );
};
