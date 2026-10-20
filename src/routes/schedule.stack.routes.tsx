import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useStackOptions} from './useStackOptions';
import {Schedule} from '../screens/Schedule';
import {ScheduleForm} from '../screens/ScheduleForm';

// Definindo os tipos para o StackNavigator de Home
export type ScheduleStackParamList = {
  ScheduleHome: undefined;
  ScheduleEdit: undefined;
};

const ScheduleStack = createNativeStackNavigator<ScheduleStackParamList>();
// Define o StackNavigator para a tela Home
export function ScheduleStackScreen() {
  const screenOptions = useStackOptions();
  return (
    <ScheduleStack.Navigator screenOptions={screenOptions}>
      <ScheduleStack.Screen name="ScheduleHome" component={Schedule} />
      <ScheduleStack.Screen name="ScheduleEdit" component={ScheduleForm} />
    </ScheduleStack.Navigator>
  );
}
