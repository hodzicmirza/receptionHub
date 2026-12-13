import axios from 'axios';
import { dajJezik, t } from '@/i18n';

export const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5143/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Interceptor za token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Backend vraća poruke na jeziku korisnika
    config.headers['Accept-Language'] = dajJezik();
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor za greške
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const url: string = error.config?.url ?? '';

    // Istekla/poništena sesija -> očisti i vrati na login (osim za sam login zahtjev)
    if (status === 401 && !url.includes('/Autentifikacija/login')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.replace('/login?istekla=1');
      }
    }

    let data = error.response?.data;
    // Kod blob zahtjeva (PDF) greška stiže kao Blob - pročitaj poruku
    if (data instanceof Blob) {
      try {
        data = JSON.parse(await data.text());
      } catch {
        data = undefined;
      }
    }

    let errorMessage: string =
      data?.poruka ||
      (status === 403 ? t('greske.zabranjeno') : null) ||
      (status === 429 ? t('greske.previseZahtjeva') : null) ||
      (!error.response ? t('greske.serverNedostupan') : null) ||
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
