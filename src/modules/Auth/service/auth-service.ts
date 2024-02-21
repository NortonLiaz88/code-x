import {AxiosError} from 'axios';
import api from '../../../services/api';
import {ILogin} from '../models/login-form';
import {ILoginResponse} from '../models/login-response';
import {ConnectionError, FieldError} from '../../../models/connection-error';
import {BaseFormError} from '../../../models/base-form-error';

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
        message = 'Credenciais inválidas';
        code = 400;
        fields.push({field: 'email', message: 'Credenciais inválidas'});
        fields.push({field: 'password', message: 'Credenciais inválidas'});
      } else if (
        err.code === AxiosError.ERR_NETWORK ||
        err.code === AxiosError.ECONNABORTED
      ) {
        console.log('Connection ERROR CONDITION');
        throw new ConnectionError(
          'Network Error',
          'Erro de conexão com servidor',
        );
      } else {
        throw new BaseFormError(
          'Server Error',
          'Erro interno no servidor',
          500,
          fields,
        );
      }
    }
    throw new BaseFormError(name, message, code!, fields);
  }
};
