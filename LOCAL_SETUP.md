# Local Setup (Windows / outside Replit)

This project was built for Replit (which auto-provisions Postgres). Running it locally requires a Postgres database.

## Quickest way (no install, free): Neon Postgres (recommended for now)

1. Go to https://neon.tech
2. Sign up / log in with GitHub (free tier is plenty).
3. Create a new Project (call it "swiftfix" or anything).
4. On the project page, copy the **Connection string** (the full `postgres://...` value, including the `?sslmode=...` part).
5. In this folder, open the `.env` file.
6. Replace the `DATABASE_URL=...` line with the string you copied.
7. Save.

Then run:
```powershell
pnpm --filter @workspace/db run push
pnpm --filter @workspace/db run seed
```

In two separate terminals:
```powershell
# Terminal 1 - API
pnpm dev:api

# Terminal 2 - Web UI
pnpm dev:web
```

Open http://localhost:25110 (or the port shown by Vite).

The frontend dev server proxies `/api` to the backend automatically.

## If you have / want Docker (best for true local)

We added `docker-compose.yml` for you.

```powershell
docker compose up -d
```

This starts Postgres on localhost:5432 with user=postgres, pass=postgres, db=swiftfix.

Then use this in `.env`:
```
DATABASE_URL=postgres://postgres:postgres@localhost:5432/swiftfix
```

Then the push + seed commands above.

To stop later: `docker compose down`

## Manual Postgres on Windows (no Docker, no cloud)

1. Download the official installer: https://www.postgresql.org/download/windows/
2. Run it. Use password `postgres` for the superuser.
3. It will create a database called `postgres` by default.
4. In `.env` use:
   ```
   DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres
   ```
5. Run the push + seed.

## After DB is ready

```powershell
# Create tables
pnpm --filter @workspace/db run push

# Load devices + repair types (required for the order wizard to work)
pnpm --filter @workspace/db run seed

# Start backend (port 8080)
pnpm dev:api

# Start frontend (port 25110, with /api proxy)
pnpm dev:web
```

Then open the web UI in your browser.

## Notes

- We added `dotenv` loading, Vite proxy for /api, port defaults, cross-platform fixes, and the seed script so this works outside Replit.
- The original repo had none of the local DB bootstrap files (that's why "no local files for it").
- Admin UI is at /admin (no login in this demo).
- Create an order at /order/new, then track it or manage in admin.

If you hit any error after putting a real DATABASE_URL, paste it here and I'll help.