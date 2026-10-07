/* eslint-disable react-native/no-inline-styles */
import React, {useEffect} from 'react';
import {SelectButton, SelectText, SelectWrapper} from './styles';

interface Props {
  onSelect: (value: any) => void;
  items: {value: string; label: string}[];
  multiple?: boolean;
  stepValue?: any;
  currentValue?: any;
  setCurrentValue?: (value: any) => void;
}

export default function Select({
  items,
  multiple,
  stepValue,
  onSelect,
  currentValue,
  setCurrentValue,
}: Props) {
  const [currentValues, setCurrentValues] = React.useState([]);

  useEffect(() => {
    if (stepValue) {
      console.log('Step Value ==>', stepValue);

      if (multiple) {
        setCurrentValues(oldValue => [...oldValue, stepValue]);
      } else {
        setCurrentValue && setCurrentValue(stepValue);
      }
    }
  }, [multiple, setCurrentValue, stepValue]);

  const handlePress = (value: any) => {
    onSelect(value);
    if (multiple) {
      console.log(value);
      if (currentValues?.find(item => item === value)!!) {
        const updatedArray = currentValues.filter(select => select !== value);
        setCurrentValues(updatedArray);
      } else {
        setCurrentValues(oldValue => [...oldValue, value]);
      }
    } else {
      setCurrentValue && setCurrentValue(value);
    }
  };

  const handleIsActive = (item: any) => {
    if (multiple) {
      if (currentValues.length > 0) {
        console.log('CURRENT VALUES', currentValues);
        return currentValues?.find(value => value === item)!!;
      } else {
        return false;
      }
    } else {
      return item === currentValue;
    }
  };

  return (
    <SelectWrapper
      contentContainerStyle={{
        rowGap: 16,
      }}>
      {items.map(ele => (
        <SelectButton
          key={ele.value}
          active={handleIsActive(ele.value)}
          onPress={() => handlePress(ele.value)}>
          <SelectText>{ele.label}</SelectText>
        </SelectButton>
      ))}
    </SelectWrapper>
  );
}
