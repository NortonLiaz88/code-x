import axios from 'axios';
import {NativeModules} from 'react-native';
import {API_URL} from 'react-native-dotenv';

export const api = axios.create({
  // The address the Android build was made with. Without one (iOS, or a
  // staging build that didn't say), the .env file's.
  baseURL: NativeModules.AppInfo?.apiUrl || API_URL,
});

api.defaults.timeout = 30000;

export default api;
