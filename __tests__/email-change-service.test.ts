import {AxiosError, AxiosHeaders} from 'axios';
import {afterEach, describe, expect, it, jest} from '@jest/globals';

import api from '../src/services/api';
import {BaseFormError} from '../src/models/base-form-error';
import {ConnectionError} from '../src/models/connection-error';
import {
  confirmEmailChange,
  pendingEmailChange,
  requestEmailChange,
} from '../src/modules/Account/service/email-change-service';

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

const answer = {
  email: 'ana.nova@example.com',
  sentTo: 'a***@example.com',
  expiresAt: '2027-01-02T15:15:00.000Z',
};
const pending = {...answer, expiresAt: new Date(answer.expiresAt)};

afterEach(() => {
  jest.restoreAllMocks();
});

describe('asking for a code', () => {
  it('sends the new email, without the spaces around it', async () => {
    const post = jest.spyOn(api, 'post').mockResolvedValue({data: answer});

    await expect(requestEmailChange(' ana.nova@example.com ')).resolves.toEqual(
      pending,
    );

    expect(post).toHaveBeenCalledWith('/profile/me/email-change', {
      email: 'ana.nova@example.com',
    });
  });

  it.each([
    [400, 'Este já é o email da sua conta.'],
    [409, 'Este email já está em uso.'],
  ])("puts the API's words under the email (%i)", async (status, message) => {
    jest
      .spyOn(api, 'post')
      .mockRejectedValue(
        httpError(status, {fields: [{field: 'email', message}]}),
      );

    const err = await requestEmailChange('x@example.com').catch(e => e);

    expect(err).toBeInstanceOf(BaseFormError);
    expect(err.fields).toEqual([{field: 'email', message}]);
  });

  it.each([
    [429, 'Você já pediu muitos códigos. Espere uma hora e peça outro código.'],
    [
      503,
      'Não conseguimos enviar o email com o código. Seu email não mudou. Tente de novo mais tarde.',
    ],
  ])("says the API's own words for a %i", async (status, message) => {
    jest.spyOn(api, 'post').mockRejectedValue(httpError(status, {message}));

    const err = await requestEmailChange('x@example.com').catch(e => e);

    expect(err).toBeInstanceOf(BaseFormError);
    expect(err.fields).toEqual([]);
    expect(err.message).toBe(message);
  });

  it.each([
    [500, {message: 'Internal server error'}],
    [503, {}],
    [400, {message: ['email must be an email']}],
    [400, {fields: [{field: 'password', message: 'x'}]}],
    [400, {fields: 'no list'}],
  ])(
    'says its own words when the API wrote none for the student (%i %j)',
    async (status, data) => {
      jest.spyOn(api, 'post').mockRejectedValue(httpError(status, data));

      const err = await requestEmailChange('x@example.com').catch(e => e);

      expect(err).toBeInstanceOf(BaseFormError);
      expect(err.fields).toEqual([]);
      expect(err.message).toBe('Erro interno no servidor');
    },
  );

  it('says when the phone is offline', async () => {
    jest.spyOn(api, 'post').mockRejectedValue(httpError(undefined));

    await expect(requestEmailChange('x@example.com')).rejects.toBeInstanceOf(
      ConnectionError,
    );
  });

  it('does not go on with an answer it can not read', async () => {
    jest.spyOn(api, 'post').mockResolvedValue({data: {email: 'x'}});

    await expect(requestEmailChange('x@example.com')).rejects.toBeInstanceOf(
      BaseFormError,
    );
  });
});

describe('the code that waits', () => {
  it('is what the API kept', async () => {
    const get = jest
      .spyOn(api, 'get')
      .mockResolvedValue({data: {pending: answer}});

    await expect(pendingEmailChange()).resolves.toEqual(pending);
    expect(get).toHaveBeenCalledWith('/profile/me/email-change');
  });

  it.each([
    [{pending: null}],
    [{}],
    [undefined],
    [{pending: {email: 'x'}}],
    // A time the screen could not show.
    [{pending: {...answer, expiresAt: 'soon'}}],
  ])('is nothing for %j', async data => {
    jest.spyOn(api, 'get').mockResolvedValue({data});

    await expect(pendingEmailChange()).resolves.toBeNull();
  });
});

describe('typing the code', () => {
  it.each(['482913', ' 482 913 ', '482-913'])(
    'sends the six digits of %j',
    async typed => {
      const post = jest
        .spyOn(api, 'post')
        .mockResolvedValue({data: {email: answer.email}});

      await expect(confirmEmailChange(typed)).resolves.toBe(answer.email);

      expect(post).toHaveBeenCalledWith('/profile/me/email-change/confirm', {
        code: '482913',
      });
    },
  );

  it("puts the API's words under the code", async () => {
    const message = 'O código não confere. Você pode tentar mais 4 vezes.';
    jest
      .spyOn(api, 'post')
      .mockRejectedValue(httpError(400, {fields: [{field: 'code', message}]}));

    const err = await confirmEmailChange('000000').catch(e => e);

    expect(err.fields).toEqual([{field: 'code', message}]);
  });

  it('names the email when someone else got it meanwhile', async () => {
    const message = 'Este email já está em uso.';
    jest
      .spyOn(api, 'post')
      .mockRejectedValue(httpError(409, {fields: [{field: 'email', message}]}));

    const err = await confirmEmailChange('482913').catch(e => e);

    expect(err.fields).toEqual([{field: 'email', message}]);
  });

  it('says the limit in the words of the API', async () => {
    const message =
      'Muitas tentativas em pouco tempo. Espere um minuto e tente de novo.';
    jest.spyOn(api, 'post').mockRejectedValue(httpError(429, {message}));

    const err = await confirmEmailChange('482913').catch(e => e);

    expect(err.message).toBe(message);
  });
});
