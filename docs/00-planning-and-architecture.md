# Mahalaxmi Multi Cuisine — Planning & Architecture (Phase 0)

> This document fulfills the "FIRST TASK" from the project blueprint: research current
> free-tier limits, finalize the stack, propose folder structure, design the database
> schema, explain the order lifecycle, and lay out the phased plan. It is followed by the
> **Phase 1 (Foundation)** code in this same repository.

---

## 1. Current free‑tier reality (verified December 2026)

A real 24/7 restaurant cannot tolerate a backend that is asleep or a database that is
paused. The blueprint wants ₹0, so the plan below stays free but flags the trade‑offs
honestly.

| Service | Free tier (verified Dec 2026) | Impact on this project |
| --- | --- | --- |
| **Render (backend)** | 750 instance‑hours/month, **sleeps after 15 min idle**, ~1 min cold start, 512 MB RAM, ephemeral disk, **no SMTP (ports 25/465/587)**. | One web service can stay awake all month (~720 h) via a keep‑alive ping, but the first request after idle is slow. No local disk → all data must be in Postgres. No email (use an email API later if needed). |
| **Supabase Postgres (DB)** | 2 active projects, **500 MB DB**, 1 GB storage, 5 GB egress, 200 Realtime peaks, **pauses after 7 days inactivity**, **no backups on free**. | A live restaurant gets daily orders, so the project stays awake. Risk: a quiet week pauses it. **Mitigation:** keep‑alive + a scheduled `pg_dump` backup to Supabase Storage. Data fits easily in 500 MB for a long time. |
| **Cloudflare Pages (frontend)** | Unlimited static requests/bandwidth, 500 builds/mo, 20k files/site, 25 MB/file. Functions share Workers Free (100k req/day, 10 ms CPU). | **Excellent fit.** The React PWA is static; almost no Functions usage. No action needed. |
| **Push notifications** | FCM is free but now requires a Firebase project + FCM HTTP v1 + service account. Web Push (VAPID) is standards‑based, free, and needs **no Firebase project**. | We use **Web Push (VAPID)** for the PWA service worker (architecturally equivalent to FCM Web Push, documented as the primary; FCM remains a drop‑in alternative). Avoids an extra vendor account. |

### Honest bottom line
- At **₹0**, expect: a ~1‑minute delay on the very first request after the backend has
  been idle, and a possible pause if the restaurant is shut for >7 days. Both are
  mitigated with cheap keep‑alive pings. No data is lost because Postgres is the source
  of truth.
- The moment the business needs guaranteed uptime/reliability, the only unavoidable
  paid cost is **Render's $7/mo always‑on instance** (and optionally Supabase Pro at
  ~$25/mo for never‑pause + daily backups). Everything else stays free.

---

## 2. Architectural recommendations (improvements over the blueprint)

1. **Backend‑owned auth (JWT + bcrypt), not Supabase Auth.** Keeps the backend
   self‑contained, never needs the Supabase service‑role key on the client, and is a
   "well‑designed authentication approach" as the blueprint permits. Admin secrets stay
   server‑side only.
2. **Web Push (VAPID) instead of FCM** for the PWA (see §1). Same browser capability,
   no extra account, works directly from the FastAPI backend.
3. **DB‑agnostic connection.** `DATABASE_URL` drives everything. Local dev/tests use
   **SQLite**; production uses the **Supabase Postgres** connection string. The app runs
   and is testable *in this sandbox* without a Supabase account, while remaining 100%
   compatible with Supabase.
4. **Notification outbox pattern.** Every order write also writes a `notifications` row
   (status `PENDING`). A background sender retries until `SENT`. Orders are never lost
   even if push fails. This satisfies "notification failure must not lose an order."
5. **Realtime via Supabase Realtime for Postgres changes**, with a **polling fallback**
   in the admin dashboard so it still works if Realtime is briefly unavailable.
6. **Server‑side price & total calculation.** The backend recomputes subtotal/delivery/
   discount/total from the DB on every checkout and status change. Client prices are
   never trusted (blueprint §10, §15).
7. **Guest orders secured by an `access_token`** (cryptographically random, stored on the
   order). Order lookup requires the token; the sequential order number alone is
   insufficient.
8. **Idempotency key** on order creation prevents duplicate charges/orders from
   double‑clicks or retries.

---

## 3. Final technology stack

