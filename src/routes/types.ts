import type {AccountStackParamList} from './account.stack.routes';
import type {AppTabParamList} from './app.routes';
import type {StackParamList} from './auth.routes';
import type {ChatStackParamList} from './chat.stack.routes';
import type {HomeStackParamList} from './home.stack.routes';
import type {ScheduleStackParamList} from './schedule.stack.routes';

// Every screen name, so useNavigation() can navigate to any of them by name.
declare global {
  namespace ReactNavigation {
    interface RootParamList
      extends StackParamList,
        AppTabParamList,
        HomeStackParamList,
        ChatStackParamList,
        AccountStackParamList,
        ScheduleStackParamList {}
  }
}
