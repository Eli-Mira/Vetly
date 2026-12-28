-- ============================================================================
-- VETLY Production PostgreSQL Schema & Security Hardening Migration
-- Migration: 0001_vetly_production_schema.sql
-- Target:    Supabase PostgreSQL 15+ (Egyptian PDPL Law No. 151 of 2020)
-- Security:  Zero-trust RLS (ENABLE + FORCE), REVOKE anon/public,
--            SECURITY DEFINER caregiver RBAC (Owner / Co-Owner / Sitter),
--            completed-only review enforcement, double-booking guard,
--            immutable identity/ownership triggers, SHA-256 transfer hashes,
--            append-only audit logs, and PDPL cascade erasure + tombstones.
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. CORE TABLES
-- ============================================================================

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name text NOT NULL CHECK (char_length(trim(first_name)) BETWEEN 1 AND 80),
  full_name text NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 1 AND 160),
  location text NOT NULL DEFAULT 'Sheikh Zayed, Giza' CHECK (char_length(trim(location)) BETWEEN 1 AND 160),
  phone text NOT NULL CHECK (phone ~ '^\+?[0-9\s-]{8,20}$'),
  email text NOT NULL CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  gender text CHECK (gender IS NULL OR gender IN ('Female', 'Male', 'Prefer not to say')),
  avatar_url text,
  lang text NOT NULL DEFAULT 'en' CHECK (lang IN ('en', 'ar')),
  seasonal_alerts_enabled boolean NOT NULL DEFAULT true,
  biometric_enabled boolean NOT NULL DEFAULT false,
  whatsapp_reminders_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  animal_type text NOT NULL CHECK (animal_type IN ('Dog', 'Cat', 'Bird', 'Rabbit', 'Hamster', 'Other')),
  breed text NOT NULL CHECK (char_length(trim(breed)) BETWEEN 1 AND 100),
  dob date,
  age_label text NOT NULL DEFAULT '',
  gender text NOT NULL CHECK (gender IN ('Male', 'Female')),
  weight_kg numeric(5, 2) NOT NULL CHECK (weight_kg > 0 AND weight_kg <= 120),
  healthy_min_kg numeric(5, 2) CHECK (healthy_min_kg IS NULL OR (healthy_min_kg > 0 AND healthy_min_kg <= 120)),
  healthy_max_kg numeric(5, 2) CHECK (
    healthy_max_kg IS NULL OR (
      healthy_max_kg > 0
      AND healthy_max_kg <= 120
      AND (healthy_min_kg IS NULL OR healthy_max_kg >= healthy_min_kg)
    )
  ),
  color text NOT NULL DEFAULT '',
  allergies text NOT NULL DEFAULT 'None',
  conditions text NOT NULL DEFAULT 'None',
  notes text,
  image_path text,
  lost_alert_active boolean NOT NULL DEFAULT false,
  weight_history jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(weight_history) = 'array'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.medical_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  record_type text NOT NULL CHECK (
    record_type IN ('Exam', 'Vaccine Sticker', 'Lab Report', 'Clinic Receipt', 'Handwritten Rx')
  ),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 200),
  record_date date NOT NULL,
  clinic_name text NOT NULL CHECK (char_length(trim(clinic_name)) BETWEEN 1 AND 160),
  vet_name text NOT NULL CHECK (char_length(trim(vet_name)) BETWEEN 1 AND 160),
  summary text NOT NULL CHECK (char_length(trim(summary)) BETWEEN 1 AND 4000),
  batch_number text,
  dosage text,
  next_due_date date,
  ocr_confidence text,
  storage_object_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.vaccinations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  medical_record_id uuid REFERENCES public.medical_records(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 160),
  date_administered date NOT NULL,
  next_due_date date NOT NULL CHECK (next_due_date >= date_administered),
  status text NOT NULL DEFAULT 'Up to Date' CHECK (status IN ('Up to Date', 'Due Soon', 'Overdue')),
  clinic_name text NOT NULL CHECK (char_length(trim(clinic_name)) BETWEEN 1 AND 160),
  vet_name text NOT NULL CHECK (char_length(trim(vet_name)) BETWEEN 1 AND 160),
  batch_number text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 200),
  dose text,
  category text NOT NULL CHECK (
    category IN ('Medication', 'Vaccine', 'Deworming', 'Flea & Tick', 'Meal', 'Grooming', 'Weigh-In', 'Custom')
  ),
  time_of_day text,
  due_date date,
  period text NOT NULL DEFAULT 'Upcoming' CHECK (period IN ('Morning', 'Afternoon', 'Evening', 'Upcoming')),
  schedule text NOT NULL DEFAULT 'Once' CHECK (schedule IN ('Once', 'Daily', 'Every X Hours', 'Weekly', 'Monthly')),
  channels text[] NOT NULL DEFAULT ARRAY['Local Push']::text[] CHECK (cardinality(channels) >= 1),
  notify_all_caregivers boolean NOT NULL DEFAULT true,
  timezone text NOT NULL DEFAULT 'Africa/Cairo',
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Given', 'Due Soon', 'Skipped')),
  last_logged_by text,
  last_logged_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.dose_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reminder_id uuid NOT NULL REFERENCES public.reminders(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  logged_by_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  logged_by_name text NOT NULL CHECK (char_length(trim(logged_by_name)) BETWEEN 1 AND 160),
  action text NOT NULL CHECK (action IN ('Given', 'ConfirmedSecondDose', 'Undone', 'Snoozed', 'Skipped')),
  is_double_dose_override boolean NOT NULL DEFAULT false,
  notes text,
  logged_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.clinics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 200),
  location text NOT NULL CHECK (char_length(trim(location)) BETWEEN 1 AND 160),
  address text NOT NULL CHECK (char_length(trim(address)) BETWEEN 1 AND 300),
  rating numeric(2, 1) NOT NULL DEFAULT 0.0 CHECK (rating >= 0 AND rating <= 5),
  reviews_count integer NOT NULL DEFAULT 0 CHECK (reviews_count >= 0),
  status text NOT NULL DEFAULT 'Open Now' CHECK (status IN ('Open Now', 'Closes Soon', '24/7 ER')),
  hours text NOT NULL,
  phone text NOT NULL,
  inspected boolean NOT NULL DEFAULT false,
  inspection_date date,
  services text[] NOT NULL DEFAULT '{}'::text[],
  accepted_animals text[] NOT NULL DEFAULT '{}'::text[],
  image_url text,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 160),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  specialty text NOT NULL CHECK (char_length(trim(specialty)) BETWEEN 1 AND 160),
  exp_years integer NOT NULL DEFAULT 0 CHECK (exp_years >= 0 AND exp_years <= 80),
  rating numeric(2, 1) NOT NULL DEFAULT 0.0 CHECK (rating >= 0 AND rating <= 5),
  reviews_count integer NOT NULL DEFAULT 0 CHECK (reviews_count >= 0),
  fee_egp integer NOT NULL CHECK (fee_egp >= 0),
  booking_fee_egp integer NOT NULL DEFAULT 0 CHECK (booking_fee_egp = 0),
  availability_window text NOT NULL DEFAULT 'Today' CHECK (availability_window IN ('Today', 'Tomorrow', 'This Week')),
  verified boolean NOT NULL DEFAULT false,
  syndicate_verified boolean NOT NULL DEFAULT false,
  license_no text NOT NULL CHECK (char_length(trim(license_no)) BETWEEN 3 AND 64),
  clinic_inspected boolean NOT NULL DEFAULT false,
  gender text NOT NULL CHECK (gender IN ('Male', 'Female')),
  animals_treated text[] NOT NULL DEFAULT '{}'::text[],
  about text NOT NULL DEFAULT '',
  education text[] NOT NULL DEFAULT '{}'::text[],
  services text[] NOT NULL DEFAULT '{}'::text[],
  avatar_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_ref text NOT NULL UNIQUE CHECK (booking_ref ~ '^VTL-[0-9]{4}-[A-Z0-9]{4,12}$'),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE RESTRICT,
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
  appointment_date date NOT NULL,
  appointment_time time NOT NULL,
  fee_egp integer NOT NULL CHECK (fee_egp >= 0),
  booking_fee_egp integer NOT NULL DEFAULT 0 CHECK (booking_fee_egp = 0),
  status text NOT NULL DEFAULT 'Upcoming' CHECK (status IN ('Upcoming', 'Confirmed', 'Completed', 'Cancelled')),
  vet_questions text[] NOT NULL DEFAULT '{}'::text[],
  cancelled_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL UNIQUE REFERENCES public.appointments(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pet_type text NOT NULL CHECK (pet_type IN ('Dog', 'Cat', 'Bird', 'Rabbit', 'Hamster', 'Other')),
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL CHECK (char_length(trim(comment)) BETWEEN 3 AND 2000),
  visit_verified boolean NOT NULL DEFAULT true CHECK (visit_verified = true),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.caregivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  caregiver_user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 1 AND 120),
  role text NOT NULL CHECK (role IN ('Owner', 'Co-Owner', 'Temporary Sitter')),
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Revoked')),
  expires_at timestamptz,
  guest_pass boolean NOT NULL DEFAULT false,
  guest_token_hash text UNIQUE CHECK (guest_token_hash IS NULL OR guest_token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (role <> 'Owner' OR caregiver_user_id = owner_id),
  CHECK (role <> 'Temporary Sitter' OR expires_at IS NOT NULL),
  CHECK (NOT guest_pass OR guest_token_hash IS NOT NULL)
);

