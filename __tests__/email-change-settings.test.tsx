import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {View} from 'react-native';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {afterEach, describe, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('react-native-vector-icons/Feather', () => 'FeatherIcon');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => ({
  __esModule: true,
  default: 'PaperIcon',
}));
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (value: number) => value,
}));
jest.mock('react-native-responsive-screen', () => ({}));
jest.mock('react-native-uuid', () => ({v4: () => 'id'}));
jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  useAuthProvider: () => ({logout: () => {}}),
}));

import api from '../src/services/api';
import DefaultInput from '../src/components/DefaultInput';
import {ListRow} from '../src/components/List';
import {HomeProvider} from '../src/modules/Home/hooks/use-home';
import {AccountStackScreen} from '../src/routes/account.stack.routes';
import {AccountForm} from '../src/screens/AccountForm';

type Tree = renderer.ReactTestRenderer;

const profile = (email: string) => ({
  data: {username: 'maria', email, userPreference: {}},
});

const Stack = createNativeStackNavigator();
const navigation = createNavigationContainerRef<any>();
const Elsewhere = () => <View />;

const openSettings = async () => {
  let tree!: Tree;
  await act(async () => {
    tree = renderer.create(
      <NavigationContainer ref={navigation}>
        <Stack.Navigator>
          <Stack.Screen name="AccountEdit" component={AccountForm} />
          <Stack.Screen name="AccountEmail" component={Elsewhere} />
        </Stack.Navigator>
      </NavigationContainer>,
    );
  });
  return tree;
};
const emailRow = (tree: Tree) =>
  tree.root
    .findAllByType(ListRow)
    .find(row => row.props.label === 'Trocar email')!;
const username = (tree: Tree) =>
  tree.root
    .findAllByType(DefaultInput)
    .find(input => input.props.label === 'Nome de usuário')!;

afterEach(() => {
  jest.restoreAllMocks();
});

// Configurações stays open under Trocar email, with its own copy of the
// profile and maybe a name half typed.
describe('Configurações, coming back from Trocar email', () => {
  it('shows the new email and keeps the name that was being typed', async () => {
    const get = jest
      .spyOn(api, 'get')
      .mockResolvedValue(profile('maria@example.com'));
    const tree = await openSettings();
    expect(emailRow(tree).props.hint).toBe('Email atual: maria@example.com');
    await act(async () => username(tree).props.onChangeText('maria.e'));

    await act(async () => emailRow(tree).props.onPress());
    expect(navigation.getCurrentRoute()).toMatchObject({
      name: 'AccountEmail',
      params: {currentEmail: 'maria@example.com'},
    });
    get.mockResolvedValue(profile('maria.nova@example.com'));
    await act(async () => navigation.goBack());

    expect(emailRow(tree).props.hint).toBe(
      'Email atual: maria.nova@example.com',
    );
    expect(username(tree).props.value).toBe('maria.e');
    act(() => tree.unmount());
  });

  it('keeps the email it had when it can not load the profile again', async () => {
    const get = jest
      .spyOn(api, 'get')
      .mockResolvedValue(profile('maria@example.com'));
    const tree = await openSettings();

    await act(async () => emailRow(tree).props.onPress());
    get.mockRejectedValue(new Error('down'));
    await act(async () => navigation.goBack());

    expect(emailRow(tree).props.hint).toBe('Email atual: maria@example.com');
    act(() => tree.unmount());
  });

  it('never sends the email with the form', async () => {
    jest.spyOn(api, 'get').mockResolvedValue(profile('maria@example.com'));
    const patch = jest.spyOn(api, 'patch').mockResolvedValue({data: {}});
    // Saving goes back, and this stack has nowhere to go back to.
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const tree = await openSettings();
    await act(async () => username(tree).props.onChangeText('maria.e'));

    await act(async () => {
      await tree.root
        .findAll(node => node.props.title === 'Salvar alterações')[0]!
        .props.onPress();
    });

    expect(patch).toHaveBeenCalledTimes(1);
    expect(patch.mock.calls[0]![1]).not.toHaveProperty('email');
    expect(patch.mock.calls[0]![1]).toMatchObject({username: 'maria.e'});
    act(() => tree.unmount());
  });
});

describe('the Conta stack', () => {
  it('has Trocar email as a screen, reached from Configurações', async () => {
    jest.spyOn(api, 'get').mockImplementation((async (url: string) => {
      if (url === '/profile/me') {
        return profile('maria@example.com');
      }
      if (url === '/profile/me/email-change') {
        return {data: {pending: null}};
      }
      throw new Error('down');
    }) as never);
    let tree!: Tree;
    await act(async () => {
      tree = renderer.create(
        <HomeProvider>
          <NavigationContainer ref={navigation}>
            <AccountStackScreen />
          </NavigationContainer>
        </HomeProvider>,
      );
    });
    await act(async () => navigation.navigate('AccountEdit'));

    await act(async () => emailRow(tree).props.onPress());

    expect(navigation.getCurrentRoute()?.name).toBe('AccountEmail');
    expect(
      tree.root.findAll(
        node =>
          (node.type as unknown) === 'Text' &&
          node.props.children === 'Passo 1 de 2: novo email',
      ),
    ).toHaveLength(1);
    act(() => tree.unmount());
  });
});
