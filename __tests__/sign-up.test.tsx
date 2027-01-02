import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AxiosError, AxiosHeaders} from 'axios';
import {beforeEach, describe, expect, it, jest} from '@jest/globals';

import api from '../src/services/api';
import {BaseFormError} from '../src/models/base-form-error';
import {ConnectionError} from '../src/models/connection-error';
import {
  firstStepWithError,
  SignUpForm,
  signUpSchema,
  STEPS,
  toRegisterBody,
} from '../src/modules/SignUp/steps';
import {signUpService} from '../src/modules/SignUp/service/sign-up-service';
import {useSignUp} from '../src/modules/SignUp/hooks/use-sign-up';

jest.mock('../src/modules/Privacy/service/privacy-service', () => ({
  fetchPrivacyPolicy: async () => ({version: '2026-10-12', sections: []}),
}));
const V = '2026-10-12';
const mockSignInWith = jest.fn(async () => true);
jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  useAuthProvider: () => ({signInWith: mockSignInWith}),
}));

const complete: SignUpForm = {
  username: 'ana.souza',
  email: ' ana@example.com ',
  phoneNumber: '',
  password: 'segredo1',
  adult: true,
  privacyAccepted: true,
  programmingLanguage: 'Python',
  knowledge: 'NOVICE',
  interests: ['LOOPS', 'VARIABLES'],
  motivation: '  Quero mudar de área. ',
};

const httpError = (status: number | undefined, data?: object) => {
  const config = {headers: new AxiosHeaders()};
  return new AxiosError(
    'failed',
    status ? AxiosError.ERR_BAD_REQUEST : AxiosError.ERR_NETWORK,
    config,
    undefined,
    status ? {status, statusText: '', data, headers: {}, config} : undefined,
  );
};

describe('sign-up steps', () => {
  it('asks the five RF-16 steps in order', () => {
    expect(STEPS.map(step => step.fields)).toEqual([
      [
        'username',
        'email',
        'phoneNumber',
        'password',
        'adult',
        'privacyAccepted',
      ],
      ['programmingLanguage'],
      ['knowledge'],
      ['interests'],
      ['motivation'],
    ]);
  });

  it('sends API enum values and leaves out empty optional fields', () => {
    expect(toRegisterBody({...complete, motivation: ' '}, V)).toEqual({
      username: 'ana.souza',
      email: 'ana@example.com',
      password: 'segredo1',
      privacyPolicyVersion: V,
      profile: {
        programmingLanguage: 'Python',
        knowledge: 'NOVICE',
        interests: ['LOOPS', 'VARIABLES'],
      },
    });
    expect(
      toRegisterBody({...complete, phoneNumber: '+5592999990000'}, V),
    ).toMatchObject({
      phoneNumber: '+5592999990000',
      profile: {motivation: 'Quero mudar de área.'},
    });
  });

  it('checks the password like the API: 6 characters and a number', async () => {
    await expect(
      signUpSchema.validateAt('password', {...complete, password: 'segredo'}),
    ).rejects.toThrow('A senha deve ter pelo menos um número.');
    await expect(
      signUpSchema.validateAt('password', {...complete, password: 'abc1'}),
    ).rejects.toThrow('A senha deve ter pelo menos 6 caracteres.');
    await expect(signUpSchema.validate(complete)).resolves.toBeTruthy();
  });

  it('needs consent to the privacy policy', async () => {
    await expect(
      signUpSchema.validateAt('privacyAccepted', {
        ...complete,
        privacyAccepted: false,
      }),
    ).rejects.toThrow('Para criar a conta, aceite a política de privacidade.');
    expect(
      firstStepWithError([{field: 'privacyPolicyVersion', message: 'x'}]),
    ).toBe(0);
  });

  it('is for adults, who say so apart from the consent', async () => {
    await expect(
      signUpSchema.validateAt('adult', {...complete, adult: false}),
    ).rejects.toThrow('O CodeXLogi é para quem tem 18 anos ou mais.');
    expect(JSON.stringify(toRegisterBody(complete, '1'))).not.toContain(
      'adult',
    );
  });

  it('accepts an empty phone number but not a malformed one', async () => {
    await expect(
      signUpSchema.validateAt('phoneNumber', {...complete, phoneNumber: ''}),
    ).resolves.toBe('');
    await expect(
      signUpSchema.validateAt('phoneNumber', {...complete, phoneNumber: '12'}),
    ).rejects.toThrow('Use só números, de 8 a 15 dígitos.');
  });

  it('finds the first step holding a server error', () => {
    expect(
      firstStepWithError([
        {field: 'profile.interests', message: 'x'},
        {field: 'email', message: 'y'},
      ]),
    ).toBe(0);
    expect(
      firstStepWithError([{field: 'profile.knowledge', message: 'x'}]),
    ).toBe(2);
    expect(firstStepWithError([{field: 'schedule', message: 'x'}])).toBe(-1);
  });
});

