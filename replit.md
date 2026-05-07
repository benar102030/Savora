# QR Restaurant Ordering System

## Overview

A complete QR-based restaurant ordering system built as a pnpm monorepo. Customers scan a QR code at their table to view the menu and place orders. Kitchen staff manage orders in real-time. Admin manages everything from a dashboard.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5 + Pino logging
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec → React Query hooks + Zod schemas)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui + wouter
- **Build**: esbuild (CJS bundle for API server)

## Project Structure

```
artifacts/
  api-server/           — Express 5 REST API (port from $PORT)
  restaurant/           — React+Vite frontend (previewPath /)
lib/
  api-spec/             — openapi.yaml (source of truth)
  api-client-react/     — Orval-generated React Query hooks
  api-zod/              — Orval-generated Zod schemas
  db/                   — Drizzle ORM schema + db client
```

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Supabase Setup

- Copy `.env.example` to `.env`
- Put your Supabase Postgres connection string in `DATABASE_URL` or `SUPABASE_DB_URL`
- Keep `sslmode=require` in the connection string
- Run the schema push with `pnpm --filter @workspace/db run push`
- Start the API server, then run the restaurant frontend

## DB Schema (lib/db/src/schema/)

- `restaurant_tables` — table number, name, capacity, is_active, qr_code_url
- `categories` — name_ku/ar/en, icon, sort_order, is_active
- `menu_items` — category_id, name_ku/ar/en, description_ku/ar/en, price (numeric), image_url, preparation_time, is_available
- `employees` — name, role (admin/kitchen/waiter), phone, is_active
- `discount_codes` — code, type (percentage/fixed), value, max_uses, used_count, expires_at, is_active
- `orders` — table_id, status (new/preparing/ready/delivered/cancelled), total, discount fields, customer info
- `order_items` — order_id, menu_item_id, quantity, unit_price, notes

## API Routes (all under /api)

- `GET/POST /tables`, `PUT/DELETE /tables/:id`
- `GET/POST /categories`, `PUT/DELETE /categories/:id`
- `GET/POST /menu-items`, `GET/PUT/DELETE /menu-items/:id`
- `GET/POST /orders`, `GET /orders/:id`, `PUT /orders/:id/status`
- `GET/POST /employees`, `PUT/DELETE /employees/:id`
- `GET/POST /discounts`, `GET /discounts/validate/:code`, `PUT/DELETE /discounts/:id`
- `GET /reports/dashboard`, `GET /reports/today`

## Frontend Pages

- `/menu/:tableId` — Customer menu (scan QR → view → order → checkout)
- `/kitchen` — Kitchen panel (Kanban: New → Preparing → Ready → Delivered), auto-refresh 10s
- `/admin` — Admin dashboard with stats
- `/admin/menu` — Menu items CRUD
- `/admin/categories` — Categories CRUD
- `/admin/tables` — Tables CRUD + QR code generation
- `/admin/employees` — Employees CRUD
- `/admin/discounts` — Discount codes CRUD
- `/admin/reports` — Sales reports with charts

## Important Notes

- `lib/api-zod/src/index.ts` must ONLY export from `./generated/api` — not `./generated/types` (causes TS2308)
- Express 5: never use `return res.json()` pattern — use early `res.json(); return;` instead (TS7030)
- Price fields use `numeric` in DB (stored as strings), always cast with `Number(price)` in frontend
- Drizzle: cannot use `category: null` in select objects — use nested object select or flat query
- `useListOrders(params?, options?)` — first arg is params, second is options (not one combined object)
- `useValidateDiscount(code, options?)` — it's a Query hook not a Mutation
- Kitchen panel: avoid `previousOrderIds` in useEffect deps (causes render loop) — use functional `setPreviousOrderIds(prev => ...)`
- Language support: Kurdish (ku), Arabic (ar), English (en) with RTL for ku/ar
- Currency: IQD format via `formatIQD()` helper

## Seed Data

The database has been seeded with:
- 4 categories (Main Dishes, Fast Food, Drinks, Desserts)
- 11 menu items with real images from Unsplash
- 5 tables
- 3 employees
- 2 discount codes (WELCOME10 = 10% off, SAVE5000 = 5000 IQD off)
