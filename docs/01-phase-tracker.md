# Phase Tracker

Live record of completed phases and remaining work (per blueprint §21).

## ✅ Phase 0 — Planning & Architecture (this session)
- Verified 2026 free-tier limits: Render sleep/pause, Supabase 7-day pause + no free backups, Cloudflare Pages unlimited static, Web Push vs FCM.
- Finalized stack and proposed folder structure.
- Designed normalized DB schema (UUID PKs, NUMERIC money, snapshots, enums).
- Documented complete order lifecycle and allowed status transitions.
- Deliverable: `docs/00-planning-and-architecture.md`.

## ✅ Phase 1 — Foundation (this session)
**Backend**
- `backend/app/core/config.py` — env-driven `Settings` (no hardcoded secrets).
- `backend/app/core/database.py` — DB-agnostic engine (SQLite local / Postgres prod), `get_db` dependency, `create_all`.
- `backend/app/core/security.py` — bcrypt hashing + JWT create/decode.
- `backend/app/core/exceptions.py` — unified `AppError` + handlers.
- `backend/app/models/{base,enums}.py` — `Base`, `TimestampMixin`, status enums.
- `backend/app/routers/{health,system}.py` — `/api/v1/health`, `/api/v1/restaurant/status`.
- `backend/app/main.py` — app factory, CORS, versioned prefix.
- `backend/requirements.txt`, `.env.example`, `backend/README.md`.
- **Verified:** `TestClient` smoke test (health + status) passes; deps install.

**Frontend**
- Vite + React + TS scaffold, `vite.config.ts` (PWA + `/api` dev proxy + `@` alias).
- `src/config/env.ts`, `src/api/{client,endpoints}.ts` — axios client + restaurant status call.
- `src/components/layout/{Navbar,Footer,Layout}.tsx`, `src/pages/{Home,Placeholder}.tsx`, `src/App.tsx`, mobile-first `styles/index.css`.
- `public/manifest.webmanifest` (via plugin), `public/robots.txt`, `public/icons/logo.svg`.
- **Verified:** `npm run build` succeeds (TS + PWA service worker generated).
- **Verified:** dev server proxies `/api/v1/restaurant/status` to the running backend.

## ✅ Phase 2 — Database & Backend Core (this session)
**Backend**
- ORM models (16 tables): `restaurant_settings` singleton, `admin_users`, `categories`, `products` (with `variants`/`addons`), `customers`, `customer_addresses`, `orders` (UUID PK, NUMERIC money, `idempotency_key` UNIQUE, `access_token`, JSONB snapshots), `order_items` (denormalized snapshots), `payments` (UPI pending until admin verifies), `notifications` (outbox), `push_subscriptions`, `coupons`, `audit_logs`. All enums as portable VARCHAR.
- Alembic: `alembic init`, `env.py` reads `DATABASE_URL` from app settings; initial migration `2f7380725c96` generated + applied (all 16 tables).
- Services: `settings.py` (singleton, `public_status`), `utils.py` (slugify), `pricing.py` (server-side price calc: variant + addons + coupon + delivery fee), `orders.py` (idempotent `create_order`, `transition_order` state machine, `track_order` with access-token), `auth.py` (admin auth + initial admin seed).
- Auth: `POST /auth/login` → JWT (bcrypt); `core/auth.py` `get_current_admin` dependency for all `/admin/*` routes.
- Routers: `auth.py`, `restaurant.py` (public `/status`, admin settings GET/PUT), `menu.py` (public `/menu`, `/categories`, `/products/{id}`; admin category/product CRUD), `orders.py` (public `POST /orders` with server-side pricing + `GET /orders/{number}` tracking; admin `GET /admin/orders` list, `GET /admin/orders/{id}`, `PATCH /admin/orders/{id}/status`, `GET /admin/orders/stats`).
- Startup seed (lifespan): `ensure_settings` + `ensure_initial_admin` (idempotent).
- **Verified:** full flow via FastAPI `TestClient` — login → create category/product (with variant + addon) → place COD order (server-side price: Large 249 + Extra Cheese 50 = 299×2 = 598) → track with access token → admin transition (ACCEPTED) → admin stats → invalid transition rejected (400) → re-track reflects new status → idempotency: same key returns same order/ID.

**Frontend** (unchanged — Phase 3)

## ⏳ Phase 3 — Customer Frontend (partially complete)
**Frontend**
- Typed API client (`src/api/endpoints.ts`): restaurant status, menu, categories, product detail, order creation, order tracking.
- Cart context (`src/state/cart.tsx`): localStorage-persisted cart, variant/addon-aware line items, subtotal.
- Pages: Home (real status chips + live bestsellers + categories from DB), Menu (category tabs + product grid, hash deep-linking), Product (variant/addon selection, required add-ons, quantity, add-to-cart), Cart (line items, quantities, subtotal), Checkout (customer/address/instructions, COD/UPI, idempotent order placement, UPI-pending notice, confirmation screen), Track (saved orders + status timeline + payment pill).
- Navbar with cart-count badge; React Router wiring; mobile-first CSS.
- **Verified:** `npm run build` passes (TS + PWA); all SPA routes serve; menu API returns seeded categories through the Vite proxy.
- **Pending / not yet done:** UPI QR/link + UTR submission UI (Phase 5), delivery radius/Maps links (Phase 5), admin dashboard (Phase 4).

