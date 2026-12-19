import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const defaultApi = 'https://meowstore-backend.onrender.com/api';
// Public browser settings only. Keep the Supabase project and key together.
const storeAuth = {
  VITE_SUPABASE_URL: 'https://fdbumtxdphbcxofmtrjp.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'sb_publishable_V8SgABe7iXD2lewxLfhbRw_25Vcydeg',
};

function publicUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname.includes('.') &&
      !['localhost', '127.0.0.1', 'your-project.supabase.co'].includes(url.hostname) &&
      !url.username && !url.password && !url.search && !url.hash;
  } catch {
    return false;
  }
}

function publicKey(key) {
  if (/^sb_publishable_[\w-]+$/.test(key)) return true;
  try {
    const parts = key.split('.');
    return parts.length === 3 && JSON.parse(Buffer.from(parts[1], 'base64url')).role === 'anon';
  } catch {
    return false;
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const settings = {
    VITE_API_URL: env.VITE_API_URL?.trim() || defaultApi,
    VITE_SUPABASE_URL: env.VITE_SUPABASE_URL?.trim() || '',
    VITE_SUPABASE_ANON_KEY: env.VITE_SUPABASE_ANON_KEY?.trim() || '',
  };

  if (process.env.VERCEL === '1' || process.env.RENDER === 'true') {
    if (!publicUrl(settings.VITE_API_URL)) {
      console.warn('Invalid VITE_API_URL. Using the MEOW STORE Render API.');
      settings.VITE_API_URL = defaultApi;
    }
    if (!publicUrl(settings.VITE_SUPABASE_URL) || !publicKey(settings.VITE_SUPABASE_ANON_KEY)) {
      console.warn('Missing or invalid Supabase settings. Using the MEOW STORE public project settings.');
      Object.assign(settings, storeAuth);
    }
  }

  return {
    plugins: [react()],
    build: {
      reportCompressedSize: false,
      rollupOptions: {
        maxParallelFileOps: 32,
        output: { manualChunks: { supabase: ['@supabase/supabase-js'] } },
      },
    },
    define: Object.fromEntries(Object.entries(settings).map(([name, value]) =>
      ['import.meta.env.' + name, JSON.stringify(value)])),
    server: {
      port: 5173,
      proxy: { '/api': { target: new URL(settings.VITE_API_URL, 'http://localhost:5050').origin, changeOrigin: true } },
    },
  };
});
