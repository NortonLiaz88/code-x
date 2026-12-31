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
    // Too many requests from one address, such as a school's, says nothing
    // about the session: only a refused token ends it.
    if (status !== undefined && [400, 401, 403, 404].includes(status)) {
      throw new SessionExpired();
    }
    throw err;
  }
};
