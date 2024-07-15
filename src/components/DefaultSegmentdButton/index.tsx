import * as React from 'react';
import {SegmentedButtons} from 'react-native-paper';

interface ISegmentedButton {
  value: string;
  label: string;
}

interface ISegmentedButtonProps {
  value: string;
  onValueChange: (value: string) => void;
  buttons: ISegmentedButton[];
}

export const DefaultSegmentedButton: React.FC<ISegmentedButtonProps> = ({
  buttons,
  onValueChange,
  value,
}) => {
  return (
    <SegmentedButtons
      value={value}
      onValueChange={onValueChange}
      buttons={[...buttons]}
    />
  );
};
