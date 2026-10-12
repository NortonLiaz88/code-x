import {AxiosError} from 'axios';

import api from '../../../services/api';
import {ConnectionError} from '../../../models/connection-error';

export interface PrivacyPolicy {
  version: string;
  sections: {title: string; text: string}[];
}

const failure = (err: unknown, message: string) => {
  if (err instanceof AxiosError && !err.response) {
    return new ConnectionError('Network Error', 'Erro de conexão com servidor');
  }
  return new Error(message);
};

/** The current policy; sign-up sends its version as consent. */
export const fetchPrivacyPolicy = async (): Promise<PrivacyPolicy> => {
  try {
    const {data} = await api.get<PrivacyPolicy>('/privacy-policy');
    return data;
  } catch (err) {
    throw failure(err, 'Não foi possível carregar a política de privacidade.');
  }
};

/** Everything the API stores about the student, as formatted JSON. */
export const exportMyData = async (): Promise<string> => {
  try {
    const {data} = await api.get('/me/export');
    return JSON.stringify(data, null, 2);
  } catch (err) {
    throw failure(err, 'Não foi possível baixar seus dados.');
  }
};

/** Deletes the account and everything linked to it. */
export const deleteMyAccount = async (): Promise<void> => {
  try {
    await api.delete('/me');
  } catch (err) {
    throw failure(err, 'Não foi possível apagar a conta.');
  }
};
