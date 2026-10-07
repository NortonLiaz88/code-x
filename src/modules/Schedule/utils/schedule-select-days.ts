// Parser function to convert an array of selected day strings to an object
export const parseSelectedDaysToObject = (
  selectedDays: string[],
  days: {key: string; label: string}[],
) => {
  return days.reduce((acc, day) => {
    if (selectedDays.includes(day.key)) {
      acc[day.key] = day.label;
    }
    return acc;
  }, {} as Record<string, string>);
};

// // Example usage
// const dates = ['2024-11-01', '2024-11-02'];
// const markedDates = parseDatesToMarkedDates(dates);

// const selectedDaysArray = ['MONDAY', 'WEDNESDAY', 'FRIDAY'];
// const days = [
//   {key: 'MONDAY', label: 'Monday'},
//   {key: 'TUESDAY', label: 'Tuesday'},
//   {key: 'WEDNESDAY', label: 'Wednesday'},
//   {key: 'THURSDAY', label: 'Thursday'},
//   {key: 'FRIDAY', label: 'Friday'},
//   {key: 'SATURDAY', label: 'Saturday'},
//   {key: 'SUNDAY', label: 'Sunday'},
// ];
// const selectedDaysObject = parseSelectedDaysToObject(selectedDaysArray, days);
