import React from 'react';
import {
  IndicatorWrapper,
  RolePlayMessage,
  RolePlayText,
  RolePlayWrapper,
} from './styles';
import {RolePlay} from '../../../../enums/role-play-enum';

interface Props {
  status: RolePlay;
}

export const RolePlayCompoment: React.FC<Props> = ({status}) => {
  return (
    <RolePlayWrapper>
      <IndicatorWrapper>
        <RolePlayText>
          Role play {status === RolePlay.STARTED ? 'started' : 'ended'}
        </RolePlayText>
      </IndicatorWrapper>
      {status === RolePlay.ENDED && (
        <RolePlayMessage>
          Role play completed. well done! We are computing your feedback.
        </RolePlayMessage>
      )}
    </RolePlayWrapper>
  );
};
