import {AxiosError} from 'axios';
import {afterEach, beforeEach, expect, it, jest} from '@jest/globals';

import api from '../src/services/api';
import {authService} from '../src/modules/Auth/service/auth-service';

// Other tools can read a phone's log, and an Axios error carries the whole
// request: the typed password too.
let written = '';

beforeEach(() => {
  written = '';
  (['log', 'info', 'warn', 'error', 'debug'] as const).forEach(method =>
    jest.spyOn(console, method).mockImplementation((...args) => {
      written += JSON.stringify(args);
    }),
  );
});

afterEach(() => {
  jest.restoreAllMocks();
});

it.each([
  ['refused', AxiosError.ERR_BAD_REQUEST],
  ['not sent', AxiosError.ERR_NETWORK],
])('writes nothing about a sign-in that was %s', async (_name, code) => {
  const credentials = {email: 'ada@example.com', password: 'typed-1'};
  jest.spyOn(api, 'post').mockRejectedValue(
    new AxiosError('failed', code, {
      data: JSON.stringify(credentials),
    } as never) as never,
  );

  await expect(authService(credentials)).rejects.toThrow();
  expect(written).toBe('');
});
