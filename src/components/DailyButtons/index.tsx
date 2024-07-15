/* eslint-disable react-native/no-inline-styles */
import React, {useEffect, useState} from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';

const days = [
  {key: 'MONDAY', label: 'S'},
  {key: 'TUESDAY', label: 'T'},
  {key: 'WEDNESDAY', label: 'Q'},
  {key: 'THURSDAY', label: 'Q'},
  {key: 'FRIDAY', label: 'S'},
  {key: 'SATURDAY', label: 'S'},
  {key: 'SUNDAY', label: 'D'},
];

interface DayPickerProps {
  selectAllDays: boolean;
}

export const DayPicker = ({selectAllDays}: DayPickerProps) => {
  const [selectedDays, setSelectedDays] = useState([]);

  const toggleDay = day => {
    if (selectedDays.includes(day)) {
      setSelectedDays(selectedDays.filter(d => d !== day));
    } else {
      setSelectedDays([...selectedDays, day]);
    }
  };

  useEffect(() => {
    if (selectAllDays) {
      setSelectedDays(days.map(ele => ele.key));
    }

    return () => {
      setSelectedDays([]);
    };
  }, [selectAllDays]);

  return (
    <View style={styles.container}>
      {days.map((day, index) => (
        <TouchableOpacity
          key={day.key}
          style={[
            styles.day,
            {
              backgroundColor: selectedDays.includes(day.key)
                ? '#60B761'
                : 'white',
            },
            {
              borderWidth: 2,
              borderColor: selectedDays.includes(day.key) ? 'white' : '#60B761',
            },
          ]}
          onPress={() => toggleDay(day.key)}>
          <Text
            style={[
              styles.text,
              {
                color: selectedDays.includes(day.key) ? 'white' : '#60B761',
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