CREATE TABLE public.check_ins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  caregiver_id uuid REFERENCES public.caregivers(id) ON DELETE SET NULL,
  actor_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  caregiver_name text NOT NULL CHECK (char_length(trim(caregiver_name)) BETWEEN 1 AND 120),
  action text NOT NULL CHECK (char_length(trim(action)) BETWEEN 1 AND 280),
  checked_in_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.vet_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  pin_protected boolean NOT NULL DEFAULT false,
  pin_salt text CHECK (
    (NOT pin_protected AND pin_salt IS NULL)
    OR (pin_protected AND char_length(pin_salt) >= 32)
  ),
  pin_hash text CHECK (
    (NOT pin_protected AND pin_hash IS NULL)
    OR (pin_protected AND pin_hash ~ '^[0-9a-f]{64}$')
  ),
  included_sections text[] NOT NULL CHECK (cardinality(included_sections) >= 1),
  expires_in text NOT NULL CHECK (expires_in IN ('24 Hours', '7 Days', 'One-Time View')),
  expires_at timestamptz NOT NULL,
  one_time_consumed_at timestamptz,
  revoked boolean NOT NULL DEFAULT false,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at)
);

CREATE TABLE public.saved_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (label IN ('Home', 'Work', 'Other')),
  area text NOT NULL CHECK (char_length(trim(area)) BETWEEN 1 AND 160),
  street text NOT NULL CHECK (char_length(trim(street)) BETWEEN 1 AND 240),
  building text NOT NULL CHECK (char_length(trim(building)) BETWEEN 1 AND 120),
  details text,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (
    type IN (
      'booking_confirmation',
      'appointment_reminder',
      'rescheduled',
      'cancelled',
      'review_reminder',
      'vaccination_reminder',
      'announcement'
    )
  ),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 200),
  description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 1 AND 1000),
  route text NOT NULL CHECK (route ~ '^/[a-zA-Z0-9_-][a-zA-Z0-9/_-]*$' AND route NOT LIKE '%..%'),
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.consent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  consent_type text NOT NULL CHECK (
    consent_type IN (
      'privacy_policy',
      'terms_of_service',
      'cross_border_transfer',
      'whatsapp_reminders',
      'health_data_processing',
      'marketing'
    )
  ),
  policy_version text NOT NULL CHECK (char_length(trim(policy_version)) BETWEEN 1 AND 32),
  granted boolean NOT NULL,
  ip_hash text CHECK (ip_hash IS NULL OR ip_hash ~ '^[0-9a-f]{64}$'),
  user_agent_summary text,
  recorded_at timestamptz NOT NULL DEFAULT now()
);

