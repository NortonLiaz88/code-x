import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {useWatch} from 'react-hook-form';
import {AxiosError, AxiosHeaders} from 'axios';
import {afterEach, beforeEach, describe, expect, it, jest} from '@jest/globals';
import Toast from 'react-native-toast-message';

import api from '../src/services/api';
import {
  AccountProvider,
  useAccount,
} from '../src/modules/Account/hooks/account';
import {
  feedback,
  registerFeedbackPlayer,
  setFeedbackPreferences,
} from '../src/hooks/useFeedback';

jest.mock('react-native-toast-message', () => ({show: jest.fn()}));
const toast = Toast.show as jest.Mock;

const networkError = () =>
  new AxiosError('down', AxiosError.ERR_NETWORK, {
    headers: new AxiosHeaders(),
  });

// A save that finishes when the test says so.
const deferred = () => {
  let resolve!: () => void;
  let reject!: (err: unknown) => void;
  const promise = new Promise<{data: object}>((ok, fail) => {
    resolve = () => ok({data: {}});
    reject = fail;
  });
  return {promise, resolve, reject};
};

let account: ReturnType<typeof useAccount>;
let sound: boolean | undefined;
const Probe = () => {
  account = useAccount();
  sound = useWatch({control: account.control, name: 'soundEffects'});
  return null;
};

const mount = async () => {
  await act(async () => {
    renderer.create(
      <AccountProvider>
        <Probe />
      </AccountProvider>,
    );
  });
  jest.spyOn(api, 'get').mockResolvedValue({
    data: {
      email: 'ana@example.com',
      username: 'ana',
      userPreference: {
        soundEffects: true,
        vibration: true,
        chatAnimation: true,
        notification: true,
      },
    },
  });
  await act(() => account.fetchProfile());
};

let played: jest.Mock;
let unplug: () => void;

beforeEach(() => {
  setFeedbackPreferences({soundEffects: true, hapticFeedback: true});
  played = jest.fn();
  unplug = registerFeedbackPlayer('sound', played);
  toast.mockClear();
});

afterEach(() => {
  unplug();
  jest.restoreAllMocks();
});

describe('Account switches', () => {
  it('save on tap, alone and without the password', async () => {
    await mount();
    const patch = jest.spyOn(api, 'patch').mockResolvedValue({data: {}});

    await act(() => account.toggleSwitch('hapticFeedback', false));

    expect(patch).toHaveBeenCalledTimes(1);
    expect(patch).toHaveBeenCalledWith('/profile/me', {vibration: false});
    expect(toast).not.toHaveBeenCalled();
  });

  it('change the effect at once, before the save ends', async () => {
    await mount();
    const save = deferred();
    jest.spyOn(api, 'patch').mockReturnValue(save.promise);

    let pending!: Promise<void>;
    act(() => {
      pending = account.toggleSwitch('soundEffects', false);
    });
    expect(sound).toBe(false);
    feedback('messageSent');
    expect(played).not.toHaveBeenCalled();

    await act(async () => {
      save.resolve();
      await pending;
    });
    expect(sound).toBe(false);
  });

  it('flip back and say so when the save fails', async () => {
    await mount();
    jest.spyOn(api, 'patch').mockRejectedValue(networkError());

    await act(() => account.toggleSwitch('soundEffects', false));

    expect(sound).toBe(true);
    feedback('messageSent');
    expect(played).toHaveBeenCalledWith('messageSent');
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'customError',
        text2: 'Não deu para salvar. A opção voltou como estava.',
      }),
    );
  });

  it('send quick taps in order and keep the latest', async () => {
    await mount();
    const first = deferred();
    const second = deferred();
    const patch = jest
      .spyOn(api, 'patch')
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    let a!: Promise<void>;
    let b!: Promise<void>;
    await act(async () => {
      a = account.toggleSwitch('soundEffects', false);
      b = account.toggleSwitch('soundEffects', true);
    });
    // The second save waits for the first.
    expect(patch).toHaveBeenCalledTimes(1);

    await act(async () => {
      first.reject(networkError());
      await a;
    });
    expect(patch).toHaveBeenCalledTimes(2);
    expect(patch).toHaveBeenLastCalledWith('/profile/me', {soundEffects: true});

    await act(async () => {
      second.resolve();
      await b;
    });
    expect(sound).toBe(true);
    // The older tap failed, but the latest one saved: nothing to report.
    expect(toast).not.toHaveBeenCalled();
  });

  it('flip back to the last saved value, not the default', async () => {
    await mount();
    const patch = jest.spyOn(api, 'patch');
    patch.mockResolvedValueOnce({data: {}});
    await act(() => account.toggleSwitch('soundEffects', false));

    patch.mockRejectedValueOnce(networkError());
    await act(() => account.toggleSwitch('soundEffects', true));

    expect(sound).toBe(false);
  });
});