## ✅ Phase 4 — Admin Dashboard (this session)
**Backend**
- `payments.py` router: `GET /admin/orders/{id}/payment` (payment details), `POST /admin/orders/{id}/payment/verify` (admin verifies/rejects UPI or COD — never auto-verified; syncs order payment status).
- Admin API surface (orders list/stats/get/status-transition, categories/products CRUD, settings) all verified via TestClient.

**Frontend**
- Auth context (`state/auth.tsx`): login (bcrypt JWT), token persisted, logout, AdminRead.
- Admin API client (`api/admin.ts`): typed admin endpoints.
- Protected shell (`components/admin/AdminShell.tsx`): dark sidebar layout, auth guard (redirect → login), nav (Overview/Orders/Payments/Products/Settings), user card + logout.
- Pages: Login (form + error), Dashboard (live KPIs + recent orders), Orders (status tabs + detail drawer + validated status-transition buttons), Payments (pending UPI list + UTR input + verify/reject), Products (category + product CRUD, availability toggle), Settings (restaurant config form).
- **Verified:** `npm run build` passes (TS + PWA); all admin routes serve 200; auth + stats + categories + product creation + settings update all verified via TestClient; invalid tokens rejected (401).

**Pending / not done:** Image upload via Supabase Storage (using `image_url` text field for now); Google Maps links (Phase 5); delivery eligibility + radius (Phase 5); in-app notifications (Phase 6).

## ✅ Phase 5 — Payments & Delivery (this session)
**Backend**
- `services/geo.py` — Haversine distance between restaurant (settings lat/lng) and customer.
- Delivery radius enforced server-side in `create_order`: rejects orders beyond `delivery_radius_km` when both positions are known; skipped when either is missing (admin always has the final say).
- Customer UTR submission: `POST /orders/{number}/payments/submit` (access-token gated) — records the UPI UTR; payment stays PENDING until admin verifies (verified manually).

**Frontend**
- Checkout: "Use my location" geolocation button (radius-aware order placement); UPI branch shows a QR code (client-side `qrcode`, offline) + UPI deep link + amount + UTR form.
- Track page: UTR submission form when payment is PENDING UPI.
- Admin order detail: "Navigate to customer" Google Maps link (lat/lng if known, else address search).
- UPI confirmation screen (`components/UpiQr.tsx`, `components/UpiConfirmation.tsx`).

**Verified end-to-end via live proxy:** order placed UPI (PENDING ₹398) → UTR submitted (recorded, still PENDING) → admin verifies → PAID (UTR kept) → radius check 422 beyond 5km → no-coords order allowed. `npm run build` passes.
**Pending / not done:** delivery-radius manual override UI (admin approve-anyway flow) is Phase 5/6; UPI ID default is empty — owner must set it in settings.

## ✅ Phase 6 — Notifications (this session)
**Backend**
- `services/push.py` — `send_push()` (pywebpush 2.5.0, VAPID, `aes128gcm`, never raises from the outbox; returns `sent`/`failed`/`not_configured`). Keys from settings (`VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`) — empty = not configured (no fake keys).
- `services/notifications.py` — `create_notification()` (durable outbox row) + `send_pending_for_order()` (sends to all registered subscriptions; marks SENT/FAILED/PENDING; never loses the order).
- `routers/push.py` — `GET /push/public-key` (public key + configured flag); `POST /push/subscriptions` (register/refresh by endpoint, idempotent, 201); `DELETE /push/subscriptions?endpoint=` (204).
- `routers/notifications.py` — `GET /orders/{number}/notifications` (access-token gated; in-app history).
- Wired into `create_order` (NEW_ORDER) + `transition_order` (STATUS_CHANGE) — failures never lose the order.
- `main.py` — both routers mounted under `/api/v1`.

**Frontend**
- `sw.ts` — custom service worker (vite-plugin-pwa `injectManifest`): precache SPA shell, `NetworkOnly` for `/api/*`, `push` event + `notificationclick` handlers (client navigation), offline-capable install.
- `lib/push.ts` — VAPID-key fetch, `Notification.requestPermission`, `pushManager.subscribe` (reuse existing sub), POST `/push/subscriptions`; `unsubscribeFromPush` removes both backend + browser subscription.
- `components/admin/PushSubscribeButton.tsx` — owner-side toggle in the admin sidebar (on/off/denied/not-configured/unsupported states).
- `api/endpoints.ts` — `getPushPublicKey`, `subscribePush`, `unsubscribePush`, `getOrderNotifications`.
- Track page — in-app notification history for the active order (access-token gated).
- `main.tsx` — auto-update service worker registration (`virtual:pwa-register`); Vite switched from `generateSW` to `injectManifest` so the custom `sw.ts` is used.

