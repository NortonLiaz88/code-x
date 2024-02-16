import React from 'react';
import {
  HintCard,
  HintCardText,
  HintList,
  HintsTitle,
  HintsWrapper,
} from './styles';
import {hintsColors} from '../../../../assets/constants';

interface Props {
  hints: string[];
  handleHint: (value: string) => void;
}

export const Hints: React.FC<Props> = ({hints, handleHint}: Props) => {
  return (
    <HintsWrapper>
      <HintsTitle>Select or speak your response</HintsTitle>
      <HintList>
        {hints?.map((hint, index) => (
          <HintCard color={hintsColors[index]} key={index}>
            <HintCardText onPress={() => handleHint(hint)}>{hint}</HintCardText>
          </HintCard>
        ))}
      </HintList>
    </HintsWrapper>
  );
};
