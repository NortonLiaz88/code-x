import {expect, it} from '@jest/globals';
import {API_URL} from 'react-native-dotenv';
import api from '../src/services/api';

it('points the API client at API_URL from the build profile', () => {
  expect(API_URL).toBeTruthy();
  expect(api.defaults.baseURL).toBe(API_URL);
});