-- Append-only compliance audit log (must never store raw PII in metadata).
-- No FK cascade on actor_user_id so PDPL account deletion preserves non-PII audit trail.
CREATE TABLE public.audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_user_id uuid,
  action text NOT NULL CHECK (char_length(trim(action)) BETWEEN 1 AND 120),
  entity_type text NOT NULL CHECK (char_length(trim(entity_type)) BETWEEN 1 AND 80),
  entity_id text NOT NULL CHECK (char_length(trim(entity_id)) BETWEEN 1 AND 120),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- PDPL Law No. 151 of 2020 right-to-erasure proof ledger (SHA-256 hash only, zero PII).
CREATE TABLE public.erased_user_tombstones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id_hash text NOT NULL UNIQUE CHECK (user_id_hash ~ '^[0-9a-f]{64}$'),
  erasure_reason text NOT NULL DEFAULT 'pdpl_law_151_user_request',
  requested_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz NOT NULL DEFAULT now(),
  retention_until timestamptz NOT NULL DEFAULT (now() + interval '5 years')
);

-- ============================================================================
-- 2. INDEXES & CONCURRENCY GUARDS
-- ============================================================================

CREATE INDEX idx_pets_owner_id ON public.pets (owner_id);
CREATE INDEX idx_medical_records_pet_id ON public.medical_records (pet_id);
CREATE INDEX idx_medical_records_owner_id ON public.medical_records (owner_id);
CREATE INDEX idx_vaccinations_pet_id ON public.vaccinations (pet_id);
CREATE INDEX idx_reminders_pet_id ON public.reminders (pet_id);
CREATE INDEX idx_dose_logs_reminder_id ON public.dose_logs (reminder_id);
CREATE INDEX idx_dose_logs_pet_id ON public.dose_logs (pet_id);
CREATE INDEX idx_doctors_clinic_id ON public.doctors (clinic_id);
CREATE INDEX idx_appointments_user_id ON public.appointments (user_id);
CREATE INDEX idx_appointments_pet_id ON public.appointments (pet_id);
CREATE INDEX idx_appointments_doctor_id ON public.appointments (doctor_id);
CREATE INDEX idx_reviews_doctor_id ON public.reviews (doctor_id);
CREATE INDEX idx_reviews_user_id ON public.reviews (user_id);
CREATE INDEX idx_caregivers_pet_user_active ON public.caregivers (pet_id, caregiver_user_id) WHERE status = 'Active';
CREATE INDEX idx_caregivers_owner_id ON public.caregivers (owner_id);
CREATE INDEX idx_check_ins_pet_id ON public.check_ins (pet_id, checked_in_at DESC);
CREATE INDEX idx_vet_transfers_pet_id ON public.vet_transfers (pet_id);
CREATE INDEX idx_saved_addresses_user_id ON public.saved_addresses (user_id);
CREATE INDEX idx_notifications_user_unread ON public.notifications (user_id, created_at DESC) WHERE read = false;
CREATE INDEX idx_consent_records_user_id ON public.consent_records (user_id, recorded_at DESC);
CREATE INDEX idx_audit_logs_actor_created ON public.audit_logs (actor_user_id, created_at DESC);

-- Prevent double-booking the same doctor slot unless the prior booking was cancelled.
CREATE UNIQUE INDEX idx_appointments_no_double_booking
  ON public.appointments (doctor_id, appointment_date, appointment_time)
  WHERE status <> 'Cancelled';

-- Prevent duplicate active caregiver grants for the same registered user on the same pet.
CREATE UNIQUE INDEX idx_caregivers_unique_active_member
  ON public.caregivers (pet_id, caregiver_user_id)
  WHERE caregiver_user_id IS NOT NULL AND status = 'Active';

