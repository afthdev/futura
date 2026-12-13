# Futura Backend

Zero-dependency Node.js backend deployable directly to Vercel (set **Root Directory** = `backend`).

## Local Development

```bash
cd backend
cp .env.example .env   # optional: add Upstash KV vars for cloud storage
npm start              # http://127.0.0.1:4000
npm run dev            # watch mode
npm run hash -- "your-strong-12-plus-char-password"
```

## Deploying to Vercel

1. Create a new Vercel project from this repo and set **Root Directory** to `backend`.
2. Add **Upstash Redis** from Vercel Marketplace (**Storage → Upstash**) so `KV_REST_API_URL` and `KV_REST_API_TOKEN` are set automatically.
3. Optionally set `FRONTEND_ORIGIN` to your exact frontend URL (e.g. `https://your-futura.vercel.app`).
4. Deploy and check `GET https://<your-backend>.vercel.app/api/health` — it should return `{"ok":true,"storage":"kv"}`.
5. In your **frontend** Vercel project, set `VITE_API_URL=https://<your-backend>.vercel.app` and redeploy.
