# SwiftFix Repairs

Production-ready mail-in smartphone repair platform. Customers get instant quotes, ship their device, and track repairs end-to-end. Staff manage intake, QC, shipping, and analytics from an operations dashboard.

**Ship it. Track it. Get it back fast.**

## Product

| Surface | Routes | Purpose |
|---------|--------|---------|
| Customer portal | `/`, `/start`, `/order/:orderNumber`, `/loyalty`, `/subscriptions` | Landing, order flow, tracking, retention |
| Admin dashboard | `/admin/login`, `/admin`, `/admin/tech-portal`, `/admin/sla`, `/admin/audit` | Operations, automation, observability |

## Architecture

pnpm monorepo with contract-first API design:

```
artifacts/
  api-server/        Express 5 API (port 8080)
  repair-dashboard/  Vite + React customer + admin SPA (port 25110)

lib/
  api-spec/          OpenAPI source of truth
  api-zod/           Generated Zod validators
  api-client-react/  Generated React Query hooks
  core/              Pricing engine + shipping stubs
  db/                Drizzle ORM + PostgreSQL schema
```

### Key packages

- **`@workspace/core`** — `getQuote()` pricing engine with device-tier labor margins, part multipliers, and DB-backed `pricing_rules`
- **`@workspace/db`** — Devices, repair types, orders, timeline events, pricing rules
- **`@workspace/api-spec`** — OpenAPI → Orval codegen for typed API clients

## Quick start (Small shop — 2 people)

### Prerequisites

- Node.js 20+ (24 recommended)
- pnpm 9+
- Docker (for local PostgreSQL — or managed Postgres)

### 1. Install + DB
```bash
pnpm install
docker compose up -d   # starts postgres + redis
cp .env.example .env   # edit ADMIN_TOKEN etc if desired
pnpm db:push
pnpm db:seed           # loads devices (lots of Samsung!), repair types, pricing, demo data
```

### 2. Run
```bash
pnpm dev
# Web: http://localhost:25110  (Start Repair / Track)
# API: http://localhost:8080/api
# Admin login: admin / swiftfix (or set ADMIN_USERNAME/PASSWORD)
```

Admin core: Dashboard → Intake → QC → Shipping. Search and quick status everywhere.

### Deploy (Phase 10)
- Docker ready: `Dockerfile.api`, `Dockerfile.web`, `docker-compose.prod.yml`
- Easy targets: Railway / Render / Fly.io (set DATABASE_URL, REDIS optional, ADMIN_TOKEN, SESSION_SECRET, AI_API_KEY if using smart classify).
- Env: see .env.example (STRIPE optional for payments; AI key optional for LLM classify).
- Migrations: `pnpm db:push` (or proper migrate in prod).
- Seed once on new DB.

Full turnkey for a small repair shop. See Phase 12 + ARCHITECTURE for final state.

### 1. Install dependencies

```bash
pnpm install
```

### 2. Start database

```bash
docker compose up -d
cp .env.example .env
```

### 3. Push schema and seed catalog

```bash
pnpm db:push
pnpm db:seed
```

Seeds **60+ devices** (iPhone 8–16, Samsung S/Note/A/Z, Pixel 6–9), **6 repair types**, and **pricing rules**.

### 4. Run the stack

```bash
pnpm dev
```

| Service | URL |
|---------|-----|
| Customer + Admin UI | http://localhost:25110 |
| API | http://localhost:8080/api |
| Health check | http://localhost:8080/api/healthz |

### Admin login (dev defaults)

- Username: `admin`
- Password: `swiftfix`

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Run API + frontend concurrently |
| `pnpm build` | Typecheck and build all packages |
| `pnpm typecheck` | Full workspace typecheck |
| `pnpm test` | Run pricing engine unit tests |
| `pnpm db:push` | Push Drizzle schema to PostgreSQL |
| `pnpm db:seed` | Seed devices, repairs, pricing rules |
| `pnpm codegen` | Regenerate API clients from OpenAPI spec |

## API endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/healthz` | — | Health check |
| GET | `/api/devices` | — | Device catalog |
| GET | `/api/repair-types` | — | Repair types |
| GET | `/api/devices/:id/repairs` | — | Repairs for a device |
| GET | `/api/pricing` | — | Instant quote |
| POST | `/api/orders` | — | Create order |
| GET | `/api/orders/track/:orderNumber` | — | Customer tracking |
| POST | `/api/auth/login` | — | Admin login |
| GET | `/api/orders` | Admin | List orders |
| GET | `/api/orders/stats` | Admin | Pipeline KPIs |
| PATCH | `/api/orders/:id/status` | Admin | Update status |
| PATCH | `/api/orders/:id/tracking` | Admin | Set return tracking |

## Pricing engine

```
total = partCost + labor + shipping + addOns
```

- Part costs by tier (OEM / Premium / Standard)
- Labor margins by device tier: premium, mainstream, budget, foldable
- Adjustable via `pricing_rules` table
- Prices frozen on order creation

## Environment variables

