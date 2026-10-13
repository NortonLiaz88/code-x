import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Alert, Share} from 'react-native';
import {beforeEach, describe, expect, it, jest} from '@jest/globals';

import api from '../src/services/api';
import {
  deleteMyAccount,
  exportMyData,
  fetchPrivacyPolicy,
} from '../src/modules/Privacy/service/privacy-service';
import {PrivacySettings} from '../src/modules/Privacy/components/PrivacySettings';
import DefaultButton from '../src/components/DefaultButton';

jest.mock('react-native-toast-message', () => ({show: jest.fn()}));
const mockLogout = jest.fn(async () => undefined);
jest.mock('../src/modules/Auth/hooks/use-auth', () => ({
  useAuthProvider: () => ({logout: mockLogout}),
}));
jest.mock('react-native-responsive-fontsize', () => ({
  RFValue: (size: number) => size,
}));
// The real button pulls in native gradient code jest can't load.
jest.mock('../src/components/DefaultButton', () => {
  const DefaultButton = () => null;
  return {__esModule: true, default: DefaultButton};
});
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({navigate: mockNavigate}),
}));

describe('privacy service', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('loads the current policy', async () => {
    jest
      .spyOn(api, 'get')
      .mockResolvedValue({data: {version: '2026-10-12', sections: []}});
    await expect(fetchPrivacyPolicy()).resolves.toEqual({
      version: '2026-10-12',
      sections: [],
    });
  });

  it('exports the data as readable JSON', async () => {
    const get = jest
      .spyOn(api, 'get')
      .mockResolvedValue({data: {account: {email: 'ana@example.com'}}});
    const json = await exportMyData();
    expect(get).toHaveBeenCalledWith('/me/export');
    expect(JSON.parse(json)).toEqual({account: {email: 'ana@example.com'}});
  });

  it('deletes the account', async () => {
    const del = jest.spyOn(api, 'delete').mockResolvedValue({status: 204});
    await deleteMyAccount();
    expect(del).toHaveBeenCalledWith('/me');
  });
});

describe('PrivacySettings', () => {
  let tree: renderer.ReactTestRenderer;
  const button = (title: string) =>
    tree.root.findAllByType(DefaultButton).find(b => b.props.title === title)!;

  beforeEach(async () => {
    jest.restoreAllMocks();
    mockLogout.mockClear();
    await act(async () => {
      tree = renderer.create(<PrivacySettings />);
    });
  });

  it('asks once, then deletes the account and signs out', async () => {
    const del = jest.spyOn(api, 'delete').mockResolvedValue({status: 204});
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    act(() => button('Apagar minha conta').props.onPress());
    expect(del).not.toHaveBeenCalled();

    const [, , actions] = alert.mock.calls[0] as any;
    const confirm = actions.find((a: any) => a.style === 'destructive');
    await act(async () => {
      await confirm.onPress();
    });

    expect(del).toHaveBeenCalledWith('/me');
    expect(mockLogout).toHaveBeenCalled();
  });

  it('keeps the student signed in when deletion fails', async () => {
    jest.spyOn(api, 'delete').mockRejectedValue(new Error('500'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    act(() => button('Apagar minha conta').props.onPress());
    const [, , actions] = alert.mock.calls[0] as any;
    await act(async () => {
      await actions.find((a: any) => a.style === 'destructive').onPress();
    });

    expect(mockLogout).not.toHaveBeenCalled();
  });

  it('asks before exporting, then shares the data', async () => {
    const get = jest
      .spyOn(api, 'get')
      .mockResolvedValue({data: {account: {id: 7}}});
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({action: 'sharedAction'});
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    act(() => button('Baixar meus dados').props.onPress());
    expect(get).not.toHaveBeenCalled();

    const [title, , actions] = alert.mock.calls[0] as any;
    expect(title).toBe('Baixar seus dados?');
    await act(async () => {
      await actions.find((a: any) => a.text === 'Baixar').onPress();
    });

    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({message: expect.stringContaining('"id": 7')}),
    );
  });

  it('asks before signing out, and stays signed in on cancel', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    act(() => button('Sair da conta').props.onPress());
    expect(mockLogout).not.toHaveBeenCalled();

    const [title, , actions] = alert.mock.calls[0] as any;
    expect(title).toBe('Sair da conta?');
    act(() => actions.find((a: any) => a.style === 'cancel').onPress?.());
    expect(mockLogout).not.toHaveBeenCalled();

    await act(async () => {
      await actions.find((a: any) => a.text === 'Sair').onPress();
    });
    expect(mockLogout).toHaveBeenCalled();
  });
});
