/* eslint-disable react-native/no-inline-styles */
import React, {useEffect, useState} from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import {DayOfWeek} from '../../enums';
import theme from '../../styles/theme';

export const Days = DayOfWeek;
export type Days = DayOfWeek;

export enum DaysLabel {
  MONDAY = 'S',
  TUESDAY = 'T',
  WEDNESDAY = 'Q',
  THURSDAY = 'Q',
  FRIDAY = 'S',
  SATURDAY = 'S',
  SUNDAY = 'D',
}

export interface SelectedDay {
  key: Days;
  label: DaysLabel;
}

const days: SelectedDay[] = [
  {key: Days.MONDAY, label: DaysLabel.MONDAY},
  {key: Days.TUESDAY, label: DaysLabel.TUESDAY},
  {key: Days.WEDNESDAY, label: DaysLabel.WEDNESDAY},
  {key: Days.THURSDAY, label: DaysLabel.THURSDAY},
  {key: Days.FRIDAY, label: DaysLabel.FRIDAY},
  {key: Days.SATURDAY, label: DaysLabel.SATURDAY},
  {key: Days.SUNDAY, label: DaysLabel.SUNDAY},
];
interface DayPickerProps {
  selectAllDays: boolean;
  previousDays?: SelectedDay[];
  onDaysChange?: (days: Days[]) => void;
}

export const DayPicker = ({
  selectAllDays,
  previousDays,
  onDaysChange,
}: DayPickerProps) => {
  const [selectedDays, setSelectedDays] = useState<Days[]>([]);

  const toggleDay = (day: Days) => {
    if (selectedDays.includes(day)) {
      setSelectedDays(selectedDays.filter(d => d !== day));
      onDaysChange && onDaysChange(selectedDays.filter(d => d !== day));
    } else {
      setSelectedDays([...selectedDays, day]);
      onDaysChange && onDaysChange([...selectedDays, day]);
    }
  };

  useEffect(() => {
    if (selectAllDays) {
      setSelectedDays(days.map(ele => ele.key));
    }

    if (previousDays) {
      console.log('previousDays', previousDays);
      setSelectedDays(previousDays?.map(ele => ele?.key));
    }

    return () => {
      setSelectedDays([]);
    };
  }, [previousDays, selectAllDays]);

  return (
    <View style={styles.container}>
      {days.map(day => (
        <TouchableOpacity
          key={day.key}
          style={[
            styles.day,
            {
              backgroundColor: selectedDays.includes(day.key)
                ? theme.colors.primary
                : 'white',
            },
            {
              borderWidth: 2,
              borderColor: selectedDays.includes(day.key)
                ? 'white'
                : theme.colors.primary,
            },
          ]}
          onPress={() => toggleDay(day.key)}>
          <Text
            style={[
              styles.text,
              {
                color: selectedDays.includes(day.key)
                  ? 'white'
                  : theme.colors.primary,
              },
            ]}>
            {day.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    padding: 10,
  },
  day: {
    borderRadius: 40,
    padding: 10,
    margin: 4,
    width: 45,
    height: 45,
    alignItems: 'center',
  },
  text: {
    color: 'white',
    fontWeight: 'bold',
  },
});

export default DayPicker;
