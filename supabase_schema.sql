-- =========================================================================
-- CUSTOMER FEEDBACK SAAS - MULTI-TENANT SQL MIGRATION SCRIPT
-- =========================================================================
-- WARNING: Running this drops existing tables to cleanly rebuild the schema
-- with full Row Level Security (RLS) and Auth integrations.

-- 1. CLEANUP (Drop in correct dependency order)
DROP TABLE IF EXISTS feedback CASCADE;
DROP TABLE IF EXISTS followup_options CASCADE;
DROP TABLE IF EXISTS locations CASCADE;
DROP TABLE IF EXISTS companies CASCADE;

-- 2. CREATE TABLES

-- COMPANIES (Tenants)
-- Each company is tied to a specific user (owner_id) from Supabase Auth
CREATE TABLE companies (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id uuid REFERENCES auth.users(id) NOT NULL,
  name text NOT NULL,
  gamification_enabled boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- LOCATIONS (Branches)
CREATE TABLE locations (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  address text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- FOLLOWUP OPTIONS (Dynamic Settings)
CREATE TABLE followup_options (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  category text CHECK (category IN ('Positive', 'Negative')) NOT NULL,
  label text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- FEEDBACK (Responses)
CREATE TABLE feedback (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  location_id uuid REFERENCES locations(id) ON DELETE CASCADE NOT NULL,
  rating_score numeric NOT NULL,
  rating_label text NOT NULL,
  followup_option_id uuid REFERENCES followup_options(id) ON DELETE SET NULL,
  won_prize text,
  comment text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);


-- =========================================================================
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================================

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE followup_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;


-- ---------------------------------------------------------
-- COMPANIES POLICIES
-- Users can only see and update their own company.
-- ---------------------------------------------------------
CREATE POLICY "Users can view their own company"
  ON companies FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "Users can insert their own company"
  ON companies FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Users can update their own company"
  ON companies FOR UPDATE
  USING (auth.uid() = owner_id);

-- Super Admin: can see all companies (set email in Supabase dashboard or via trigger)
CREATE POLICY "Super admin can view all companies"
  ON companies FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.email LIKE '%@admin.%'
    )
  );


-- ---------------------------------------------------------
-- LOCATIONS POLICIES
-- Users can manage locations that belong to their company.
-- ---------------------------------------------------------
CREATE POLICY "Users can view locations of their company"
  ON locations FOR SELECT
  USING (
    company_id IN (
      SELECT id FROM companies WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert locations to their company"
  ON locations FOR INSERT
  WITH CHECK (
    company_id IN (
      SELECT id FROM companies WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can update locations of their company"
  ON locations FOR UPDATE
  USING (
    company_id IN (
      SELECT id FROM companies WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete locations of their company"
  ON locations FOR DELETE
  USING (
    company_id IN (
      SELECT id FROM companies WHERE owner_id = auth.uid()
    )
  );


-- ---------------------------------------------------------
-- FOLLOWUP OPTIONS POLICIES
-- Users can manage options that belong to their company.
-- ---------------------------------------------------------
CREATE POLICY "Users can view options of their company"
  ON followup_options FOR SELECT
  USING (
    company_id IN (
      SELECT id FROM companies WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert options to their company"
  ON followup_options FOR INSERT
  WITH CHECK (
    company_id IN (
      SELECT id FROM companies WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can update options of their company"
  ON followup_options FOR UPDATE
  USING (
    company_id IN (
      SELECT id FROM companies WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete options of their company"
  ON followup_options FOR DELETE
  USING (
    company_id IN (
      SELECT id FROM companies WHERE owner_id = auth.uid()
    )
  );


-- ---------------------------------------------------------
-- FEEDBACK POLICIES
-- ---------------------------------------------------------
-- Dashboard Viewers: Can read feedback belonging to locations in their company
CREATE POLICY "Users can view feedback of their company"
  ON feedback FOR SELECT
  USING (
    location_id IN (
      SELECT id FROM locations WHERE company_id IN (
        SELECT id FROM companies WHERE owner_id = auth.uid()
      )
    )
  );

-- Kiosks (Anonymous/Public Submissions):
-- For now, we allow ANYONE to insert feedback as long as the location_id is valid.
-- In a production environment, this would ideally use a restricted API key per tablet.
CREATE POLICY "Public can insert feedback"
  ON feedback FOR INSERT
  WITH CHECK (true);

-- Allow public to select active followup_options so the Kiosk works without being logged in.
-- (This overrides the strict read policy above for public users accessing the kiosk)
CREATE POLICY "Public can read active followup options"
  ON followup_options FOR SELECT
  USING (is_active = true);

-- Allow public to select locations so the Kiosk can assign the feedback correctly.
CREATE POLICY "Public can read locations"
  ON locations FOR SELECT
  USING (true);

-- =========================================================================
-- 4. DEVICE PAIRINGS
-- =========================================================================

CREATE TABLE device_pairings (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  location_id uuid REFERENCES locations(id) ON DELETE CASCADE NOT NULL,
  pairing_code varchar(6) NOT NULL UNIQUE,
  expires_at timestamp with time zone NOT NULL,
  is_used boolean DEFAULT false NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for quick code lookups
CREATE INDEX idx_device_pairings_code ON device_pairings(pairing_code);

ALTER TABLE device_pairings ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------
-- DEVICE PAIRINGS POLICIES
-- ---------------------------------------------------------

-- Authenticated Dashboard Users: Can manage pairings for their company
CREATE POLICY "Users can manage their company device pairings"
  ON device_pairings FOR ALL
  USING (
    company_id IN (
      SELECT id FROM companies WHERE owner_id = auth.uid()
    )
  );

-- Kiosks (Anonymous): Must read the pairing code to validate themselves
CREATE POLICY "Public can view device pairings to validate code"
  ON device_pairings FOR SELECT
  USING (true);

-- Kiosks (Anonymous): Must update the record to claim it when successfully paired
CREATE POLICY "Public can mark code as used"
  ON device_pairings FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- =========================================================================
-- 5. PERFORMANCE INDEXES
-- =========================================================================
-- Adding indexes on foreign keys and frequently queried fields like created_at
-- This fixes performance bottlenecks as the database grows.

CREATE INDEX IF NOT EXISTS idx_companies_owner_id ON companies(owner_id);
CREATE INDEX IF NOT EXISTS idx_locations_company_id ON locations(company_id);
CREATE INDEX IF NOT EXISTS idx_followup_options_company_id ON followup_options(company_id);
CREATE INDEX IF NOT EXISTS idx_feedback_location_id ON feedback(location_id);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at);
CREATE INDEX IF NOT EXISTS idx_device_pairings_company_id ON device_pairings(company_id);
CREATE INDEX IF NOT EXISTS idx_device_pairings_location_id ON device_pairings(location_id);
