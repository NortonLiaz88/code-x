import {afterEach, describe, expect, it, jest} from '@jest/globals';
import {AxiosError} from 'axios';

import {authService} from '../src/modules/Auth/service/auth-service';
import {
  refreshSession,
  SessionExpired,
} from '../src/modules/Auth/service/refresh-service';
import api from '../src/services/api';
import {apiMessage, isGone} from '../src/utils/api-message';

const answer = (status: number, data?: object) =>
  new AxiosError('x', AxiosError.ERR_BAD_REQUEST, undefined, undefined, {
    status,
    data,
  } as any);

afterEach(() => {
  jest.restoreAllMocks();
});

describe("the API's own words", () => {
  it.each([
    [429, {message: 'Espere um minuto.'}, 'Espere um minuto.'],
    [
      503,
      {error: 'TUTOR_UNAVAILABLE', message: 'O tutor está fora do ar.'},
      'O tutor está fora do ar.',
    ],
    [
      400,
      {
        message: ['message must be shorter'],
        fields: [{field: 'message', message: 'Texto longo.'}],
      },
      'Texto longo.',
    ],
  ])('are shown for a %s', (status, data, said) => {
    expect(apiMessage(answer(status, data))).toBe(said);
  });

  it.each([
    [500, {message: 'Internal server error'}],
    [503, {message: 'Service Unavailable'}],
    [400, {message: ['email must be an email']}],
    [404, {message: 'Lesson not found'}],
    [429, undefined],
  ])('are not made of an error for the code: %s', (status, data) => {
    expect(apiMessage(answer(status, data))).toBeUndefined();
  });

  it('are none without an answer', () => {
    expect(apiMessage(new Error('Network Error'))).toBeUndefined();
    expect(apiMessage(null)).toBeUndefined();
    expect(isGone(new Error('Network Error'))).toBe(false);
    expect(isGone(answer(404))).toBe(true);
  });
});

describe('too many requests from one address, such as a school', () => {
  it('says so at sign-in, and marks no field as wrong', async () => {
    jest
      .spyOn(api, 'post')
      .mockRejectedValue(answer(429, {message: 'Espere um minuto.'}));

    await expect(
      authService({email: 'a@b.co', password: 'senha1'}),
    ).rejects.toMatchObject({
      code: 429,
      message: 'Espere um minuto.',
      fields: [],
    });
  });

  it('does not end the session', async () => {
    const post = jest.spyOn(api, 'post');

    post.mockRejectedValue(answer(429, {message: 'Espere um minuto.'}));
    await expect(refreshSession('r')).rejects.not.toBeInstanceOf(
      SessionExpired,
    );

    post.mockRejectedValue(answer(401));
    await expect(refreshSession('r')).rejects.toBeInstanceOf(SessionExpired);
  });
});