| Layer | Choice |
| --- | --- |
| Frontend | React 18 · Vite 5 · TypeScript · React Router 6 · Axios · Lucide React · CSS (custom, mobile‑first) · `vite-plugin-pwa` (manifest + service worker) |
| Backend | FastAPI · Pydantic v2 · SQLAlchemy 2.0 (sync) · `psycopg[binary]` (Postgres) / `sqlite` (local) · `python-jose` (JWT) · `passlib[bcrypt]` (hashing) · `pywebpush`+`vapid` (push) |
| Database | Supabase Postgres (prod) / SQLite (local dev & tests) |
| Auth | Backend JWT, httpOnly cookie + Bearer option; admin‑only routes guarded |
| Storage | Supabase Storage (food images) via signed URLs proxied by backend |
| Realtime | Supabase Realtime (Postgres CDC) + polling fallback |
| Push | Web Push (VAPID), FCM as documented alternative |
| Hosting | Cloudflare Pages (frontend) · Render (backend) · Supabase (DB) |
| Migrations | Alembic (introduced in Phase 2) |

---

## 4. Proposed folder structure

```
duoobot/
├─ docs/                         # this planning doc + per-phase notes
├─ backend/
│  ├─ app/
│  │  ├─ main.py                 # FastAPI app factory, CORS, routers, startup
│  │  ├─ core/
│  │  │  ├─ config.py            # pydantic-settings (env)
│  │  │  ├─ database.py          # engine/session/Base (DB-agnostic)
│  │  │  ├─ security.py          # password hash + JWT
│  │  │  └─ exceptions.py        # unified error responses
│  │  ├─ models/                 # SQLAlchemy ORM models
│  │  ├─ schemas/                # Pydantic request/response models
│  │  ├─ routers/                # API route modules (/api/v1/...)
│  │  ├─ services/               # business logic (orders, payments, notify)
│  │  └─ seed.py                 # dev seed (categories, sample products)
│  ├─ requirements.txt
│  ├─ .env.example
│  └─ README.md
├─ frontend/
│  ├─ public/
│  │  ├─ manifest.webmanifest
│  │  ├─ robots.txt
│  │  └─ icons/                  # PWA icons
│  ├─ src/
│  │  ├─ main.tsx
│  │  ├─ App.tsx
│  │  ├─ api/                    # axios client + endpoint modules
│  │  ├─ config/env.ts
│  │  ├─ routes/                 # route table
│  │  ├─ components/             # reusable UI
│  │  ├─ pages/                  # Home, Menu, Product, Cart, Checkout, Track...
│  │  └─ styles/
│  ├─ index.html
│  ├─ package.json
│  ├─ vite.config.ts
│  ├─ tsconfig.json
│  └─ README.md
└─ README.md                     # root: how to run the whole thing
```

---

## 5. Database schema (normalized, UUID PKs, NUMERIC money)

Key design points: order item **snapshots** survive product edits/deletes; money is
`NUMERIC(12,2)`; enums are Postgres `ENUM` types; every table has `created_at`/
`updated_at`; indexes on hot columns (order status, phone, created_at).

Tables (summary; full DDL lives in `backend/app/models` as ORM + Alembic later):

- **restaurant_settings** (single row, id‑locked): name, address, latitude, longitude,
  is_open, delivery_radius_km, delivery_base_fee, free_delivery_threshold, min_order_value,
  upi_id, currency, contact_phone, contact_email. *(Blueprint asks for configurable
  delivery radius/charge/UPI — this table holds them.)*
- **admin_users**: id, username (unique), hashed_password, full_name, role, is_active,
  created_at.
- **categories**: id, name, slug, description, image_url, display_order, is_active,
  created_at, updated_at.
- **products**: id, category_id(FK), name, description, image_url, base_price(NUMERIC),
  is_available, is_bestseller, display_order, created_at, updated_at.
- **product_variants**: id, product_id(FK), name, price(NUMERIC), is_available.
- **product_addons**: id, product_id(FK), name, additional_price(NUMERIC), is_available,
  is_required, max_select.
- **customers**: id, name, phone, created_at.
- **customer_addresses**: id, customer_id(FK nullable), address, locality, landmark,
  latitude, longitude, created_at.
- **orders**: id, order_number (unique human code), customer_name, customer_phone,
  delivery_address, locality, landmark, latitude, longitude, subtotal, delivery_charge,
  discount, total_amount (all NUMERIC), payment_method, payment_status, order_status,
  customer_instructions, idempotency_key (unique), access_token (secure random),
  rejected_reason, created_at, updated_at.
- **order_items**: id, order_id(FK), product_id(FK nullable), product_name_snapshot,
  variant_name_snapshot, quantity, unit_price(NUMERIC), selected_addons_snapshot(JSONB),
  item_total(NUMERIC).
- **payments**: id, order_id(FK), payment_method, amount(NUMERIC), transaction_reference,
  payment_status, verified_by(FK nullable), verified_at, created_at.
- **notifications** (outbox): id, order_id(FK nullable), notification_type, title, message,
  delivery_status, attempts, last_attempt_at, created_at.
- **push_subscriptions**: id, admin_user_id(FK nullable), subscription_json(JSONB),
  device_info, is_active, created_at.
- **coupons**: id, code, discount_type, discount_value, minimum_order_value,
  maximum_discount, start_date, expiry_date, current_usage, is_active.
