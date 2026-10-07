import {createNativeStackNavigator} from '@react-navigation/native-stack';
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
  return (
    <ScheduleStack.Navigator screenOptions={{headerShown: false}}>
      <ScheduleStack.Screen name="ScheduleHome" component={Schedule} />
      <ScheduleStack.Screen name="ScheduleEdit" component={ScheduleForm} />
    </ScheduleStack.Navigator>
  );
  x;
}
