import axios from 'axios';

let inMemoryToken = null;

export function setApiToken(token) {
  inMemoryToken = token;
}

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

api.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

export function extractApiError(err, fallback = 'Request failed') {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.message;
    if (typeof msg === 'string' && msg.trim()) return msg;
    if (err.response?.status === 503) {
      return 'Database connection unavailable. Please configure MONGODB_URI.';
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