describe('signUpService', () => {
  const post = jest.spyOn(api, 'post');

  beforeEach(() => {
    post.mockReset();
  });

  it('posts the register body', async () => {
    post.mockResolvedValue({data: {id: 1}});
    await signUpService(complete, V);
    expect(post).toHaveBeenCalledWith(
      '/auth/register',
      toRegisterBody(complete, V),
    );
  });

  it('turns a 409 into field errors named like the form', async () => {
    post.mockRejectedValue(
      httpError(409, {
        fields: [{field: 'email', message: 'Este email já está em uso.'}],
      }),
    );
    const err = await signUpService(complete, V).catch(e => e);
    expect(err).toBeInstanceOf(BaseFormError);
    expect(err.code).toBe(409);
    expect(err.fields).toEqual([
      {field: 'email', message: 'Este email já está em uso.'},
    ]);
  });

  it('strips the profile prefix from 400 field errors', async () => {
    post.mockRejectedValue(
      httpError(400, {
        fields: [
          {field: 'profile.knowledge', message: 'Escolha uma das opções.'},
        ],
      }),
    );
    const err = await signUpService(complete, V).catch(e => e);
    expect(err.fields).toEqual([
      {field: 'knowledge', message: 'Escolha uma das opções.'},
    ]);
  });

  it('reports a missing server as a connection error', async () => {
    post.mockRejectedValue(httpError(undefined));
    await expect(signUpService(complete, V)).rejects.toBeInstanceOf(
      ConnectionError,
    );
  });
});

describe('useSignUp', () => {
  const post = jest.spyOn(api, 'post');
  let flow: ReturnType<typeof useSignUp>;

  const Probe = () => {
    flow = useSignUp();
    return null;
  };

  const fill = (values: Partial<SignUpForm>) =>
    Object.entries(values).forEach(([key, value]) =>
      flow.form.setValue(key as keyof SignUpForm, value as never),
    );

  const pressContinue = () =>
    act(async () => {
      await flow.next();
    });

  beforeEach(async () => {
    post.mockReset();
    mockSignInWith.mockClear();
    await act(async () => {
      renderer.create(<Probe />);
    });
  });

  it('stays on a step until its answers are valid', async () => {
    await pressContinue();
    expect(flow.stepIndex).toBe(0);
    expect(flow.form.getFieldState('email').error?.message).toBe(
      'Esse campo é obrigatório.',
    );
    expect(mockSignInWith).not.toHaveBeenCalled();
  });

  it('creates the account on the last step and signs in', async () => {
    post.mockResolvedValue({data: {id: 7}});
    fill(complete);
    for (let i = 0; i < STEPS.length; i++) {
      expect(flow.stepIndex).toBe(i);
      expect(flow.progress).toBeCloseTo((i + 1) / STEPS.length);
      await pressContinue();
    }
    expect(post).toHaveBeenCalledWith(
      '/auth/register',
      toRegisterBody(complete, V),
    );
    expect(mockSignInWith).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'segredo1',
    });
  });

  it('goes back to the account step to show a taken email', async () => {
    post.mockRejectedValue(
      httpError(409, {
        fields: [{field: 'email', message: 'Este email já está em uso.'}],
      }),
    );
    fill(complete);
    for (let i = 0; i < STEPS.length; i++) {
      await pressContinue();
    }
    expect(flow.stepIndex).toBe(0);
    expect(flow.form.getFieldState('email').error?.message).toBe(
      'Este email já está em uso.',
    );
    expect(mockSignInWith).not.toHaveBeenCalled();
  });

  it('steps back one question, and not past the first', async () => {
    fill(complete);
    await pressContinue();
    expect(flow.stepIndex).toBe(1);
    let moved = false;
    act(() => {
      moved = flow.back();
    });
    expect(moved).toBe(true);
    expect(flow.stepIndex).toBe(0);
    act(() => {
      moved = flow.back();
    });
    expect(moved).toBe(false);
  });
});
