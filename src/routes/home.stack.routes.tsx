import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useStackOptions} from './useStackOptions';
import Home from '../screens/Home';
import {Activity} from '../models/course';
import {MultipleChoiceWrapper} from '../screens/MultipleChoice';
import {FinishActivity} from '../modules/FinishActivity/pages';
import {CodeCompletionChoiceWrapper} from '../screens/CodeCompletionChoice';

// Definindo os tipos para o StackNavigator de Home
export type HomeStackParamList = {
  Home: undefined;
  CodeCompletionExercise: {activity: Activity};
  MultipleChoiceExercise: {activity: Activity};
  CodeOrderingExercise: {activity: Activity};
  Finish: {activity: any};
};

const HomeStack = createNativeStackNavigator<HomeStackParamList>();
// Define o StackNavigator para a tela Home
export function HomeStackScreen() {
  const screenOptions = useStackOptions();
  return (
    <HomeStack.Navigator screenOptions={screenOptions}>
      <HomeStack.Screen name="Home" component={Home} />
      <HomeStack.Screen
        name="CodeCompletionExercise"
        component={CodeCompletionChoiceWrapper}
      />
      <HomeStack.Screen
        name="MultipleChoiceExercise"
        component={MultipleChoiceWrapper}
      />
      <HomeStack.Screen
        name="CodeOrderingExercise"
        component={CodeCompletionChoiceWrapper}
      />
      <HomeStack.Screen name="Finish" component={FinishActivity} />
    </HomeStack.Navigator>
  );
}
