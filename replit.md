# SwiftFix Repairs

Mail-in device repair service — customers order repairs online, ship their device, and track the entire repair process through a dashboard. iPhones + select Samsung models only, with 24–48 hr turnaround commitment.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/repair-dashboard run dev` — run the frontend (port 25110, proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (port 8080, serves `/api/*`)
- Frontend: React + Vite + Tailwind + shadcn/ui + wouter (port 25110, serves `/`)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec → React Query hooks + Zod schemas)
- Build: esbuild (CJS bundle for API)

## Where things live

- `lib/db/src/schema/index.ts` — DB schema (devices, repair_types, orders, timeline_events)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contract)
- `lib/api-zod/src/generated/` — Generated Zod schemas
- `lib/api-client-react/src/generated/api.ts` — Generated React Query hooks
- `artifacts/api-server/src/routes/` — API route handlers (catalog.ts, orders.ts)
- `artifacts/repair-dashboard/src/pages/` — Frontend pages
- `artifacts/repair-dashboard/src/index.css` — Theme tokens (electric blue + dark navy)

## Architecture decisions

- **Contract-first API**: OpenAPI spec → Orval codegen → typed hooks and Zod schemas. Never hand-write API types.
- **Date serialization**: Drizzle ORM returns `Date` objects; Zod schemas expect ISO strings. All routes use `JSON.parse(JSON.stringify(data))` before `.parse()` to coerce dates.
- **Pricing at write time**: Part cost, labor, and shipping are calculated and stored on the order at creation time — not recalculated on reads. Pricing config lives in `catalog.ts` and `orders.ts` (replicated to avoid cross-artifact imports).
- **Route order matters**: In `orders.ts`, `/orders/stats`, `/orders/activity`, and `/orders/track/:orderNumber` must be registered BEFORE `/orders/:id` to avoid Express matching `:id = "stats"`.
- **Status pipeline**: `pending → received → in_queue → in_repair → quality_check → completed → shipped`. Every status transition inserts a `timeline_events` row.

## Product

- **Public home** (`/`) — Landing page explaining the service, supported devices, how it works
- **Order wizard** (`/order/new`) — 4-step guided order creation: device → repair type → parts tier + shipping → contact info. Live pricing calculator on step 3.
- **Order tracking** (`/track/:orderNumber`) — Customer-facing real-time repair progress timeline. Also has a lookup form at `/track/lookup`.
- **Admin dashboard** (`/admin`) — Dark-sidebar layout with stats (total orders, active repairs, revenue, turnaround), pipeline breakdown by status, full orders list with status filter, recent activity feed.
- **Admin order detail** (`/admin/orders/:id`) — Full order info, pricing breakdown, status updater, return tracking number input, reverse-chronological timeline.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Do NOT add `avg_time_minutes` to repair_types seeding — that column doesn't exist in the DB schema.
- Drizzle Date → Zod string: always `s(data)` (= `JSON.parse(JSON.stringify(data))`) before Zod `.parse()`.
- Route registration order in Express matters — specific routes before parameterized ones.
- Run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec change before editing frontend/backend.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