**Verified end-to-end via live proxy:** place order → NEW_ORDER notification PENDING → admin transition → STATUS_CHANGE PENDING → notification history (both rows, access-token gated, bad token → 404) → subscription register (201) → re-register same endpoint (201 refreshed). `npm run build` passes (TS + SW `sw.js` with push handlers + manifest precache).
**Pending / not done:** real VAPID keys are NOT configured (owner must generate them — see `backend/.env.example`; until then delivery is PENDING by design); outbox auto-retry job (documented, deferred); Supabase Realtime subscription (Phase 7/8 — not wired yet).

## ✅ Phase 6 — Menu & customer UI completion (this session)
**Seed & data**
- `backend/app/seed.py` — 6 products across 3 categories (Burgers ×2, Pizzas ×2, Beverages ×2), each with rich descriptions, `image_url` (frontend-relative), bestseller/veg flags, variants (Large/Double/Extra Cheese etc.) and add-ons. Categories carry their own image + description. Safe idempotent re-run; dev-only.
- 6 generated food images (~1.2 MB total) in `frontend/public/images/products/` (classic burger, veggie burger, margherita, pepperoni, cola, iced coffee).

**Frontend**
- New shared `components/FoodImage.tsx` — lazy `<img>` with graceful icon fallback (never a broken image) + overlay children support.
- Home — hero now has a real food image (masked, text still readable); bestseller cards show product images; category cards show tile image + description + item count.
- Menu — product cards show images (bestseller badge overlay).
- Product — detail media shows the real product image (eager, full-bleed, badges).
- Vite PWA — `globPatterns` now includes `.jpg/.jpeg/.png` so the images precache for offline use (14 entries, ~1.5 MB).
- Build + live proxy verified: all 6 products served with image URLs, images serve 200 via the preview.

## ✅ Phase 6 — Customer landing redesign (this session)
**Shell**
- Top navbar + dark footer removed — customer pages now float a dark pill bottom tab bar (`BottomNav.tsx` — Home / Menu / Cart / Track with live cart badge), matching the reference delivery-app look.

**Landing page (Home) — rebuilt to match the reference design**
- Sky-blue gradient header with location bar ("Home ⌄" + restaurant address from settings), Mahalaxmi logo + avatar, search bar (filters the recommended grid by name/description), VEG-only toggle switch.
- Live status chips (Open / closed, 5 km delivery, payment methods).
- Promo carousel (3 auto-rotating slides — Burgers / Pizzas / Beverages, each with food image, badge, headline, CTA → menu section, real dots).
- Category chips row (All + categories, image thumbnails, → menu deep-links).
- Filter chips (functional toggles: Under ₹250, Bestsellers, VEG, clear-all) + a working dropdown panel (Veg / Under ₹250 / Bestsellers checkboxes, reset).
- "RECOMMENDED" grid of food deal cards (image, veg/non-veg tag, bestseller badge, price, description) — sorted bestsellers first, real DB data only (no invented ratings/times/deals).
- All images lazy-loaded with graceful icon fallback.
- Verified: `npm run build` passes (TS + PWA precache 14 entries); live preview serves home/menu/product/cart/track at 200.

## ⏳ Phase 7 — Deployment
GitHub, Cloudflare Pages, Render, Supabase, env vars, `pg_dump` backup cron, production security.

## ⏳ Phase 8 — Testing & Launch
End-to-end customer + admin flows, edge cases, mobile PWA install, public launch.

## ✅ Phase 9 — Landing-page polish + end-to-end verification (this session)
**Landing polish (honest, real-data only)**
- Entrance animations (fade-rise on header/category row/filters/recommended; staggered deal-card entrance via `--i` custom property; `prefers-reduced-motion` respected).
- Accessibility: visible `:focus-visible` rings, search `:focus-within` glow.
- Proper 2-line clamp for deal-card descriptions; framed empty state.
- Promo banners removed completely (carousel + CSS + JS); top-section status chips and address block removed per owner request.

**End-to-end smoke (via live proxy, all green)**
- Customer flow: menu → product detail (variants/addons) → COD order (server-side pricing: Large 249 + Extra Cheese 50 = 299×2 = 598 + Cold Cola 60 = 658) → idempotent re-order (same key returns same order) → track with access token → bad token → 404 → notifications (NEW_ORDER + STATUS_CHANGE) → bad token → 404.
- Admin flow: admin login (JWT) → orders list → PLACED→ACCEPTED transition → customer tracking reflects it → admin stats; invalid transition rejected (422); admin products/settings reads; UPI payment loop: order PENDING → UTR submitted → admin verify → PAID (verified_by/at recorded) → tracking reflects PAID; push endpoint confirms unconfigured (no fake VAPID keys).
- `tsc --noEmit` clean; `npm run build` green (TS + PWA); all routes 200 (`/`, `/menu`, `/cart`, `/checkout`, `/track`).