-- Guarantee at most one default saved address per user.
CREATE UNIQUE INDEX idx_saved_addresses_one_default
  ON public.saved_addresses (user_id)
  WHERE is_default = true;

-- ============================================================================
-- 3. SECURITY DEFINER CAREGIVER RBAC & PDPL ERASURE HELPERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.pet_access_role(
  p_pet_id uuid,
  p_user_id uuid DEFAULT (SELECT auth.uid())
)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_owner_id uuid;
  v_role text;
BEGIN
  IF p_pet_id IS NULL OR p_user_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT p.owner_id INTO v_owner_id
  FROM public.pets p
  WHERE p.id = p_pet_id;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF v_owner_id = p_user_id THEN
    RETURN 'Owner';
  END IF;

  SELECT c.role INTO v_role
  FROM public.caregivers c
  WHERE c.pet_id = p_pet_id
    AND c.caregiver_user_id = p_user_id
    AND c.status = 'Active'
    AND (c.expires_at IS NULL OR c.expires_at > now())
  ORDER BY CASE c.role
    WHEN 'Owner' THEN 1
    WHEN 'Co-Owner' THEN 2
    WHEN 'Temporary Sitter' THEN 3
    ELSE 4
  END
  LIMIT 1;

  RETURN v_role;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_pet_owner(p_pet_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.pet_access_role(p_pet_id, (SELECT auth.uid())) = 'Owner';
$$;

CREATE OR REPLACE FUNCTION public.can_read_pet(p_pet_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.pet_access_role(p_pet_id, (SELECT auth.uid())) IN ('Owner', 'Co-Owner', 'Temporary Sitter');
$$;

CREATE OR REPLACE FUNCTION public.can_edit_pet_medical(p_pet_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.pet_access_role(p_pet_id, (SELECT auth.uid())) IN ('Owner', 'Co-Owner');
$$;

CREATE OR REPLACE FUNCTION public.can_log_pet_care(p_pet_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.pet_access_role(p_pet_id, (SELECT auth.uid())) IN ('Owner', 'Co-Owner', 'Temporary Sitter');
$$;

-- PDPL Law No. 151 of 2020 right-to-erasure RPC: records non-PII SHA-256 tombstone,
-- writes an append-only non-PII audit entry, and cascades deletion of user data.
CREATE OR REPLACE FUNCTION public.erase_my_account(
  p_reason text DEFAULT 'pdpl_law_151_user_request'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_hash text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to erase account' USING ERRCODE = '42501';
  END IF;

  v_hash := encode(digest(v_uid::text, 'sha256'), 'hex');

  INSERT INTO public.erased_user_tombstones (user_id_hash, erasure_reason)
  VALUES (v_hash, COALESCE(NULLIF(left(trim(p_reason), 120), ''), 'pdpl_law_151_user_request'))
  ON CONFLICT (user_id_hash) DO NOTHING;

  INSERT INTO public.audit_logs (actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    NULL,
    'pdpl_account_erased',
    'profile_tombstone',
    v_hash,
    jsonb_build_object('reason', COALESCE(NULLIF(left(trim(p_reason), 120), ''), 'pdpl_law_151_user_request'))
  );

  DELETE FROM public.profiles WHERE id = v_uid;
END;
$$;

-- ============================================================================
-- 4. INTEGRITY, IMMUTABILITY & COMPLIANCE TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- Prevent mutation of identity, ownership, creation, and verification columns.
CREATE OR REPLACE FUNCTION public.prevent_immutable_column_changes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_col text;
  v_old text;
  v_new text;
BEGIN
  FOREACH v_col IN ARRAY TG_ARGV LOOP
    EXECUTE format('SELECT ($1).%I::text, ($2).%I::text', v_col, v_col)
      INTO v_old, v_new
      USING OLD, NEW;
    IF v_old IS DISTINCT FROM v_new THEN
      RAISE EXCEPTION 'Column %.% is immutable and cannot be modified', TG_TABLE_NAME, v_col
        USING ERRCODE = '22023';
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;

-- Prevent authenticated clients from tampering with appointment fees or self-promoting to Completed.
CREATE OR REPLACE FUNCTION public.enforce_appointment_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_doc_fee integer;
  v_jwt_role text := COALESCE(current_setting('request.jwt.claim.role', true), current_user);
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT fee_egp INTO v_doc_fee
    FROM public.doctors
    WHERE id = NEW.doctor_id AND is_active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Selected doctor is unavailable' USING ERRCODE = '23503';
    END IF;

    NEW.fee_egp := v_doc_fee;
    NEW.booking_fee_egp := 0;

    IF v_jwt_role = 'authenticated' AND NEW.status <> 'Upcoming' THEN
      RAISE EXCEPTION 'New bookings must start in Upcoming status' USING ERRCODE = '42501';
    END IF;
    IF v_jwt_role = 'authenticated' AND NEW.completed_at IS NOT NULL THEN
      RAISE EXCEPTION 'Only clinic verification can mark appointments completed' USING ERRCODE = '42501';
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF v_jwt_role = 'authenticated' THEN
      IF NEW.fee_egp IS DISTINCT FROM OLD.fee_egp THEN
        RAISE EXCEPTION 'Appointment fee_egp cannot be modified by client' USING ERRCODE = '42501';
      END IF;
      IF NEW.completed_at IS DISTINCT FROM OLD.completed_at THEN
        RAISE EXCEPTION 'Only clinic verification can set completed_at' USING ERRCODE = '42501';
      END IF;
      IF NEW.status = 'Completed' AND OLD.status <> 'Completed' THEN
        RAISE EXCEPTION 'Only clinic verification (service_role) can mark an appointment Completed' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Prevent cross-pet FK tampering on dose_logs and check_ins.
CREATE OR REPLACE FUNCTION public.enforce_dose_log_pet_match()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_rem_pet uuid;
BEGIN
  SELECT pet_id INTO v_rem_pet FROM public.reminders WHERE id = NEW.reminder_id;
  IF NOT FOUND OR v_rem_pet IS DISTINCT FROM NEW.pet_id THEN
    RAISE EXCEPTION 'dose_logs.reminder_id must belong to dose_logs.pet_id' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_check_in_caregiver_pet_match()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_cg_pet uuid;
BEGIN
  IF NEW.caregiver_id IS NOT NULL THEN
    SELECT pet_id INTO v_cg_pet FROM public.caregivers WHERE id = NEW.caregiver_id;
    IF NOT FOUND OR v_cg_pet IS DISTINCT FROM NEW.pet_id THEN
      RAISE EXCEPTION 'check_ins.caregiver_id must belong to check_ins.pet_id' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Enforce that every review corresponds to a Completed appointment for the same user & doctor.
CREATE OR REPLACE FUNCTION public.enforce_completed_appointment_review()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_appt record;
BEGIN
  SELECT id, user_id, doctor_id, status
  INTO v_appt
  FROM public.appointments
  WHERE id = NEW.appointment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cannot review without a valid appointment' USING ERRCODE = '23503';
  END IF;

  IF v_appt.status <> 'Completed' THEN
    RAISE EXCEPTION 'Reviews are allowed only after the appointment is Completed' USING ERRCODE = '23514';
  END IF;

  IF v_appt.user_id <> NEW.user_id OR v_appt.doctor_id <> NEW.doctor_id THEN
    RAISE EXCEPTION 'Review user_id and doctor_id must match the completed appointment' USING ERRCODE = '42501';
  END IF;

  NEW.visit_verified := true;
  RETURN NEW;
END;
$$;

-- Ensure pet child rows always carry the true pets.owner_id (prevents cross-tenant spoofing).
CREATE OR REPLACE FUNCTION public.enforce_pet_owner_match()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_pet_owner uuid;
BEGIN
  SELECT owner_id INTO v_pet_owner
  FROM public.pets
  WHERE id = NEW.pet_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Referenced pet does not exist' USING ERRCODE = '23503';
  END IF;

  IF NEW.owner_id IS DISTINCT FROM v_pet_owner THEN
    RAISE EXCEPTION 'owner_id must match the owning profile of pet_id' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

-- Ensure reminder updates by a Temporary Sitter only modify dose-logging status fields.
CREATE OR REPLACE FUNCTION public.enforce_sitter_reminder_update_scope()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role text := public.pet_access_role(OLD.pet_id, (SELECT auth.uid()));
BEGIN
  IF v_role = 'Temporary Sitter' THEN
    IF NEW.title IS DISTINCT FROM OLD.title
      OR NEW.dose IS DISTINCT FROM OLD.dose
      OR NEW.category IS DISTINCT FROM OLD.category
      OR NEW.time_of_day IS DISTINCT FROM OLD.time_of_day
      OR NEW.due_date IS DISTINCT FROM OLD.due_date
      OR NEW.period IS DISTINCT FROM OLD.period
      OR NEW.schedule IS DISTINCT FROM OLD.schedule
      OR NEW.channels IS DISTINCT FROM OLD.channels
      OR NEW.notify_all_caregivers IS DISTINCT FROM OLD.notify_all_caregivers
      OR NEW.timezone IS DISTINCT FROM OLD.timezone
    THEN
      RAISE EXCEPTION 'Temporary Sitters may only update reminder status and dose log metadata'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Block UPDATE and DELETE on strictly append-only compliance tables.
CREATE OR REPLACE FUNCTION public.prevent_append_only_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'Table % is append-only; % is prohibited', TG_TABLE_NAME, TG_OP
    USING ERRCODE = '42501';
END;
$$;

-- updated_at triggers
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_pets_updated_at BEFORE UPDATE ON public.pets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_medical_records_updated_at BEFORE UPDATE ON public.medical_records
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_vaccinations_updated_at BEFORE UPDATE ON public.vaccinations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_reminders_updated_at BEFORE UPDATE ON public.reminders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_clinics_updated_at BEFORE UPDATE ON public.clinics
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_doctors_updated_at BEFORE UPDATE ON public.doctors
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_appointments_updated_at BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_reviews_updated_at BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_caregivers_updated_at BEFORE UPDATE ON public.caregivers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_saved_addresses_updated_at BEFORE UPDATE ON public.saved_addresses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Immutable column triggers
CREATE TRIGGER trg_profiles_immutable BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_column_changes('id', 'created_at');
CREATE TRIGGER trg_pets_immutable BEFORE UPDATE ON public.pets
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_column_changes('id', 'owner_id', 'created_at');
CREATE TRIGGER trg_medical_records_immutable BEFORE UPDATE ON public.medical_records
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_column_changes('id', 'pet_id', 'owner_id', 'created_at');
CREATE TRIGGER trg_vaccinations_immutable BEFORE UPDATE ON public.vaccinations
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_column_changes('id', 'pet_id', 'owner_id', 'created_at');
CREATE TRIGGER trg_reminders_immutable BEFORE UPDATE ON public.reminders
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_column_changes('id', 'pet_id', 'owner_id', 'created_at');
CREATE TRIGGER trg_appointments_immutable BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_column_changes(
    'id', 'booking_ref', 'user_id', 'pet_id', 'doctor_id', 'clinic_id', 'booking_fee_egp', 'created_at'
  );
CREATE TRIGGER trg_reviews_immutable BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_column_changes(
    'id', 'appointment_id', 'doctor_id', 'user_id', 'visit_verified', 'created_at'
  );
CREATE TRIGGER trg_caregivers_immutable BEFORE UPDATE ON public.caregivers
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_column_changes('id', 'pet_id', 'owner_id', 'created_at');
CREATE TRIGGER trg_vet_transfers_immutable BEFORE UPDATE ON public.vet_transfers
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_column_changes(
    'id', 'pet_id', 'owner_id', 'token_hash', 'pin_salt', 'pin_hash', 'created_at'
  );
CREATE TRIGGER trg_saved_addresses_immutable BEFORE UPDATE ON public.saved_addresses
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_column_changes('id', 'user_id', 'created_at');
CREATE TRIGGER trg_notifications_immutable BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_column_changes('id', 'user_id', 'type', 'route', 'created_at');

-- Domain enforcement triggers
CREATE TRIGGER trg_appointments_integrity BEFORE INSERT OR UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_appointment_integrity();
CREATE TRIGGER trg_dose_logs_pet_match BEFORE INSERT ON public.dose_logs
  FOR EACH ROW EXECUTE FUNCTION public.enforce_dose_log_pet_match();
CREATE TRIGGER trg_check_ins_caregiver_pet_match BEFORE INSERT ON public.check_ins
  FOR EACH ROW EXECUTE FUNCTION public.enforce_check_in_caregiver_pet_match();
CREATE TRIGGER trg_reviews_completed_only BEFORE INSERT OR UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.enforce_completed_appointment_review();

CREATE TRIGGER trg_medical_records_owner_match BEFORE INSERT ON public.medical_records
  FOR EACH ROW EXECUTE FUNCTION public.enforce_pet_owner_match();
CREATE TRIGGER trg_vaccinations_owner_match BEFORE INSERT ON public.vaccinations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_pet_owner_match();
CREATE TRIGGER trg_reminders_owner_match BEFORE INSERT ON public.reminders
  FOR EACH ROW EXECUTE FUNCTION public.enforce_pet_owner_match();
CREATE TRIGGER trg_caregivers_owner_match BEFORE INSERT ON public.caregivers
  FOR EACH ROW EXECUTE FUNCTION public.enforce_pet_owner_match();
CREATE TRIGGER trg_vet_transfers_owner_match BEFORE INSERT ON public.vet_transfers
  FOR EACH ROW EXECUTE FUNCTION public.enforce_pet_owner_match();

CREATE TRIGGER trg_reminders_sitter_scope BEFORE UPDATE ON public.reminders
  FOR EACH ROW EXECUTE FUNCTION public.enforce_sitter_reminder_update_scope();

-- Append-only ledger triggers
CREATE TRIGGER trg_audit_logs_append_only BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_append_only_mutation();
CREATE TRIGGER trg_erased_tombstones_append_only BEFORE UPDATE OR DELETE ON public.erased_user_tombstones
  FOR EACH ROW EXECUTE FUNCTION public.prevent_append_only_mutation();
-- Consent, dose_logs, and check_ins prohibit UPDATE (DELETE allowed only via FK CASCADE on PDPL erasure)
CREATE TRIGGER trg_consent_records_no_update BEFORE UPDATE ON public.consent_records
  FOR EACH ROW EXECUTE FUNCTION public.prevent_append_only_mutation();
CREATE TRIGGER trg_dose_logs_no_update BEFORE UPDATE ON public.dose_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_append_only_mutation();
CREATE TRIGGER trg_check_ins_no_update BEFORE UPDATE ON public.check_ins
  FOR EACH ROW EXECUTE FUNCTION public.prevent_append_only_mutation();

-- ============================================================================
-- 5. ROW-LEVEL SECURITY (ENABLE + FORCE ON EVERY TABLE)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;

ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets FORCE ROW LEVEL SECURITY;

ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records FORCE ROW LEVEL SECURITY;

ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaccinations FORCE ROW LEVEL SECURITY;

ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders FORCE ROW LEVEL SECURITY;

ALTER TABLE public.dose_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dose_logs FORCE ROW LEVEL SECURITY;

ALTER TABLE public.clinics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinics FORCE ROW LEVEL SECURITY;

ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors FORCE ROW LEVEL SECURITY;

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments FORCE ROW LEVEL SECURITY;

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews FORCE ROW LEVEL SECURITY;

ALTER TABLE public.caregivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.caregivers FORCE ROW LEVEL SECURITY;

ALTER TABLE public.check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.check_ins FORCE ROW LEVEL SECURITY;

ALTER TABLE public.vet_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vet_transfers FORCE ROW LEVEL SECURITY;

ALTER TABLE public.saved_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_addresses FORCE ROW LEVEL SECURITY;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications FORCE ROW LEVEL SECURITY;

ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records FORCE ROW LEVEL SECURITY;

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs FORCE ROW LEVEL SECURITY;

ALTER TABLE public.erased_user_tombstones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.erased_user_tombstones FORCE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 5.1 profiles
-- ----------------------------------------------------------------------------
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()));

CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY profiles_delete_own ON public.profiles
  FOR DELETE TO authenticated
  USING (id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 5.2 pets (Owner full CRUD; Co-Owner SELECT + UPDATE; Sitter SELECT only)
-- ----------------------------------------------------------------------------
CREATE POLICY pets_select_authorized ON public.pets
  FOR SELECT TO authenticated
  USING (public.can_read_pet(id));

CREATE POLICY pets_insert_owner ON public.pets
  FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()));

CREATE POLICY pets_update_owner_or_coowner ON public.pets
  FOR UPDATE TO authenticated
  USING (public.can_edit_pet_medical(id))
  WITH CHECK (public.can_edit_pet_medical(id));

CREATE POLICY pets_delete_owner ON public.pets
  FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 5.3 medical_records (Owner + Co-Owner; Owner deletes; Sitters excluded)
-- ----------------------------------------------------------------------------
CREATE POLICY medical_records_select_authorized ON public.medical_records
  FOR SELECT TO authenticated
  USING (public.can_edit_pet_medical(pet_id));

CREATE POLICY medical_records_insert_authorized ON public.medical_records
  FOR INSERT TO authenticated
  WITH CHECK (public.can_edit_pet_medical(pet_id));

CREATE POLICY medical_records_update_authorized ON public.medical_records
  FOR UPDATE TO authenticated
  USING (public.can_edit_pet_medical(pet_id))
  WITH CHECK (public.can_edit_pet_medical(pet_id));

CREATE POLICY medical_records_delete_owner ON public.medical_records
  FOR DELETE TO authenticated
  USING (public.is_pet_owner(pet_id));

-- ----------------------------------------------------------------------------
-- 5.4 vaccinations (All active roles SELECT; Owner + Co-Owner mutate; Owner deletes)
-- ----------------------------------------------------------------------------
CREATE POLICY vaccinations_select_authorized ON public.vaccinations
  FOR SELECT TO authenticated
  USING (public.can_read_pet(pet_id));

CREATE POLICY vaccinations_insert_authorized ON public.vaccinations
  FOR INSERT TO authenticated
  WITH CHECK (public.can_edit_pet_medical(pet_id));

CREATE POLICY vaccinations_update_authorized ON public.vaccinations
  FOR UPDATE TO authenticated
  USING (public.can_edit_pet_medical(pet_id))
  WITH CHECK (public.can_edit_pet_medical(pet_id));

CREATE POLICY vaccinations_delete_owner ON public.vaccinations
  FOR DELETE TO authenticated
  USING (public.is_pet_owner(pet_id));

-- ----------------------------------------------------------------------------
-- 5.5 reminders (All active roles SELECT/UPDATE w/ sitter scope trigger; Owner/Co-Owner INSERT; Owner DELETE)
-- ----------------------------------------------------------------------------
CREATE POLICY reminders_select_authorized ON public.reminders
  FOR SELECT TO authenticated
  USING (public.can_read_pet(pet_id));

CREATE POLICY reminders_insert_authorized ON public.reminders
  FOR INSERT TO authenticated
  WITH CHECK (public.can_edit_pet_medical(pet_id));

CREATE POLICY reminders_update_authorized ON public.reminders
  FOR UPDATE TO authenticated
  USING (public.can_log_pet_care(pet_id))
  WITH CHECK (public.can_log_pet_care(pet_id));

CREATE POLICY reminders_delete_owner ON public.reminders
  FOR DELETE TO authenticated
  USING (public.is_pet_owner(pet_id));

-- ----------------------------------------------------------------------------
-- 5.6 dose_logs (Append-only for authorized caregivers; no UPDATE/DELETE)
-- ----------------------------------------------------------------------------
CREATE POLICY dose_logs_select_authorized ON public.dose_logs
  FOR SELECT TO authenticated
  USING (public.can_read_pet(pet_id));

CREATE POLICY dose_logs_insert_authorized ON public.dose_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    logged_by_user_id = (SELECT auth.uid())
    AND public.can_log_pet_care(pet_id)
  );

-- ----------------------------------------------------------------------------
-- 5.7 clinics & doctors (Read-only verified catalog for authenticated users)
-- ----------------------------------------------------------------------------
CREATE POLICY clinics_select_active ON public.clinics
  FOR SELECT TO authenticated
  USING (is_active = true);

CREATE POLICY doctors_select_active ON public.doctors
  FOR SELECT TO authenticated
  USING (is_active = true);

-- ----------------------------------------------------------------------------
-- 5.8 appointments (User owns their bookings; pet must be owned or co-owned)
-- ----------------------------------------------------------------------------
CREATE POLICY appointments_select_own ON public.appointments
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY appointments_insert_own ON public.appointments
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND status = 'Upcoming'
    AND completed_at IS NULL
    AND public.can_edit_pet_medical(pet_id)
  );

