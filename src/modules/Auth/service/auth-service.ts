import {AxiosError} from 'axios';
import api from '../../../services/api';
import {ILogin} from '../models/login-form';
import {ILoginResponse} from '../models/login-response';
import {ConnectionError, FieldError} from '../../../models/connection-error';
import {BaseFormError} from '../../../models/base-form-error';
import {t} from '../../../i18n';

export const authService = async (
  userCredentials: ILogin,
): Promise<ILoginResponse> => {
  try {
    console.log('API', api.getUri());
    const {data} = await api.post('/auth/login', {...userCredentials});
    return data;
  } catch (err) {
    const fields: FieldError[] = [];
    let name = 'Form error';
    let code = 400;
    let message = 'Bad request';
    if (err instanceof AxiosError) {
      console.log('ERROR', err);
      if (err.code === AxiosError.ERR_BAD_REQUEST) {
        message = t('login.invalidCredentials');
        code = 400;
        fields.push({field: 'email', message: t('login.invalidCredentials')});
        fields.push({
          field: 'password',
          message: t('login.invalidCredentials'),
        });
      } else if (
        err.code === AxiosError.ERR_NETWORK ||
        err.code === AxiosError.ECONNABORTED
      ) {
        console.log('Connection ERROR CONDITION');
        throw new ConnectionError('Network Error', t('common.connectionError'));
      } else {
        throw new BaseFormError(
          'Server Error',
          t('common.serverError'),
          500,
          fields,
        );
      }
    }
    throw new BaseFormError(name, message, code!, fields);
  }
};
