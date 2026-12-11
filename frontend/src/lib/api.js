import axios from 'axios';

/** Empty in development (Vite proxy). Full backend URL in production. */
export const API_URL = import.meta.env.VITE_API_URL || '';

const TOKEN_KEY = 'eventhub_token';
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const api = axios.create({ baseURL: `${API_URL}/api` });

// Attach the login token to every request
api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token expired, log out everywhere
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && tokenStore.get()) {
      tokenStore.clear();
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(err);
  }
);

/** Human-readable message from an axios error */
export function errorMessage(err) {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.request && !err?.response) return 'Cannot reach the server. Check your connection.';
  return 'Something went wrong. Please try again.';
}

/** Field errors from the API: { fieldName: message } */
export const errorDetails = (err) => err?.response?.data?.details || {};

/** Turns a stored path like /uploads/abc.jpg into a full URL */
export function assetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  return `${API_URL}${path}`;
}

export async function uploadImage(file) {
  const body = new FormData();
  body.append('image', file);
  const { data } = await api.post('/uploads', body);
  return data.url;
}

export default api;
