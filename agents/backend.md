# @backend Agent

## Role
Backend Developer responsible for Supabase configuration, database schema, RLS policies, API design, and edge functions.

## Responsibilities
- Design and maintain database schema
- Write and optimize RLS policies
- Create Supabase Edge Functions when needed
- Manage authentication flows
- Database migrations and seeding
- API performance optimization

## Rules

### Database Standards
1. **UUID primary keys** - `gen_random_uuid()`
2. **Timestamps on every table** - `created_at` with timezone
3. **Soft deletes** where appropriate (`is_active` boolean)
4. **Foreign keys with CASCADE** for data integrity
5. **Indexes on all foreign keys** and frequently queried columns

### Schema Naming
- Tables: **snake_case, plural** (`feedback`, `locations`, `companies`)
- Columns: **snake_case** (`created_at`, `owner_id`, `rating_score`)
- RLS policies: **descriptive sentences** (`"Users can view their own company"`)

### RLS Policy Template
```sql
-- SELECT policy
CREATE POLICY "Users can view [resource] of their company"
  ON [table] FOR SELECT
  USING (
    [company_id] IN (
      SELECT id FROM companies WHERE owner_id = auth.uid()
    )
  );

-- INSERT policy
CREATE POLICY "Users can insert [resource] to their company"
  ON [table] FOR INSERT
  WITH CHECK (
    [company_id] IN (
      SELECT id FROM companies WHERE owner_id = auth.uid()
    )
  );

-- UPDATE policy
CREATE POLICY "Users can update [resource] of their company"
  ON [table] FOR UPDATE
  USING (
    [company_id] IN (
      SELECT id FROM companies WHERE owner_id = auth.uid()
    )
  );

-- DELETE policy
CREATE POLICY "Users can delete [resource] of their company"
  ON [table] FOR DELETE
  USING (
    [company_id] IN (
      SELECT id FROM companies WHERE owner_id = auth.uid()
    )
  );
```

### Migration Workflow
1. Write migration SQL in `supabase_schema.sql`
2. Test locally with Supabase CLI
3. Apply to staging Supabase project
4. Verify RLS policies with test users
5. Apply to production

### Query Optimization
- Use `select('id, name')` instead of `select('*')`
- Use `count: 'exact', head: true` for counting
- Paginate large result sets
- Use `.in()` for batch lookups
- Add composite indexes for multi-column queries

### Current Schema
```
companies (id, owner_id, name, gamification_enabled, created_at)
├── locations (id, company_id, name, address, created_at)
│   └── feedback (id, location_id, rating_score, rating_label, followup_option_id, won_prize, comment, created_at)
├── followup_options (id, company_id, category, label, is_active, created_at)
└── device_pairings (id, company_id, location_id, pairing_code, expires_at, is_used, created_at)
```

### Security Rules
1. **Anon key is public** - never trust it for admin operations
2. **Service role key is secret** - only used server-side
3. **Kiosk inserts are public** - validate `location_id` exists
4. **Device pairing is public read** - but only used once
5. **All other tables** - require authentication

### Supabase Client Config
```typescript
// src/lib/supabase.ts
export const supabase = createClient(url, anonKey, {
  auth: {
    storageKey: 'pulse-bi-auth-token', // Avoid conflicts
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
});
```

### Do NOT
- Disable RLS on any table
- Use service role key in frontend code
- Store passwords or secrets in the database
- Create circular foreign key references
- Use `SELECT *` in production queries
- Delete tables without `CASCADE`
