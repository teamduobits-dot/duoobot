# Mahalaxmi Multi Cuisine — Direct Food Ordering & Self-Delivery Platform

A single-restaurant, mobile-first food ordering PWA with an owner/admin dashboard.
Customers browse the menu, add to cart, choose COD or UPI, and place orders. The
owner receives notifications, accepts/prepares/delivers orders, and verifies payments.
All order data is the source of truth in PostgreSQL (Supabase).

> Built phase by phase per the project blueprint. This repository currently contains the
> **Phase 1 (Foundation)** deliverables. See [`docs/00-planning-and-architecture.md`](docs/00-planning-and-architecture.md)
> for the full plan and [`docs/01-phase-tracker.md`](docs/01-phase-tracker.md) for status.

## Repository layout

```
duoobot/
├─ backend/      FastAPI API (Python)        -> see backend/README.md
├─ frontend/     React + Vite + PWA          -> see frontend/README.md
└─ docs/         Planning, architecture, phase tracker
```

> Note: the repo also contains some pre-existing Arena workspace scaffolding files at the
> root (unrelated to this project). The application code lives entirely under `backend/`
> and `frontend/`.

## Quick start (local, zero external services)

The backend defaults to **SQLite**, so you can run everything with no Supabase account.

### 1. Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
# Docs: http://localhost:8000/docs
```

### 2. Frontend (in a second terminal)

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173  (proxies /api -> :8000)
```

Open http://localhost:5173 — the Home page fetches live restaurant status from the backend.

## Stack

- **Frontend:** React 18 · Vite 5 · TypeScript · React Router · Axios · Lucide · `vite-plugin-pwa`
- **Backend:** FastAPI · Pydantic v2 · SQLAlchemy 2.0 · bcrypt + JWT auth
- **Database:** Supabase Postgres (prod) / SQLite (local & tests) — DB-agnostic via `DATABASE_URL`
- **Hosting (Phase 7):** Cloudflare Pages (frontend) · Render (backend) · Supabase (DB)

## Phases

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Planning & architecture | ✅ Done |
| 1 | Foundation (this repo) | ✅ Done |
| 2 | DB models, migrations, categories/products, admin auth, order APIs | ⏳ Next |
| 3 | Customer frontend (menu, cart, checkout, tracking) | ⏳ |
| 4 | Admin dashboard (orders, menu CRUD, payments, delivery) | ⏳ |
| 5 | Payments & delivery (UPI QR/UTR, eligibility, Maps) | ⏳ |
| 6 | Notifications (Realtime + Web Push) | ⏳ |
| 7 | Deployment (Pages/Render/Supabase, env, backups) | ⏳ |
| 8 | Testing & launch | ⏳ |

## Security principles (enforced throughout)

- Secrets only on the backend (env vars); never exposed to the frontend.
- Server-side price/total calculation; client values are never trusted.
- CORS restricted to the frontend origin.
- Guest orders protected by a random `access_token`.
- Notification failure never loses an order (outbox pattern).
