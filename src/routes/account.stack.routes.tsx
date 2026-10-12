import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {Account} from '../screens/Account';
import {AccountForm} from '../screens/AccountForm';
import PrivacyPolicy from '../screens/PrivacyPolicy';

// Definindo os tipos para o StackNavigator de Home
export type AccountStackParamList = {
  AccountHome: undefined;
  AccountEdit: undefined;
  PrivacyPolicy: undefined;
};

const AccountStack = createNativeStackNavigator<AccountStackParamList>();
// Define o StackNavigator para a tela Home
export function AccountStackScreen() {
  return (
    <AccountStack.Navigator screenOptions={{headerShown: false}}>
      <AccountStack.Screen name="AccountHome" component={Account} />
      <AccountStack.Screen name="AccountEdit" component={AccountForm} />
      <AccountStack.Screen name="PrivacyPolicy" component={PrivacyPolicy} />
    </AccountStack.Navigator>
  );
}
