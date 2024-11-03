import React from 'react';
import {ScrollView} from 'react-native';
import {Calendar} from 'react-native-calendars';
import {useScheduleProvider} from '../../hooks/use-schedule';
import {heightPercentageToDP} from 'react-native-responsive-screen';
import {ScheduleHeader} from '../../components/Header';
import {Motivation} from '../../components/Motivation';
import {TimeSlotComponent} from '../../components/TimeSlot';

export const SchedulePage: React.FC = () => {
  const {loadDates, parsedData, timeSlot} = useScheduleProvider();

  React.useEffect(() => {
    const init = async () => {
      loadDates();
    };
    init();
  }, []);

  return (
    <ScrollView
      style={{
        padding: 16,
        height: heightPercentageToDP(100),
        backgroundColor: '#fff',
      }}>
      <ScheduleHeader title="Seu cronograma" hasEdit />
      <Calendar
        onDayPress={day => {
          console.log('selected day', day);
        }}
        style={{
          borderWidth: 0,
          borderColor: 'gray',
          height: 350,
          borderRadius: 16,
        }}
        theme={{
          backgroundColor: '#eeee',
          calendarBackground: '#eeee',
          textSectionTitleColor: '#b6c1cd',
          selectedDayBackgroundColor: '#18C6AB',
          selectedDayTextColor: '#ffffff',
          todayTextColor: '#2d4150',
          dayTextColor: '#2d4150',
          textDisabledColor: '#60B761',
        }}
        markedDates={parsedData}
      />
      <Motivation />
      <TimeSlotComponent activeSlot={timeSlot ?? undefined} />
    </ScrollView>
  );
};
