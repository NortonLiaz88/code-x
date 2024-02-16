import React from 'react';
import {ActionBarWrapper} from './styles';
import {IconButton} from '../../../../components/IconButton';
import {AudioButton} from '../AudioButton';

interface Props {
  opennedHints: boolean;
  loading?: boolean;
  disabled?: boolean;
  handleShowInputBar: () => void;
  handleShowHints: () => void;
  handleCloseHints: () => void;
}

export const ActionBar: React.FC<Props> = ({
  opennedHints,
  loading,
  disabled,
  handleShowInputBar,
  handleShowHints,
  handleCloseHints,
}: Props) => {
  return (
    <ActionBarWrapper>
      <IconButton
        disabled={loading || disabled}
        style={{opacity: disabled ? 0.6 : 1}}
        onPress={handleShowInputBar}
        name={'keyboard'}
      />
      <AudioButton disabled={disabled} />
      <IconButton
        disabled={loading || disabled}
        style={{opacity: disabled ? 0.6 : 1}}
        loading={loading}
        name={opennedHints ? 'close' : 'lightbulb-outline'}
        onPress={opennedHints ? handleCloseHints : handleShowHints}
      />
    </ActionBarWrapper>
  );
};
