import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useStackOptions} from './useStackOptions';
import {readTitleOnOpen} from '../hooks/useScreenTitle';
import ProblemReport from '../screens/ProblemReport';
import {ProblemContext} from '../modules/ProblemReport/models';
import Home from '../screens/Home';
import Courses from '../screens/Courses';
import {Activity} from '../models/course';
import MultipleChoice from '../screens/MultipleChoice';
import CodeCompletion from '../screens/CodeCompletion';
import CodeOrdering from '../screens/CodeOrdering';
import Explanation from '../screens/Explanation';
import LessonUnavailable from '../screens/LessonUnavailable';
import Result from '../screens/Result';
import {AnswerResult} from '../modules/Activity/models/lesson';

// The learning path, changing course, one screen per kind of lesson, and
// the result.
export type HomeStackParamList = {
  Home: undefined;
  Courses: undefined;
  CodeCompletionExercise: {activity: Activity};
  MultipleChoiceExercise: {activity: Activity};
  CodeOrderingExercise: {activity: Activity};
  Explanation: {activity: Activity};
  /** A kind of lesson this version of the app doesn't know. */
  LessonUnavailable: {activity: Activity};
  Finish: {activity: AnswerResult};
  /** "Relatar um problema", from a lesson or a screen that didn't load. */
  ProblemReport: ProblemContext | undefined;
};

const HomeStack = createNativeStackNavigator<HomeStackParamList>();

export function HomeStackScreen() {
  const screenOptions = useStackOptions();
  return (
    <HomeStack.Navigator
      screenOptions={screenOptions}
      screenListeners={readTitleOnOpen}>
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
      <HomeStack.Screen name="CodeOrderingExercise" component={CodeOrdering} />
      <HomeStack.Screen name="Explanation" component={Explanation} />
      <HomeStack.Screen
        name="LessonUnavailable"
        component={LessonUnavailable}
      />
      <HomeStack.Screen name="Finish" component={Result} />
      <HomeStack.Screen name="ProblemReport" component={ProblemReport} />
    </HomeStack.Navigator>
  );
}
