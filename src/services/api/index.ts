import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://192.168.0.168:8888',
});

api.defaults.timeout = 30000;

export default api;
