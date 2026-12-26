# Mahalaxmi Multi Cuisine — Frontend (React + Vite + PWA)

Customer ordering website (mobile-first, installable PWA).

## Phase 1 status

Foundation only:
- Vite + React 18 + TypeScript scaffold
- React Router with route placeholders (Home is live; Menu/Cart/Checkout/Track are stubs)
- Axios API client + endpoint module, wired to `/api/v1`
- Dev proxy: `/api` → FastAPI backend on `:8000`
- `vite-plugin-pwa` manifest + service worker (offline SPA shell, **API never cached**)
- Home page fetches live restaurant status from the backend
- Mobile-first responsive styling

## Run locally

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173  (proxies /api -> :8000)
```

The backend must be running on `:8000` (see ../backend/README.md).

## Build

```bash
npm run build        # tsc -b && vite build  ->  dist/
npm run preview      # preview the production build
```

## Deploy (Phase 7)

Build output in `dist/` is deployed to Cloudflare Pages. Set the environment
variable `VITE_API_BASE_URL` to the Render backend URL (or leave empty and use a
Pages rewrite so `/api/*` hits the backend).

## PowerShell (user's Windows PC)

```powershell
cd frontend
npm install
npm run dev
```

## Next (Phase 3)

Category browsing, product cards/details, cart, checkout (COD/UPI) and order
tracking — all backed by real APIs delivered in Phase 2.
