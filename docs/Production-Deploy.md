# Production Deploy

This project can run as one production web service: the Express API serves `/api/*`, and also serves the built React frontend from `artifacts/restaurant/dist/public`.

## Permanent Hosting

Use a real web host for permanent online access. The current Cloudflare
Tunnel/trycloudflare link is only for demos and can change or stop when the
local machine or tunnel process stops.

This repository is prepared for a single Docker web service. The Express API
serves `/api/*` and also serves the built React frontend.

Required runtime environment variables:

```env
NODE_ENV=production
JWT_SECRET=replace-with-a-long-random-secret
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require
```

Optional:

```env
PORT=8081
HOST=0.0.0.0
STATIC_DIR=/app/artifacts/restaurant/dist/public
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
ADMIN_API_KEY=
```

## Railway

1. Push this repository to GitHub.
2. Create a Railway project.
3. Add a PostgreSQL service, or use an existing Supabase `DATABASE_URL`.
4. Add a web service from the GitHub repository.
5. Railway will use `railway.json` and the root `Dockerfile`.
6. Set `NODE_ENV`, `JWT_SECRET`, and `DATABASE_URL`.
7. Do not set `PORT` unless you specifically want a fixed target port; the app
   reads Railway's provided `PORT` automatically.
8. Generate a Railway domain or connect your own domain.
9. Apply the SQL files in `supabase/migrations` to the production database.

## Render

1. Push this repository to GitHub.
2. Create a Render Web Service from the GitHub repository.
3. Choose Docker as the runtime/build type.
4. Set `NODE_ENV`, `JWT_SECRET`, and `DATABASE_URL`.
5. Render provides a public `.onrender.com` URL; you can also attach a custom
   domain.
6. Apply the SQL files in `supabase/migrations` to the production database.

## Demo Login

In production, demo fallback login is disabled. Create real employees in the database and use their username/password.
