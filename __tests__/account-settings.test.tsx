import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {useForm} from 'react-hook-form';
import {describe, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
jest.mock('react-native-toast-message', () => ({show: jest.fn()}));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({navigate: mockNavigate, goBack: jest.fn()}),
}));

import {AccountContext} from '../src/modules/Account/hooks/account';
import {
  AccountForm,
  PasswordForm,
} from '../src/modules/Account/components/Form';
import DefaultButton from '../src/components/DefaultButton';
import DefaultInput from '../src/components/DefaultInput';
import {ListRow, SwitchRow} from '../src/components/List';

// A real form behind the screen, as the provider would give it.
const WithAccount: React.FC<{
  children: React.ReactNode;
  values?: Record<string, unknown>;
}> = ({children, values = {}}) => {
  const {control} = useForm<any>({
    defaultValues: {
      username: 'student',
      email: 'student@codex.local',
      soundEffects: true,
      hapticFeedback: true,
      animations: false,
      newPassword: '',
      ...values,
    },
  });
  return (
    <AccountContext.Provider
      value={{
        profile: null,
        profileStatus: 'idle',
        loading: false,
        fetchProfile: async () => undefined,
        handleEditAccount: async () => true,
        toggleSwitch: async () => undefined,
        errors: {},
        control,
        isValid: true,
      }}>
      {children}
    </AccountContext.Provider>
  );
};

const render = (element: React.ReactElement) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree;
};

// Everything the screen shows, in order: switches, fields, rows, buttons.
const order = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAll(
      n =>
        n.type === SwitchRow ||
        n.type === DefaultInput ||
        n.type === ListRow ||
        n.type === DefaultButton,
    )
    .map(n => n.props.label ?? n.props.title);

describe('Configurações', () => {
  it('puts the three switches before anything else', () => {
    const tree = render(
      <WithAccount>
        <AccountForm />
      </WithAccount>,
    );
    expect(order(tree)).toEqual([
      'Efeitos sonoros',
      'Resposta tátil',
      'Animações',
      'Nome de usuário',
      'Email',
      'Trocar senha',
      'Salvar alterações',
    ]);
  });

  it('opens Trocar senha as its own screen', () => {
    const tree = render(
      <WithAccount>
        <AccountForm />
      </WithAccount>,
    );
    const row = tree.root
      .findAllByType(ListRow)
      .find(r => r.props.label === 'Trocar senha')!;
    act(() => row.props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith('AccountPassword');
  });
});

describe('Trocar senha', () => {
  const saveButton = (tree: renderer.ReactTestRenderer) =>
    tree.root.findByType(DefaultButton);

  it('keeps the save button off until a new password is typed', () => {
    const empty = render(
      <WithAccount>
        <PasswordForm />
      </WithAccount>,
    );
    expect(saveButton(empty).props.title).toBe('Salvar nova senha');
    expect(saveButton(empty).props.disabled).toBe(true);

    const typed = render(
      <WithAccount values={{newPassword: 'nova1234'}}>
        <PasswordForm />
      </WithAccount>,
    );
    expect(saveButton(typed).props.disabled).toBe(false);
  });
});
