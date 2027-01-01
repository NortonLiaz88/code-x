import {AxiosError, AxiosHeaders} from 'axios';
import {getStateFromPath} from '@react-navigation/native';
import {beforeEach, describe, expect, it, jest} from '@jest/globals';

import api from '../src/services/api';
import {BaseFormError} from '../src/models/base-form-error';
import {ConnectionError} from '../src/models/connection-error';
import {linking} from '../src/routes/linking';
import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../src/modules/PasswordReset/forms';
import {
  ExpiredResetLink,
  requestPasswordReset,
  resetPassword,
} from '../src/modules/PasswordReset/service/password-reset-service';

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

describe('reset link', () => {
  it('opens the new-password screen with the token from the email', () => {
    const state = getStateFromPath(
      'reset-password?token=abc123',
      linking.config,
    );
    expect(state?.routes.at(-1)).toMatchObject({
      name: 'ResetPassword',
      params: {token: 'abc123'},
    });
    expect(linking.prefixes).toContain('codex://');
  });
});

describe('password reset forms', () => {
  it('needs a valid email', async () => {
    await expect(forgotPasswordSchema.validate({email: 'ana'})).rejects.toThrow(
      'Email inválido.',
    );
    await expect(
      forgotPasswordSchema.validate({email: ' ana@example.com '}),
    ).resolves.toBeTruthy();
  });

  it('uses the login password rule and checks the repeat', async () => {
    await expect(
      resetPasswordSchema.validateAt('password', {
        password: 'segredo',
        confirmation: 'segredo',
      }),
    ).rejects.toThrow('A senha deve ter pelo menos um número.');
    await expect(
      resetPasswordSchema.validate({
        password: 'segredo1',
        confirmation: 'segredo2',
      }),
    ).rejects.toThrow('As senhas não são iguais.');
    await expect(
      resetPasswordSchema.validate({
        password: 'segredo1',
        confirmation: 'segredo1',
      }),
    ).resolves.toBeTruthy();
  });
});

describe('password reset service', () => {
  const post = jest.spyOn(api, 'post');

  beforeEach(() => {
    post.mockReset();
  });

  it('asks for a link and returns the API message', async () => {
    post.mockResolvedValue({data: {message: 'Enviamos um link.'}});
    await expect(requestPasswordReset(' ana@example.com ')).resolves.toBe(
      'Enviamos um link.',
    );
    expect(post).toHaveBeenCalledWith('/auth/forgot-password', {
      email: 'ana@example.com',
    });
  });

  it('reports a missing server as a connection error', async () => {
    post.mockRejectedValue(httpError(undefined));
    await expect(
      requestPasswordReset('ana@example.com'),
    ).rejects.toBeInstanceOf(ConnectionError);
  });

  it('sends the token and new password', async () => {
    post.mockResolvedValue({status: 204});
    await resetPassword('abc123', 'segredo1');
    expect(post).toHaveBeenCalledWith('/auth/reset-password', {
      token: 'abc123',
      password: 'segredo1',
    });
  });

  it('treats a 400 without field errors as a dead link', async () => {
    post.mockRejectedValue(
      httpError(400, {
        statusCode: 400,
        message:
          'Este link de redefinição é inválido ou expirou. Peça um novo.',
      }),
    );
    await expect(resetPassword('old', 'segredo1')).rejects.toBeInstanceOf(
      ExpiredResetLink,
    );
  });

  it('treats a refused password as a field error, not a dead link', async () => {
    post.mockRejectedValue(
      httpError(400, {
        fields: [{field: 'password', message: 'Senha fraca.'}],
      }),
    );
    const err = await resetPassword('abc123', 'segredo').catch(e => e);
    expect(err).toBeInstanceOf(BaseFormError);
    expect(err.fields).toEqual([{field: 'password', message: 'Senha fraca.'}]);
  });
});
