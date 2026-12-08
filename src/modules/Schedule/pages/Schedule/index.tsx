import React from 'react';
import {ScrollView, StyleSheet} from 'react-native';
import {Calendar} from 'react-native-calendars';
import {useScheduleProvider} from '../../hooks/use-schedule';
import {heightPercentageToDP} from 'react-native-responsive-screen';
import {ScheduleHeader} from '../../components/Header';
import {Motivation} from '../../components/Motivation';
import {TimeSlotComponent} from '../../components/TimeSlot';
import theme from '../../../../styles/theme';

export const SchedulePage: React.FC = () => {
  const {loadDates, parsedData, timeSlot} = useScheduleProvider();

  React.useEffect(() => {
    const init = async () => {
      loadDates();
    };
    init();
  }, [loadDates]);

  return (
    <ScrollView style={styles.screen}>
      <ScheduleHeader title="Seu cronograma" hasEdit />
      <Calendar
        onDayPress={day => {
          console.log('selected day', day);
        }}
        style={styles.calendar}
        theme={{
          backgroundColor: '#eeee',
          calendarBackground: '#eeee',
          textSectionTitleColor: '#b6c1cd',
          selectedDayBackgroundColor: '#18C6AB',
          selectedDayTextColor: '#ffffff',
          todayTextColor: '#2d4150',
          dayTextColor: '#2d4150',
          textDisabledColor: theme.colors.primary,
        }}
        markedDates={parsedData}
      />
      <Motivation />
      <TimeSlotComponent activeSlot={timeSlot ?? undefined} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: {
    padding: 16,
    height: heightPercentageToDP(100),
    backgroundColor: '#fff',
  },
  calendar: {
    borderWidth: 0,
    borderColor: 'gray',
    height: 350,
    borderRadius: 16,
  },
});
