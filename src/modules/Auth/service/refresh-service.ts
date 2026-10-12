import {AxiosError} from 'axios';
import api from '../../../services/api';
import {ILoginResponse} from '../models/login-response';

/** The refresh token was refused: the student has to sign in again. */
export class SessionExpired extends Error {
  constructor() {
    super('Session expired');
    this.name = 'SessionExpired';
  }
}

/**
 * Trades a refresh token for a new pair. Throws SessionExpired when the API
 * refuses it; any other error (no connection) leaves the session as it was.
 */
export const refreshSession = async (
  refreshToken: string,
): Promise<ILoginResponse> => {
  try {
    const {data} = await api.post<ILoginResponse>(
      '/auth/refresh-token',
      {refreshToken},
      // Never retried by the 401 interceptor, or a refused token would loop.
      {skipAuthRefresh: true} as object,
    );
    return data;
  } catch (err) {
    const status = err instanceof AxiosError ? err.response?.status : undefined;
    if (status !== undefined && status >= 400 && status < 500) {
      throw new SessionExpired();
    }
    throw err;
  }
};