CREATE POLICY appointments_update_own ON public.appointments
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY appointments_delete_own ON public.appointments
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND status = 'Cancelled');

-- ----------------------------------------------------------------------------
-- 5.9 reviews (Authenticated SELECT; INSERT strictly requires Completed appointment)
-- ----------------------------------------------------------------------------
CREATE POLICY reviews_select_authenticated ON public.reviews
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY reviews_insert_completed_only ON public.reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.appointments a
      WHERE a.id = reviews.appointment_id
        AND a.user_id = (SELECT auth.uid())
        AND a.doctor_id = reviews.doctor_id
        AND a.status = 'Completed'
    )
  );

CREATE POLICY reviews_update_own ON public.reviews
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY reviews_delete_own ON public.reviews
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 5.10 caregivers (Owner manages; assigned caregiver can read own grant)
-- ----------------------------------------------------------------------------
CREATE POLICY caregivers_select_owner_or_self ON public.caregivers
  FOR SELECT TO authenticated
  USING (
    owner_id = (SELECT auth.uid())
    OR caregiver_user_id = (SELECT auth.uid())
  );

CREATE POLICY caregivers_insert_owner ON public.caregivers
  FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    AND public.is_pet_owner(pet_id)
  );

CREATE POLICY caregivers_update_owner ON public.caregivers
  FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

