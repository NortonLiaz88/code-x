import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {useForm} from 'react-hook-form';
import {describe, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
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
  email?: string;
}> = ({children, values = {}, email}) => {
  const {control} = useForm<any>({
    defaultValues: {
      username: 'student',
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
        profile: email ? ({email} as never) : null,
        profileStatus: 'idle',
        loading: false,
        fetchProfile: async () => undefined,
        refreshProfile: async () => undefined,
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
      'Trocar email',
      'Trocar senha',
      'Salvar alterações',
    ]);
  });

  // The email changes with a code, on its own screen.
  it('shows the email in a row, not in a field', () => {
    const tree = render(
      <WithAccount email="student@codex.local">
        <AccountForm />
      </WithAccount>,
    );
    const row = tree.root
      .findAllByType(ListRow)
      .find(r => r.props.label === 'Trocar email')!;

    expect(row.props.hint).toBe('Email atual: student@codex.local');
    expect(
      tree.root.findAllByType(DefaultInput).map(input => input.props.label),
    ).toEqual(['Nome de usuário']);
  });

  it('opens Trocar email as its own screen, with the email the code goes to', () => {
    const tree = render(
      <WithAccount email="student@codex.local">
        <AccountForm />
      </WithAccount>,
    );
    const row = tree.root
      .findAllByType(ListRow)
      .find(r => r.props.label === 'Trocar email')!;
    act(() => row.props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith('AccountEmail', {
      currentEmail: 'student@codex.local',
    });
  });

  it('shows the row before the profile loaded, with no email under it', () => {
    const tree = render(
      <WithAccount>
        <AccountForm />
      </WithAccount>,
    );
    const row = tree.root
      .findAllByType(ListRow)
      .find(r => r.props.label === 'Trocar email')!;

    expect(row.props.hint).toBeUndefined();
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
