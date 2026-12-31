import {useNavigation} from '@react-navigation/native';

import {useStableCallback} from '../../../hooks/useStableCallback';
import {ProblemContext} from '../models';

/**
 * Opens "Relatar um problema" from the screen it is called on, with where
 * the student was. The screen is in the stack of Início and in the stack
 * of Conta, so Back returns to where they came from.
 */
export function useReportProblem(context: ProblemContext) {
  const {navigate} = useNavigation();
  return useStableCallback(() => navigate('ProblemReport', context));
}
