# MEOW STORE storefront

Deploy the contents of this directory as the Vercel project root. Use the Vite preset and Node.js 24. The vercel.json rewrite supports direct links to game, checkout and admin pages.

1. The default API is https://meowstore-backend.onrender.com/api. Remove any old VITE_API_URL override in Vercel or set it to that URL.
2. Vercel defaults to the public MEOW STORE Supabase project. To override it, set both VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from the same project as the backend. Missing or malformed settings fall back to the store pair. Only the public anon or publishable key belongs here.
3. Deploy, then set FRONTEND_URL on Render to the exact Vercel origin. In Supabase Auth set Site URL to this origin and allow its /reset-password URL.
4. Verify /games, /packages and /admin from a fresh browser tab. Test KHQR with a provider test account before launch.

For local development copy .env.example to .env and run npm ci followed by npm run dev. To test a local backend explicitly, set VITE_API_URL=http://localhost:5050/api.
