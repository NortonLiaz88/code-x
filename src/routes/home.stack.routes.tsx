import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useStackOptions} from './useStackOptions';
import Home from '../screens/Home';
import Courses from '../screens/Courses';
import {Activity} from '../models/course';
import MultipleChoice from '../screens/MultipleChoice';
import CodeCompletion from '../screens/CodeCompletion';
import LessonUnavailable from '../screens/LessonUnavailable';
import {FinishActivity} from '../modules/FinishActivity/pages';
import {AnswerResult} from '../modules/Activity/models/lesson';

// The learning path, changing course, one screen per kind of lesson, and
// the result.
export type HomeStackParamList = {
  Home: undefined;
  Courses: undefined;
  CodeCompletionExercise: {activity: Activity};
  MultipleChoiceExercise: {activity: Activity};
  CodeOrderingExercise: {activity: Activity};
  Finish: {activity: AnswerResult};
};

const HomeStack = createNativeStackNavigator<HomeStackParamList>();

export function HomeStackScreen() {
  const screenOptions = useStackOptions();
  return (
    <HomeStack.Navigator screenOptions={screenOptions}>
      <HomeStack.Screen name="Home" component={Home} />
      <HomeStack.Screen name="Courses" component={Courses} />
      <HomeStack.Screen
        name="CodeCompletionExercise"
        component={CodeCompletion}
      />
      <HomeStack.Screen
        name="MultipleChoiceExercise"
        component={MultipleChoice}
      />
      {/* Code ordering is issue #128: until then it says so in words. */}
      <HomeStack.Screen
        name="CodeOrderingExercise"
        component={LessonUnavailable}
      />
      <HomeStack.Screen name="Finish" component={FinishActivity} />
    </HomeStack.Navigator>
  );
}