- **audit_logs**: id, admin_user_id(FK nullable), action, entity_type, entity_id, details(JSONB),
  created_at.

---

## 6. Complete order lifecycle

**Statuses (order):** `PLACED → ACCEPTED → PREPARING → READY → OUT_FOR_DELIVERY → DELIVERED`
with terminal `REJECTED` and `CANCELLED`.

**Payment statuses (independent of order status):** `PENDING` (UPI submitted, unverified),
`UNPAID` (COD placed), `PAID`, `FAILED`, `REFUNDED`.

**Allowed transitions (backend‑enforced):**

| From | To |
| --- | --- |
| PLACED | ACCEPTED · REJECTED · CANCELLED |
| ACCEPTED | PREPARING · CANCELLED |
| PREPARING | READY · CANCELLED |
| READY | OUT_FOR_DELIVERY · CANCELLED |
| OUT_FOR_DELIVERY | DELIVERED |
| DELIVERED / REJECTED / CANCELLED | (terminal) |

**Payment flow**
- **COD:** place order → `UNPAID` → owner collects cash → marks `PAID`.
- **UPI:** choose UPI → backend creates `PENDING` payment + returns QR/link + UPI ID →
  customer pays in their app → submits UTR → stored as `PENDING` → **admin verifies** →
  `PAID`. Payment is **never** auto‑marked successful on button click.

**Order placement (customer)**
1. Cart built client‑side; customer submits name/phone/address/payment method + an
   `idempotency_key`.
2. Backend **recomputes** every price from the DB, validates availability, checks
   delivery eligibility (radius + manual override), computes totals, stores snapshots.
3. Order persisted as `PLACED` with a secure `access_token`; a `notifications` outbox row
   is written (new‑order alert).
4. Response returns `order_id` + `access_token` (shown in the tracking URL).

**Order tracking (customer):** frontend polls `GET /orders/{id}/tracking` using the
`access_token`; admin Realtime keeps the dashboard live.

**Guest security:** order number alone returns 404/403; the `access_token` (from the
post‑order response and the shareable tracking link) is required.

---

## 7. Phased development plan (refined from blueprint §18)

- **Phase 1 — Foundation (this session):** repo structure, FastAPI skeleton (DB‑agnostic
  engine, settings, CORS, health, error handling), React+Vite+TS+PWA skeleton, API client,
  env config, root README. Smoke‑tested in the sandbox.
- **Phase 2 — Database & backend core:** ORM models, Alembic migrations, restaurant
  settings, categories & products public APIs, admin JWT auth, order create/track APIs
  with server‑side pricing + idempotency.
- **Phase 3 — Customer frontend:** Home, category browse, product cards/details, cart,
  checkout (COD/UPI), order tracking, history via token.
- **Phase 4 — Admin dashboard:** login, overview KPIs, order management, product/category
  CRUD with image upload, payment verification, delivery management, Google Maps links.
- **Phase 5 — Payments & delivery:** UPI QR/link + UTR, manual verification, delivery
  eligibility (radius), configurable charges, Maps navigation.
- **Phase 6 — Notifications:** Supabase Realtime + Web Push (VAPID) sender, outbox retry,
  subscription registration, in‑app history.
- **Phase 7 — Deployment:** GitHub, Cloudflare Pages, Render, Supabase, env vars, backups,
  production security.
- **Phase 8 — Testing & launch:** end‑to‑end customer + admin flows, edge cases, mobile
  PWA install, public launch.

---

## 8. Security model (summary)

- All secrets in env (never in Git): `DATABASE_URL`, `JWT_SECRET`, `SUPABASE_*`,
  `VAPID_*`, `ADMIN_*` seed.
- CORS allow‑list = frontend origin only.
- Admin routes guarded by JWT (httpOnly cookie + Bearer).
- Server‑side price/total recomputation; client values ignored for money.
- Rate limiting on public order + auth endpoints (added in Phase 2/4).
- Guest orders protected by random `access_token`.
- Snapshots preserve order integrity; audit_logs record admin actions.
- Notifications are best‑effort and never block order writes.

---

## 9. What is delivered in THIS session (Phase 1)

- `docs/00-planning-and-architecture.md` (this file).
- **Backend foundation**: `backend/app/core/{config,database,security,exceptions}.py`,
  `backend/app/main.py`, `backend/app/models/base.py`, health/status routers,
  `backend/requirements.txt`, `backend/.env.example`, `backend/README.md`.
- **Frontend foundation**: Vite + React + TS scaffold, `vite-plugin-pwa` manifest,
  axios client, env config, route placeholders, `frontend/README.md`.
- **Root `README.md`** with run/test instructions (bash here, PowerShell on the user's PC).
- A smoke test proving the backend boots and `/api/v1/health` + `/restaurant/status`
  respond (using local SQLite, no Supabase needed).