CREATE POLICY caregivers_delete_owner ON public.caregivers
  FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 5.11 check_ins (Append-only for authorized pet care team)
-- ----------------------------------------------------------------------------
CREATE POLICY check_ins_select_authorized ON public.check_ins
  FOR SELECT TO authenticated
  USING (public.can_read_pet(pet_id));

CREATE POLICY check_ins_insert_authorized ON public.check_ins
  FOR INSERT TO authenticated
  WITH CHECK (
    actor_user_id = (SELECT auth.uid())
    AND public.can_log_pet_care(pet_id)
  );

-- ----------------------------------------------------------------------------
-- 5.12 vet_transfers (Owner-only control; clinic reads occur via signed Edge RPC)
-- ----------------------------------------------------------------------------
CREATE POLICY vet_transfers_select_owner ON public.vet_transfers
  FOR SELECT TO authenticated
  USING (owner_id = (SELECT auth.uid()));

CREATE POLICY vet_transfers_insert_owner ON public.vet_transfers
  FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    AND public.is_pet_owner(pet_id)
  );

CREATE POLICY vet_transfers_update_owner ON public.vet_transfers
  FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

CREATE POLICY vet_transfers_delete_owner ON public.vet_transfers
  FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 5.13 saved_addresses (Strictly owner-only)
