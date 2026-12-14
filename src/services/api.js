// Standalone mode: backend HTTP client removed. All services persist to localStorage.
import { AUTH_TOKEN_KEY } from '../utils/storage';
import { createLocalError } from '../utils/localDb';

export const API_BASE_URL = '';

export { AUTH_TOKEN_KEY };

const request = async (endpoint) => {
  throw createLocalError(
    `Backend API calls are disabled in standalone mode (${endpoint}).`,
    501
  );
};

export const apiClient = {
  baseUrl: API_BASE_URL,
  request,
  get: (endpoint) => request(endpoint),
  post: (endpoint) => request(endpoint),
  put: (endpoint) => request(endpoint),
  patch: (endpoint) => request(endpoint),
  delete: (endpoint) => request(endpoint),
};

export default apiClient;