See [`.env.example`](.env.example). Required:

- `DATABASE_URL` — PostgreSQL connection string
- `PORT` — API server port (8080)

Optional:

- `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_TOKEN` — admin auth
- `SESSION_SECRET` — reserved for future session auth

## Development notes

- After OpenAPI changes: `pnpm codegen` before editing frontends/backends
- Drizzle dates → Zod: routes use `JSON.parse(JSON.stringify(data))` before `.parse()`
- Express route order: specific paths (`/orders/stats`) before parameterized (`/orders/:id`)

## Post-MVP features (Phase 2)

### Customer portal
- `/history` — Order lookup by email + one-click reorder
- `/cart` — Multi-device bulk checkout
- `/notifications` — In-app notification center
- `/warranty` — Warranty/return claims
- AI issue classifier on the order wizard (step 2)

### Admin dashboard
- `/admin/inventory` — Parts stock + low-stock alerts
- `/admin/technicians` — Technician roster
- `/admin/bulk` — Bulk status updates
- `/admin/support` — Customer support tickets

### API additions
- `POST /api/pricing/apply-promo` — Promo code validation
- `GET /api/pricing/rules` — Pricing rules list
- `POST /api/ai/classify` — AI repair type suggestion
- `POST /api/ai/qc-score` — QC scoring (admin)
- `GET /api/orders/history?email=` — Customer order history
- `POST /api/orders/bulk` — Multi-device checkout
- `PATCH /api/orders/bulk/status` — Bulk status update
- `PATCH /api/orders/:id/refund` — Partial refund
- `GET /api/inventory` — Parts inventory (admin)
- `POST /api/support/tickets` — Support tickets
- `GET /api/notifications` — Customer notifications
- `POST /api/warranty/claims` — Warranty claims
- `GET /api/metrics` — Prometheus metrics

### Infrastructure
- Redis in `docker-compose.yml` for quote caching
- GitHub Actions CI (`.github/workflows/ci.yml`)
- `pnpm security-audit` — Security checklist script

### Promo codes (seeded)
- `SWIFT10` — 10% off orders $50+
- `FLAT15` — $15 off orders $80+
- `VIP20` — 20% off (gold loyalty tier)

## Phase 3 — Automation & Retention

See [ARCHITECTURE.md](ARCHITECTURE.md) for full design details.

### Customer portal
- `/loyalty` — Points balance, tier, redemption
- `/subscriptions` — RepairPass Basic/Pro management
- `/profile` — Saved devices and addresses
- `/messages` — In-app messaging center
- PWA support for offline order tracking

### Admin dashboard
- `/admin/tech-portal` — Technician queues, leaderboards, daily targets
- `/admin/sla` — SLA breach flags + SLO dashboard
- `/admin/audit` — Immutable audit event viewer
- Enhanced `/admin/inventory` — Predictive forecast + CSV reorder export

### API additions
- `POST /api/ai/qc-score` — Rule + vision hybrid QC with DB persistence
- `GET /api/inventory/forecast`, `/api/inventory/reorder` — Predictive restocking
- `GET/POST /api/loyalty/*` — Loyalty program
- `GET/POST /api/subscriptions/*` — RepairPass subscriptions
- `GET /api/audit/events` — Audit trail
- `GET /api/technicians/queue/:id`, `/leaderboard` — Technician optimization
- `GET/POST /api/sla/*` — SLA enforcement
- `GET/PUT /api/profiles/:email`, `/api/messages/*` — Customer profiles + messaging
- `GET /api/observability/slo` — Error budgets and latency SLOs

### Demo account (seeded)
- Email: `demo@swiftfix.local`
- Profile with saved device/address for quick testing (no loyalty/sub features)

### RBAC roles
- `admin` / `swiftfix-admin-dev` — full access
- `tech` / `swiftfix-tech-dev` — technician portal (set `TECH_USERNAME`, `TECH_PASSWORD`)

## Phase 4 — Shipping, Admin Polish, Samsung Coverage (Small Shop Focus)

For a 2-person mail-in repair operation (no complex SaaS/tenant/B2B needed):

- **Shipping**: Customer wizard now captures full return address (street/city/state/zip) in step 4. Stored on order. Visible in order-track (with USPS link for tracking), admin order detail, admin shipping, dashboard list. Packing instructions component (printable) + enhanced ShippingLabelModal. Admin shipping page polished with search, address preview, one-click "Ship + Track" (sets tracking + status shipped). Shipping costs already calculated by speed and persisted.
- **Admin Dashboard**: Practical pipeline (intake/QC/ship). Status filters + new search by #/name/email/device. Quick links to details. Shipping info (tracking or "address on file") shown in lists. Details page surfaces full customer shipping address + controls for status/tracking. Sidebar keeps core flows prominent.
- **Samsung Galaxy**: Catalog expanded with 40+ models — full S8–S25 (incl. Ultras), Notes 8–20 Ultra, popular A-series (A10–A55), Z Fold/Flip generations. Device selector in wizard groups by brand with Samsung Galaxy listed first and highlighted ("our most popular"). Repair types cover screen/battery/charging/back glass/camera/diagnostic for all.

