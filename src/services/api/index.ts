import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://82.197.92.146:8888',
});

api.defaults.timeout = 30000;

export default api;
