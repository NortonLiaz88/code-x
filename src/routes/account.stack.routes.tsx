import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useStackOptions} from './useStackOptions';
import {readTitleOnOpen} from '../hooks/useScreenTitle';
import ProblemReport from '../screens/ProblemReport';
import {ProblemContext} from '../modules/ProblemReport/models';
import {Account} from '../screens/Account';
import {AccountForm} from '../screens/AccountForm';
import {AccountEmail} from '../screens/AccountEmail';
import {AccountPassword} from '../screens/AccountPassword';
import PrivacyPolicy from '../screens/PrivacyPolicy';

// Definindo os tipos para o StackNavigator de Home
export type AccountStackParamList = {
  AccountHome: undefined;
  AccountEdit: undefined;
  AccountPassword: undefined;
  // The email the account has now, to say where the code goes.
  AccountEmail: {currentEmail?: string} | undefined;
  PrivacyPolicy: undefined;
  /** "Relatar um problema"; also in the stack of Início. */
  ProblemReport: ProblemContext | undefined;
};

const AccountStack = createNativeStackNavigator<AccountStackParamList>();
// Define o StackNavigator para a tela Home
export function AccountStackScreen() {
  const screenOptions = useStackOptions();
  return (
    <AccountStack.Navigator
      screenOptions={screenOptions}
      screenListeners={readTitleOnOpen}>
      <AccountStack.Screen name="AccountHome" component={Account} />
      <AccountStack.Screen name="AccountEdit" component={AccountForm} />
      <AccountStack.Screen name="AccountPassword" component={AccountPassword} />
      <AccountStack.Screen name="AccountEmail" component={AccountEmail} />
      <AccountStack.Screen name="PrivacyPolicy" component={PrivacyPolicy} />
      <AccountStack.Screen name="ProblemReport" component={ProblemReport} />
    </AccountStack.Navigator>
  );
}