**Important (Post Full Audit)**: Loyalty, RepairPass, and all subscription/rewards features have been **completely removed** (DB tables, core logic, API routes, customer pages, components, seed data, nav links, tests). The platform is now focused exclusively on core repair operations for a small 2-person shop.

All core flows (pricing, AI classify on issues, orders, shipping, inventory, admin pipeline) remain intact and polished.

See ARCHITECTURE.md for details. (Advanced scaffolding like tenant/payments/ML remains in code but de-emphasized via nav and docs for daily small-shop use. Dark mode added globally.)

## Dark Mode, Animations & UI Polish
- Global light/dark toggle (sun/moon icon with spring animation) in customer nav and admin sidebar.
- Persisted in localStorage, respects system preference. All pages and components fully support both themes.
- **Smooth modern animations** (lightweight, performant):
  - Subtle page transitions (fade + slide on route change via Framer Motion).
  - Modal enter/exit (scale + fade on label preview).
  - Accordion FAQ expand/collapse (height + chevron rotate via shadcn/radix + tw-animate-css).
  - Buttons (active scale, hover lift).
  - Cards (hover elevation, shadow, subtle translate/scale on pricing, steps, supported devices, wizard selection cards, admin rows).
  - Theme toggle icon (spring rotate/scale crossfade).
  - Tables and interactive elements (row hovers with lift, staggered activity feed).
  - Visual device selection grid (animated brand-grouped cards with lift/tap feedback).
  - Tracking progress bar and timeline (animated fill and pulsing active step).
  - Home trust stats (entrance fade + counters).
  - All respect `prefers-reduced-motion` and work in dark mode. No jank or layout shift.
- **FAQ Accordion** on home page (positioned early after hero + trust for customer clarity). Uses the animated shadcn Accordion with the 6 key questions about process, time, safety, warranty, multiple issues, and tracking. Fully keyboard accessible.
- UI improvements: cleaner spacing, modern cards, consistent buttons/typography, better mobile, stronger home hero + Samsung emphasis, practical admin lists and quick actions.

## Phase 4 — Payments, ML, Multi-Tenant RBAC, E2E (Historical / Optional)

See [ARCHITECTURE.md](ARCHITECTURE.md) for full design.

### Payments (Stripe + Elements)
- Real Stripe Payment Intents (automatic PMs) + Subscriptions (RepairPass via prices) when `ENABLE_PAYMENTS=true` + keys.
- Client: `@stripe/stripe-js` + clientSecret confirm flow (Elements/Payment ready; demo uses test card 4242...).
- `POST /api/payments/create-intent` (returns clientSecret + publishableKey when live), `/confirm`, refunds, webhooks.
- Orders created unpaid; confirm step marks `isPaid` + audit.
- Admin `/admin/payments` refund console.

### Real ML (Grok / xAI + fallbacks)
- `AI_API_KEY` + `ENABLE_ML` (default on) enables LLM calls for classify (structured), QC (delta + recs), triage (priority + sentiment).
- Hybrid: embeddings/sentiment + rules when no key or flag off.
- Logs to `ml_predictions` / models. Endpoints `/api/ml/*`.

### Multi-Tenant RBAC
- Tenants + roles (OWNER/ADMIN/TECH/OPS/SUPPORT). JWT + legacy tokens.
- Tenant isolation on orders, payments, inventory, etc. (via middleware + req.tenant).
- Tenant switcher, `/api/tenants/*`, seeded default + users.

### E2E + CI
- Playwright (customer nav, admin login/payments/ml, expanded payments API flows incl. ML + confirm).
- `pnpm e2e`; CI runs on PRs + builds + smoke + db push/seed.

```bash
pnpm typecheck && pnpm test && pnpm build && pnpm security-audit
```

## Production & Deployment (Phases 5-10)

- Docker: `docker build -f Dockerfile.api -t swiftfix-api .` and `Dockerfile.web`.
- `docker compose -f docker-compose.prod.yml up --build`
- Deploy api + web independently (Railway, Render, Fly.io, etc.). Set secrets for STRIPE_*, AI_API_KEY, DATABASE_URL, JWT_SECRET, ADMIN_TOKEN etc.
- Observability: OTEL_ENABLED=true, structured pino logs, SLO at /api/observability/slo, per-tenant rate limits.
- All phases (4-10) implemented: payments+real ML (Grok), RBAC tenants, e2e Playwright, Docker+OTEL, B2B partner API, CX profiles/prefs, admin PO/audit tools, AI predictive+auto, SaaS tenant onboarding + hardening.

See ARCHITECTURE.md for details.

## Verification (after changes)

```bash
powershell -ExecutionPolicy Bypass -Command "pnpm run typecheck && pnpm test && pnpm build && pnpm security-audit"
# With DB (docker compose up -d):
# pnpm db:push && pnpm db:seed && pnpm e2e
```

## License

MIT