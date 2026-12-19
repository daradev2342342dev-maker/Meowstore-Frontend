import axios from 'axios';
import { createClient } from '@supabase/supabase-js';

const backend = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '') ||
  'https://meowstore-backend.onrender.com/api';
const API_URL = backend.endsWith('/api') ? backend : backend + '/api';
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const localAdminEnabled = import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(new URL(API_URL, window.location.origin).hostname);

export const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY && !SUPABASE_URL.includes('your-project')
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

export const api = axios.create({
  baseURL: API_URL,
  timeout: API_URL.includes('.onrender.com/') ? 90000 : 30000,
});

api.interceptors.request.use(async (config) => {
  let token = null;
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    token = data?.session?.access_token;
  }
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (localAdminEnabled && localStorage.getItem('meow_dev_admin') === 'true') {
    config.headers['x-dev-admin'] = 'true';
  }
  return config;
});

// Share simultaneous public reads, including React StrictMode's second effect.
// Drop settled promises so price and availability changes show on the next visit.
const catalogRequests = new Map();
export function getCatalog(path) {
  if (!catalogRequests.has(path)) {
    const request = api.get(path).finally(() => catalogRequests.delete(path));
    catalogRequests.set(path, request);
  }
  return catalogRequests.get(path);
}
