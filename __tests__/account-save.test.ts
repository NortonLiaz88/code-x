import {AxiosError, AxiosHeaders} from 'axios';
import {afterEach, describe, expect, it, jest} from '@jest/globals';

import api from '../src/services/api';
import {BaseFormError} from '../src/models/base-form-error';
import {ConnectionError} from '../src/models/connection-error';
import {IEditAccount} from '../src/models/account';
import {saveAccount} from '../src/modules/Account/service/account-service';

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

const form: IEditAccount = {
  username: 'ana',
  email: 'ana@example.com',
  soundEffects: true,
  hapticFeedback: false,
  notifications: true,
  animations: true,
  currentPassword: '',
  newPassword: '',
  passwordConfirmation: '',
};

describe('saveAccount', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('saves name, email and switches without the password', async () => {
    const patch = jest.spyOn(api, 'patch').mockResolvedValue({data: {}});

    await saveAccount(form);

    expect(patch).toHaveBeenCalledTimes(1);
    expect(patch).toHaveBeenCalledWith('/profile/me', {
      username: 'ana',
      email: 'ana@example.com',
      soundEffects: true,
      vibration: false,
      chatAnimation: true,
    });
  });

  it('changes the password only when a new one was typed', async () => {
    const patch = jest.spyOn(api, 'patch').mockResolvedValue({data: {}});

    await saveAccount({
      ...form,
      currentPassword: 'antiga1',
      newPassword: 'nova123',
      passwordConfirmation: 'nova123',
    });

    expect(patch).toHaveBeenLastCalledWith('/profile/me/password', {
      currentPassword: 'antiga1',
      newPassword: 'nova123',
    });
  });

  it('puts server messages on the matching form fields', async () => {
    jest.spyOn(api, 'patch').mockRejectedValue(
      httpError(409, {
        fields: [{field: 'email', message: 'Este email já está em uso.'}],
      }),
    );

    const err = await saveAccount(form).catch(e => e);

    expect(err).toBeInstanceOf(BaseFormError);
    expect(err.fields).toEqual([
      {field: 'email', message: 'Este email já está em uso.'},
    ]);
  });

  it('says when the phone is offline', async () => {
    jest.spyOn(api, 'patch').mockRejectedValue(httpError(undefined));

    await expect(saveAccount(form)).rejects.toBeInstanceOf(ConnectionError);
  });
});
