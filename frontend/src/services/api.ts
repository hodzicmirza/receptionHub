import axios from 'axios';
import { getLanguage, t } from '@/i18n';

// In development the Vite dev server proxies /api to the backend, so phones on the local network can reach it too.
export const API_URL = import.meta.env.VITE_BACKEND_URL || (import.meta.env.DEV ? '/api' : 'http://localhost:5143/api');

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Token interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // The backend returns messages in the user's language
    config.headers['Accept-Language'] = getLanguage();
    return config;
  },
  (error) => Promise.reject(error)
);

// Error interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const url: string = error.config?.url ?? '';

    // Expired/revoked session -> clear it and go to login (except for the login request itself)
    if (status === 401 && !url.includes('/Auth/login')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.replace('/login?expired=1');
      }
    }

    let data = error.response?.data;
    // For blob requests (PDF) the error arrives as a Blob - read the message
    if (data instanceof Blob) {
      try {
        data = JSON.parse(await data.text());
      } catch {
        data = undefined;
      }
    }

    let errorMessage: string =
      data?.message ||
      (status === 403 ? t('errors.forbidden') : null) ||
      (status === 429 ? t('errors.tooManyRequests') : null) ||
      (!error.response ? t('errors.serverUnavailable') : null) ||
      error.message;

    if (data?.errors) {
      const errs = Object.values(data.errors).flat() as string[];
      if (errs.length > 0) {
        errorMessage = errs.join(' | ');
      }
    } else if (data?.modelState) {
      const errs = Object.values(data.modelState)
        .flatMap((v: any) => v?.errors?.map((e: any) => e.errorMessage) ?? []) as string[];
      if (errs.length > 0) {
        errorMessage = errs.join(' | ');
      }
    }

    const err = new Error(errorMessage) as Error & { status?: number };
    err.status = status;
    return Promise.reject(err);
  }
);

export default api;
