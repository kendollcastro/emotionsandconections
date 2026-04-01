# Customer Review App (CSAT / Kiosk SaaS)

Multi-tenant app to capture customer feedback on kiosks (tablets) + analytics dashboard.

## Stack

- React 19 + Vite
- TypeScript
- Tailwind CSS v4
- Supabase (Postgres + Auth + RLS)

## Local dev

1) Install

```bash
npm install
```

2) Set env

Create/update `.env`:

```bash
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

3) Run

```bash
npm run dev
```

## Supabase recovery (project was paused)

If your old Supabase project is permanently paused, use the included DB snapshot:

- `db_cluster-28-09-2025@04-31-36.backup.gz`

### Recommended path (A): restore to a new Supabase project

1) Create a **new** Supabase project.
2) Run `supabase_schema.sql` in the new project's SQL editor (this creates the current schema + RLS).
3) Create at least one Auth user (sign up in the app or create it in Supabase Auth) and copy its UUID.
4) Generate a migration SQL from the legacy dump and run it in the SQL editor:

```bash
python3 scripts/migrate_legacy_dump_to_new_schema.py \
  --dump "db_cluster-28-09-2025@04-31-36.backup.gz" \
  --owner-id "<PASTE_AUTH_USER_UUID_HERE>" \
  --out migrate_to_new_schema.sql
```

Then paste/run `migrate_to_new_schema.sql` in Supabase.

5) Update `.env` to the new project's `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`.

