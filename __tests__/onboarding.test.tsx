import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import {describe, expect, it, jest} from '@jest/globals';

jest.mock('iconsax-react-native', () => new Proxy({}, {get: () => () => null}));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<object>('@react-navigation/native'),
  useNavigation: () => ({navigate: mockNavigate, goBack: jest.fn()}),
}));
let mockTestLogin = false;
jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  get TEST_LOGIN_AVAILABLE() {
    return mockTestLogin;
  },
  useAuthProvider: () => {
    const {useForm} = require('react-hook-form');
    return {
      loginAsTestUser: jest.fn(),
      loading: false,
      control: useForm().control,
      errors: {},
      onPressLogin: jest.fn(),
    };
  },
}));

import Onboarding from '../src/screens/Onboarding';
import Login from '../src/screens/Login';
import {StepProgress} from '../src/components/StepProgress';

const render = (element: React.ReactElement) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree;
};

const texts = (tree: renderer.ReactTestRenderer) =>
  Array.from(
    new Set(
      tree.root
        .findAllByType(Text)
        .map(n => n.props.children)
        .filter(c => typeof c === 'string'),
    ),
  );

const pressable = (tree: renderer.ReactTestRenderer, label: string) =>
  tree.root.findAll(
    n =>
      typeof n.props.onPress === 'function' &&
      (n.props.accessibilityLabel === label ||
        n.findAllByType(Text).some(c => c.props.children === label)),
  )[0];

describe('StepProgress', () => {
  it('says the step in words and fills one segment per step done', () => {
    const tree = render(
      <StepProgress step={2} total={5} onGoBack={jest.fn()} />,
    );
    expect(texts(tree)).toContain('Passo 2 de 5');
    const bar = tree.root.findAll(
      n => n.props.accessibilityRole === 'progressbar',
    )[0];
    expect(bar.props.accessibilityValue).toEqual({min: 0, max: 5, now: 2});
  });
});

describe('Onboarding', () => {
  it('has no test sign-in in a build without a test account', () => {
    mockTestLogin = false;
    const tree = render(<Onboarding />);
    expect(texts(tree)).not.toContain('Entrar como aluno de teste');
    expect(texts(tree)).toContain('Olá! Eu sou o Logi.');
  });

  it('shows the test sign-in, marked BETA, in dev and beta builds', () => {
    mockTestLogin = true;
    const tree = render(<Onboarding />);
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['BETA', 'Entrar como aluno de teste']),
    );
  });
});

describe('Login', () => {
  it('greets without an emoji and offers to create an account', () => {
    const tree = render(<Login />);
    expect(texts(tree)).toContain('Que bom te ver de novo');
    mockNavigate.mockClear();
    act(() => pressable(tree, 'Criar conta').props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith('SignUp');
  });
});
