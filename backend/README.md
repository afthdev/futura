# Futura Backend

Multi-user Vercel-ready Node.js backend powered by **Better Auth** (email/password registration + Google OAuth), **Neon Postgres** (users, sessions, accounts, and wedding plans), and **Upstash Redis** (distributed rate limiting + session cache).

## Local Development

```bash
cd backend
npm install
cp .env.example .env   # add DATABASE_URL (Neon), BETTER_AUTH_SECRET, and optional Google OAuth vars
npm run migrate        # creates Better Auth tables + wedding_plans table in Postgres
npm start              # http://127.0.0.1:4000
npm run dev            # watch mode
```

Without `DATABASE_URL`, local dev starts in in-memory/file fallback mode for quick offline testing.

## Deploying to Vercel

1. Create (or use your existing) backend Vercel project with **Root Directory** = `backend`.
2. Add **Neon Postgres** from Vercel Marketplace (**Storage → Neon** or `vercel integration add neon`) so `DATABASE_URL` is auto-provisioned.
3. Keep **Upstash Redis** connected (**Storage → Upstash**) so `KV_REST_API_URL` and `KV_REST_API_TOKEN` handle cross-instance rate limiting and session caching.
4. Set environment variables on the **backend** Vercel project:
   - `BETTER_AUTH_SECRET` — generate with `openssl rand -base64 32`
   - `BETTER_AUTH_URL` (Production only) — set to your **frontend** production domain (e.g. `https://your-futura.vercel.app`) so cookies and Google OAuth callbacks stay first-party through the frontend's `/api/*` rewrite in root `vercel.json`. Leave unset for Preview environments.
   - `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` — from Google Cloud Console (OAuth 2.0 Web Client). Register authorized redirect URI: `https://<your-frontend-domain>/api/auth/callback/google` (and `http://127.0.0.1:5176/api/auth/callback/google` for local dev).
   - `FRONTEND_ORIGIN` (optional) — exact frontend URL(s), comma-separated.
5. Run database migrations once against Neon:
   ```bash
   vercel env pull backend/.env --yes
   npm --prefix backend run migrate
   ```
6. Deploy and verify:
   - `GET https://<your-frontend-domain>/api/health` → `{"ok":true,"storage":"postgres","rateLimitStorage":"kv","auth":{"googleEnabled":true}}`
   - `GET https://<your-frontend-domain>/api/auth/ok` → `{"ok":true}`
7. In the **frontend** Vercel project, leave `VITE_API_URL` **empty** so `/api/*` stays same-origin through `vercel.json` rewrites (ensuring first-party HttpOnly cookies work on Safari/iOS PWAs).

## Migrating an Existing Upstash Redis Plan (Optional)

If you previously saved a wedding plan in Upstash Redis (e.g. under `alfaliene`):

1. Register your new account in Futura (via email/password or Google).
2. Run:
   ```bash
   npm --prefix backend run migrate:kv -- alfaliene you@example.com
   ```
