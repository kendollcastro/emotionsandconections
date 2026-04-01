## Recovery to a new Supabase project (runbook)

This repo includes:
- `supabase_schema.sql` (current schema + RLS)
- `db_cluster-28-09-2025@04-31-36.backup.gz` (legacy DB dump snapshot)
- `scripts/migrate_legacy_dump_to_new_schema.py` (legacy → current schema migration generator)

### 1) Create a new Supabase project

In Supabase dashboard:
- Create project
- Save the **Project URL** + **anon public key**

### 2) Apply current schema

In the new project:
- SQL editor → run `supabase_schema.sql`

> Warning: this script includes `DROP TABLE IF EXISTS ... CASCADE`.

### 3) Create an Auth user (owner)

You need a real UUID from `auth.users` in the **new** project:
- Easiest: open the app and sign up/log in once after updating `.env` (step 6), or
- Supabase dashboard → Authentication → Users → create user

Copy the UUID.

### 4) Generate a migration SQL from the legacy dump

From repo root:

```bash
python3 scripts/migrate_legacy_dump_to_new_schema.py \
  --dump "db_cluster-28-09-2025@04-31-36.backup.gz" \
  --owner-id "<PASTE_AUTH_USER_UUID_HERE>" \
  --out migrate_to_new_schema.sql
```

### 5) Import the generated SQL into Supabase

Supabase dashboard → SQL editor:
- Paste and run `migrate_to_new_schema.sql`

### 6) Point the frontend to the new project

Update `.env`:
- `VITE_SUPABASE_URL=...`
- `VITE_SUPABASE_ANON_KEY=...`

Run:

```bash
npm run dev
```

### Notes / gotchas

- The legacy dump contains tables like `organizations`, `responses`, `surveys`. The current app uses `companies`, `feedback`, etc.
- Do **not** run the legacy dump directly on the new Supabase database (it includes role creation and will conflict).
- Storage objects are not covered here; if you had Storage buckets, restore them separately from Supabase Storage backups.