-- ----------------------------------------------------------------------------
CREATE POLICY saved_addresses_select_own ON public.saved_addresses
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY saved_addresses_insert_own ON public.saved_addresses
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY saved_addresses_update_own ON public.saved_addresses
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY saved_addresses_delete_own ON public.saved_addresses
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 5.14 notifications (User reads, marks read, or clears own notifications)
-- ----------------------------------------------------------------------------
CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY notifications_insert_own ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY notifications_delete_own ON public.notifications
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 5.15 consent_records (Append-only PDPL consent ledger per user)
-- ----------------------------------------------------------------------------
CREATE POLICY consent_records_select_own ON public.consent_records
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY consent_records_insert_own ON public.consent_records
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 5.16 audit_logs (Append-only; server/triggers write, users read own events only)
-- ----------------------------------------------------------------------------
CREATE POLICY audit_logs_select_own ON public.audit_logs
  FOR SELECT TO authenticated
  USING (actor_user_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 5.17 erased_user_tombstones (Zero direct client access; service_role / RPC only)
-- ----------------------------------------------------------------------------
-- Intentionally no SELECT/INSERT/UPDATE/DELETE policies for anon or authenticated.

-- ============================================================================
-- 6. LEAST-PRIVILEGE GRANTS & REVOCATIONS
-- ============================================================================

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, public;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, public;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon, public;

ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, public;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, public;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, public;

GRANT USAGE ON SCHEMA public TO authenticated;

-- Full row-level-guarded CRUD tables for authenticated
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.pets,
  public.medical_records,
  public.vaccinations,
  public.reminders,
  public.appointments,
  public.reviews,
  public.caregivers,
  public.vet_transfers,
  public.saved_addresses,
  public.notifications
TO authenticated;

-- Catalog tables (read-only for authenticated)
GRANT SELECT ON TABLE
  public.clinics,
  public.doctors
TO authenticated;

-- Append-only tables (explicitly no UPDATE, DELETE, or TRUNCATE; audit_logs INSERT restricted to SECURITY DEFINER/service_role)
GRANT SELECT, INSERT ON TABLE
  public.dose_logs,
  public.check_ins,
  public.consent_records
TO authenticated;

GRANT SELECT ON TABLE public.audit_logs TO authenticated;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.audit_logs FROM PUBLIC, anon, authenticated;
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public.erased_user_tombstones FROM PUBLIC, anon, authenticated;
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public.consent_records FROM PUBLIC, anon, authenticated;
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public.dose_logs FROM PUBLIC, anon, authenticated;
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public.check_ins FROM PUBLIC, anon, authenticated;

-- Grant EXECUTE only on auth.uid()-bound helper functions (never expose raw pet_access_role(pet, user) oracle)
REVOKE EXECUTE ON FUNCTION public.pet_access_role(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_pet_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_pet(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_edit_pet_medical(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_log_pet_care(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.erase_my_account(text) TO authenticated;

COMMIT;
