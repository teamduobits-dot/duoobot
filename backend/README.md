# Mahalaxmi Multi Cuisine — Backend (FastAPI)

Single-restaurant food ordering & self-delivery API.

## Phase 2 status

Full data layer + auth + core order APIs:
- ORM models (16 tables) for restaurant settings, admin users, categories, products, variants, add-ons, customers, addresses, orders, line items, payments, notifications, push subscriptions, coupons, audit logs — all UUID PKs, portable VARCHAR enums, `NUMERIC` money
- Alembic migrations (`alembic upgrade head`) — schema is the source of truth, not `create_all`
- DB-agnostic engine (SQLite locally, Supabase Postgres in production)
- Admin authentication: `POST /auth/login` → JWT (bcrypt)
- Menu APIs: public browsing (`GET /menu`, `/categories`, `/products/{id}`) + admin CRUD (`/admin/categories`, `/admin/products`)
- Restaurant status: `GET /restaurant/status` (DB-backed) + admin settings (`GET/PUT /admin/settings`)
- Order APIs: `POST /orders` (server-side price calculation, idempotency, coupon + delivery fee) + `GET /orders/{order_number}` (guest access token)
- Admin order management: `GET /admin/orders`, `GET /admin/orders/{id}`, `PATCH /admin/orders/{id}/status` (validated state machine), `GET /admin/orders/stats`
- Seed on startup: settings row + initial admin (from env), idempotently

## Run locally

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                 # edit JWT_SECRET etc.
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

The API docs are at http://localhost:8000/docs

## Seed data (first run)

The lifespan handler creates the `restaurant_settings` singleton and the initial admin on startup (no separate command). Initial admin credentials come from `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_PASSWORD` (default `admin` / `admin123` — change in production).

## Admin login

```
POST /api/v1/auth/login
{"username":"admin","password":"admin123"}
→ {"access_token":"<jwt>", "token_type":"bearer", "expires_in_minutes":720, "admin":{...}}
```
Send the token as `Authorization: Bearer <token>` for all `/admin/*` routes.

## Order flow (server-side pricing)

`POST /api/v1/orders` never trusts client-supplied prices — every checkout recomputes the full breakdown (variant + variant delta + add-ons) from the DB, then applies coupon and delivery charge.

`POST /api/v1/orders` idempotency: pass the same `idempotency_key` twice and you get the same order back (never a duplicate).

Order tracking requires an opaque `access_token` (returned once at creation), never the order number alone.

## PowerShell (user's Windows PC)

```powershell
cd backend
python -m venv .venv; .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

## Next (Phase 3)

Customer frontend (categories/products browse, cart, checkout, order tracking), then admin dashboard (Phase 4) and payments/delivery (Phase 5).
