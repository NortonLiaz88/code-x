import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://195.200.7.68:8888',
});

api.defaults.timeout = 30000;

export default api;
