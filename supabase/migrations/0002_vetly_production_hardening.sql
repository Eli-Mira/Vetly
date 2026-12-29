-- ============================================================================
-- VETLY Production Security, Commerce & Performance Hardening Migration
-- Migration: 0002_vetly_production_hardening.sql
-- Target:    Supabase PostgreSQL 15+ / PostgreSQL 16+
-- Security:  Additive hardening — zero-trust RLS (ENABLE + FORCE) on all new
--            tables, REVOKE anon/public, security_invoker = true views,
--            idempotency keys + advisory/FOR UPDATE atomic RPCs, coupon replay
--            protection, profile role self-escalation trigger, and composite
--            query performance indexes.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. NEW HARDENED TABLES
-- ============================================================================

CREATE TABLE public.favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('doctor', 'clinic')),
  target_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, target_type, target_id)
);

CREATE TABLE public.pharmacy_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE RESTRICT,
  sku text NOT NULL UNIQUE CHECK (char_length(trim(sku)) BETWEEN 2 AND 64),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 200),
  price_egp integer NOT NULL CHECK (price_egp > 0),
  stock_qty integer NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  requires_rx boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pharmacy_coupons (
  code text PRIMARY KEY CHECK (code ~ '^[A-Z0-9_-]{3,32}$'),
  discount_percent smallint NOT NULL CHECK (discount_percent BETWEEN 1 AND 50),
  max_uses integer NOT NULL CHECK (max_uses > 0),
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0 AND used_count <= max_uses),
  expires_at timestamptz NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pharmacy_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.pharmacy_items(id) ON DELETE RESTRICT,
  quantity integer NOT NULL CHECK (quantity > 0 AND quantity <= 20),
  unit_price_egp integer NOT NULL CHECK (unit_price_egp > 0),
  discount_egp integer NOT NULL DEFAULT 0 CHECK (discount_egp >= 0),
  total_egp integer NOT NULL CHECK (total_egp >= 0),
  coupon_code text REFERENCES public.pharmacy_coupons(code) ON DELETE SET NULL,
  idempotency_key text NOT NULL CHECK (char_length(trim(idempotency_key)) BETWEEN 8 AND 128),
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Confirmed', 'Cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, idempotency_key)
);

CREATE TABLE public.pharmacy_coupon_redemptions (
  coupon_code text NOT NULL REFERENCES public.pharmacy_coupons(code) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.pharmacy_orders(id) ON DELETE CASCADE,
  redeemed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (coupon_code, user_id)
);

-- Isolated AI chat log: strict owner-only storage with zero privilege to mutate
-- bookings, refunds, pharmacy orders, or other users' records.
CREATE TABLE public.ai_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pet_id uuid REFERENCES public.pets(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL CHECK (char_length(trim(content)) BETWEEN 1 AND 2000),
  guardrail_decision text NOT NULL DEFAULT 'ALLOW' CHECK (
    guardrail_decision IN ('URGENT_ER', 'BLOCK', 'REFUSE_SAFE', 'ALLOW')
  ),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. ADDITIVE COLUMNS FOR IDEMPOTENCY & ROLE ESCALATION PROTECTION
-- ============================================================================

ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS idempotency_key text
  CHECK (idempotency_key IS NULL OR char_length(trim(idempotency_key)) BETWEEN 8 AND 128);

CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_user_idempotency
  ON public.appointments (user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'user'
  CHECK (role IN ('user', 'clinic_staff', 'admin'));

-- ============================================================================
-- 3. SAFE VIEWS WITH security_invoker = true (ZERO RLS BYPASS)
-- ============================================================================

CREATE OR REPLACE VIEW public.v_my_appointments_summary
WITH (security_invoker = true) AS
SELECT
  a.id,
  a.booking_ref,
  a.pet_id,
  p.name AS pet_name,
  a.doctor_id,
  d.name AS doctor_name,
  d.specialty AS doctor_specialty,
  a.clinic_id,
  c.name AS clinic_name,
  c.location AS clinic_location,
  a.appointment_date,
  a.appointment_time,
  a.fee_egp,
  a.booking_fee_egp,
  a.status,
  a.created_at
FROM public.appointments a
JOIN public.pets p ON p.id = a.pet_id
JOIN public.doctors d ON d.id = a.doctor_id
JOIN public.clinics c ON c.id = a.clinic_id
WHERE a.user_id = (SELECT auth.uid());

CREATE OR REPLACE VIEW public.v_public_vet_directory
WITH (security_invoker = true) AS
SELECT
  d.id AS doctor_id,
  d.slug AS doctor_slug,
  d.name AS doctor_name,
  d.title AS doctor_title,
  d.specialty,
  d.exp_years,
  d.rating AS doctor_rating,
  d.reviews_count AS doctor_reviews_count,
  d.fee_egp,
  d.booking_fee_egp,
  d.availability_window,
  d.verified,
  d.syndicate_verified,
  d.clinic_inspected,
  d.animals_treated,
  d.services AS doctor_services,
  c.id AS clinic_id,
  c.slug AS clinic_slug,
  c.name AS clinic_name,
  c.location AS clinic_location,
  c.status AS clinic_status,
  c.hours AS clinic_hours,
  c.rating AS clinic_rating,
  c.inspected AS clinic_verified
FROM public.doctors d
JOIN public.clinics c ON c.id = d.clinic_id
WHERE d.is_active = true
  AND c.is_active = true;

-- ============================================================================
-- 3.5 HARDENED NON-NULLABLE RBAC HELPERS (COALESCE TO FALSE)
-- ============================================================================
-- Prevents PostgreSQL 3-valued NULL logic from bypassing `NOT helper(pet_id)`
-- guards when pet_access_role(...) returns NULL for unauthenticated/stranger callers.

CREATE OR REPLACE FUNCTION public.is_pet_owner(p_pet_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(public.pet_access_role(p_pet_id, (SELECT auth.uid())) = 'Owner', false);
$$;

CREATE OR REPLACE FUNCTION public.can_read_pet(p_pet_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(public.pet_access_role(p_pet_id, (SELECT auth.uid())) IN ('Owner', 'Co-Owner', 'Temporary Sitter'), false);
$$;

CREATE OR REPLACE FUNCTION public.can_edit_pet_medical(p_pet_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(public.pet_access_role(p_pet_id, (SELECT auth.uid())) IN ('Owner', 'Co-Owner'), false);
$$;

CREATE OR REPLACE FUNCTION public.can_log_pet_care(p_pet_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(public.pet_access_role(p_pet_id, (SELECT auth.uid())) IN ('Owner', 'Co-Owner', 'Temporary Sitter'), false);
$$;

-- ============================================================================
-- 4. TRIGGERS: FAIL-CLOSED ROLE/APPOINTMENT INTEGRITY, IMMUTABILITY & FK GUARDS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.enforce_profile_no_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_jwt_role text := COALESCE(
    NULLIF(current_setting('request.jwt.claim.role', true), ''),
    NULLIF(COALESCE(NULLIF(current_setting('request.jwt.claims', true), ''), '{}')::jsonb ->> 'role', '')
  );
  v_is_privileged boolean := (
    current_user IN ('postgres', 'service_role', 'supabase_admin')
    AND (v_jwt_role IS NULL OR v_jwt_role = 'service_role')
  );
BEGIN
  IF NOT v_is_privileged THEN
    IF TG_OP = 'INSERT' AND NEW.role IS DISTINCT FROM 'user' THEN
      RAISE EXCEPTION 'Authenticated users cannot self-assign privileged roles'
        USING ERRCODE = '42501';
    END IF;
    IF TG_OP = 'UPDATE' AND NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Authenticated users cannot modify profile role'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_appointment_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_doc_fee integer;
  v_jwt_role text := COALESCE(
    NULLIF(current_setting('request.jwt.claim.role', true), ''),
    NULLIF(COALESCE(NULLIF(current_setting('request.jwt.claims', true), ''), '{}')::jsonb ->> 'role', '')
  );
  v_is_privileged boolean := (
    current_user IN ('postgres', 'service_role', 'supabase_admin')
    AND (v_jwt_role IS NULL OR v_jwt_role = 'service_role')
  );
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT d.fee_egp INTO v_doc_fee
    FROM public.doctors d
    JOIN public.clinics c ON c.id = d.clinic_id
    WHERE d.id = NEW.doctor_id
      AND d.is_active = true
      AND c.is_active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Selected doctor is unavailable' USING ERRCODE = '23503';
    END IF;

    NEW.fee_egp := v_doc_fee;
    NEW.booking_fee_egp := 0;

    IF NOT v_is_privileged THEN
      IF NEW.status <> 'Upcoming' THEN
        RAISE EXCEPTION 'New bookings must start in Upcoming status' USING ERRCODE = '42501';
      END IF;
      IF NEW.completed_at IS NOT NULL THEN
        RAISE EXCEPTION 'Only clinic verification can mark appointments completed' USING ERRCODE = '42501';
      END IF;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NOT v_is_privileged THEN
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

CREATE OR REPLACE FUNCTION public.enforce_favorite_target_exists()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.target_type = 'doctor' THEN
    IF NOT EXISTS (SELECT 1 FROM public.doctors WHERE id = NEW.target_id) THEN
      RAISE EXCEPTION 'Favorite target doctor does not exist' USING ERRCODE = '23503';
    END IF;
  ELSIF NEW.target_type = 'clinic' THEN
    IF NOT EXISTS (SELECT 1 FROM public.clinics WHERE id = NEW.target_id) THEN
      RAISE EXCEPTION 'Favorite target clinic does not exist' USING ERRCODE = '23503';
    END IF;
  ELSE
    RAISE EXCEPTION 'Invalid favorite target_type: %', NEW.target_type USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_no_role_escalation
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_profile_no_role_escalation();

CREATE TRIGGER trg_appointments_idempotency_immutable
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_column_changes('idempotency_key');

CREATE TRIGGER trg_favorites_target_exists
  BEFORE INSERT OR UPDATE ON public.favorites
  FOR EACH ROW EXECUTE FUNCTION public.enforce_favorite_target_exists();

CREATE TRIGGER trg_pharmacy_items_updated_at
  BEFORE UPDATE ON public.pharmacy_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_pharmacy_coupons_updated_at
  BEFORE UPDATE ON public.pharmacy_coupons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_pharmacy_orders_immutable
  BEFORE UPDATE ON public.pharmacy_orders
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_column_changes(
    'id', 'user_id', 'pet_id', 'item_id', 'quantity', 'unit_price_egp',
    'discount_egp', 'total_egp', 'coupon_code', 'idempotency_key', 'created_at'
  );

-- ============================================================================
-- 5. ATOMIC RACE-CONDITION & IDEMPOTENCY RPCs
-- ============================================================================

CREATE OR REPLACE FUNCTION public.book_appointment_atomic(
  p_pet_id uuid,
  p_doctor_id uuid,
  p_date date,
  p_time text,
  p_idempotency_key text,
  p_vet_questions text[] DEFAULT '{}'::text[]
)
RETURNS public.appointments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_idem text := trim(COALESCE(p_idempotency_key, ''));
  v_time time;
  v_existing public.appointments;
  v_created public.appointments;
  v_doctor record;
  v_booking_ref text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF char_length(v_idem) < 8 OR char_length(v_idem) > 128 THEN
    RAISE EXCEPTION 'idempotency_key must be between 8 and 128 characters' USING ERRCODE = '22023';
  END IF;

  IF p_date IS NULL OR p_time IS NULL OR length(trim(p_time)) = 0 THEN
    RAISE EXCEPTION 'Appointment date and time are required' USING ERRCODE = '22023';
  END IF;

  v_time := trim(p_time)::time;

  IF p_pet_id IS NULL OR public.can_edit_pet_medical(p_pet_id) IS NOT TRUE THEN
    RAISE EXCEPTION 'Not authorized to book appointments for this pet' USING ERRCODE = '42501';
  END IF;

  -- Serialize concurrent retries from the same user and concurrent bookings for the same canonical slot.
  PERFORM pg_advisory_xact_lock(hashtextextended('appt_idem|' || v_uid::text || '|' || v_idem, 0));

  SELECT * INTO v_existing
  FROM public.appointments
  WHERE user_id = v_uid
    AND idempotency_key = v_idem
  LIMIT 1;

  IF FOUND THEN
    RETURN v_existing;
  END IF;

  PERFORM pg_advisory_xact_lock(
    hashtextextended('appt_slot|' || p_doctor_id::text || '|' || p_date::text || '|' || v_time::text, 0)
  );

  SELECT d.id, d.clinic_id, d.fee_egp
  INTO v_doctor
  FROM public.doctors d
  JOIN public.clinics c ON c.id = d.clinic_id
  WHERE d.id = p_doctor_id
    AND d.is_active = true
    AND c.is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected doctor is unavailable' USING ERRCODE = '23503';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.appointments a
    WHERE a.doctor_id = p_doctor_id
      AND a.appointment_date = p_date
      AND a.appointment_time = v_time
      AND a.status <> 'Cancelled'
  ) THEN
    RAISE EXCEPTION 'Selected appointment slot is already booked' USING ERRCODE = '23505';
  END IF;

  v_booking_ref := 'VTL-' || to_char(CURRENT_DATE, 'YYYY') || '-' ||
    upper(substring(encode(gen_random_bytes(5), 'hex') FROM 1 FOR 8));

  INSERT INTO public.appointments (
    booking_ref,
    user_id,
    pet_id,
    doctor_id,
    clinic_id,
    appointment_date,
    appointment_time,
    fee_egp,
    booking_fee_egp,
    status,
    vet_questions,
    idempotency_key
  )
  VALUES (
    v_booking_ref,
    v_uid,
    p_pet_id,
    v_doctor.id,
    v_doctor.clinic_id,
    p_date,
    v_time,
    v_doctor.fee_egp,
    0,
    'Upcoming',
    COALESCE(p_vet_questions, '{}'::text[]),
    v_idem
  )
  RETURNING * INTO v_created;

  INSERT INTO public.audit_logs (actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_uid,
    'appointment_booked_atomic',
    'appointment',
    v_created.id::text,
    jsonb_build_object('doctor_id', v_doctor.id, 'fee_egp', v_doctor.fee_egp, 'booking_fee_egp', 0)
  );

  RETURN v_created;
END;
$$;

CREATE OR REPLACE FUNCTION public.place_pharmacy_order_atomic(
  p_pet_id uuid,
  p_item_id uuid,
  p_quantity integer,
  p_idempotency_key text,
  p_coupon_code text DEFAULT NULL
)
RETURNS public.pharmacy_orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_idem text := trim(COALESCE(p_idempotency_key, ''));
  v_coupon_code text := NULLIF(upper(trim(COALESCE(p_coupon_code, ''))), '');
  v_existing public.pharmacy_orders;
  v_order public.pharmacy_orders;
  v_item record;
  v_coupon record;
  v_unit_price integer;
  v_subtotal integer;
  v_discount integer := 0;
  v_total integer;
  v_redeemed_rows integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF p_quantity IS NULL OR p_quantity <= 0 OR p_quantity > 20 THEN
    RAISE EXCEPTION 'Order quantity must be between 1 and 20' USING ERRCODE = '22023';
  END IF;

  IF char_length(v_idem) < 8 OR char_length(v_idem) > 128 THEN
    RAISE EXCEPTION 'idempotency_key must be between 8 and 128 characters' USING ERRCODE = '22023';
  END IF;

  IF p_pet_id IS NULL OR public.can_edit_pet_medical(p_pet_id) IS NOT TRUE THEN
    RAISE EXCEPTION 'Not authorized to place pharmacy orders for this pet' USING ERRCODE = '42501';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('pharm_idem|' || v_uid::text || '|' || v_idem, 0));

  SELECT * INTO v_existing
  FROM public.pharmacy_orders
  WHERE user_id = v_uid
    AND idempotency_key = v_idem
  LIMIT 1;

  IF FOUND THEN
    RETURN v_existing;
  END IF;

  -- Row-level lock on pharmacy_items prevents concurrent transactions from overselling the last unit.
  SELECT pi.id, pi.price_egp, pi.stock_qty, pi.is_active, pi.requires_rx, c.is_active AS clinic_active
  INTO v_item
  FROM public.pharmacy_items pi
  JOIN public.clinics c ON c.id = pi.clinic_id
  WHERE pi.id = p_item_id
  FOR UPDATE OF pi;

  IF NOT FOUND OR NOT v_item.is_active OR NOT v_item.clinic_active THEN
    RAISE EXCEPTION 'Pharmacy item is unavailable' USING ERRCODE = '23503';
  END IF;

  IF v_item.requires_rx THEN
    RAISE EXCEPTION 'Prescription-only item requires verified veterinary prescription' USING ERRCODE = '42501';
  END IF;

  IF v_item.stock_qty < p_quantity THEN
    RAISE EXCEPTION 'Insufficient pharmacy stock for requested quantity' USING ERRCODE = 'P0001';
  END IF;

  v_unit_price := v_item.price_egp;
  v_subtotal := v_unit_price * p_quantity;

  IF v_coupon_code IS NOT NULL THEN
    SELECT code, discount_percent, max_uses, used_count, expires_at, is_active
    INTO v_coupon
    FROM public.pharmacy_coupons
    WHERE code = v_coupon_code
    FOR UPDATE;

    IF NOT FOUND OR NOT v_coupon.is_active OR v_coupon.expires_at <= now() THEN
      RAISE EXCEPTION 'Coupon code is invalid or expired' USING ERRCODE = '22023';
    END IF;

    IF v_coupon.used_count >= v_coupon.max_uses THEN
      RAISE EXCEPTION 'Coupon usage limit reached' USING ERRCODE = '22023';
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.pharmacy_coupon_redemptions r
      WHERE r.coupon_code = v_coupon_code
        AND r.user_id = v_uid
    ) THEN
      RAISE EXCEPTION 'Coupon has already been redeemed by this user' USING ERRCODE = '23505';
    END IF;

    v_discount := floor((v_subtotal * v_coupon.discount_percent) / 100.0)::integer;
  END IF;

  v_total := GREATEST(0, v_subtotal - v_discount);

  UPDATE public.pharmacy_items
  SET stock_qty = stock_qty - p_quantity
  WHERE id = p_item_id;

  INSERT INTO public.pharmacy_orders (
    user_id,
    pet_id,
    item_id,
    quantity,
    unit_price_egp,
    discount_egp,
    total_egp,
    coupon_code,
    idempotency_key,
    status
  )
  VALUES (
    v_uid,
    p_pet_id,
    p_item_id,
    p_quantity,
    v_unit_price,
    v_discount,
    v_total,
    v_coupon_code,
    v_idem,
    'Pending'
  )
  RETURNING * INTO v_order;

  IF v_coupon_code IS NOT NULL THEN
    INSERT INTO public.pharmacy_coupon_redemptions (coupon_code, user_id, order_id)
    VALUES (v_coupon_code, v_uid, v_order.id)
    ON CONFLICT (coupon_code, user_id) DO NOTHING;

    GET DIAGNOSTICS v_redeemed_rows = ROW_COUNT;
    IF v_redeemed_rows = 0 THEN
      RAISE EXCEPTION 'Coupon replay detected' USING ERRCODE = '23505';
    END IF;

    UPDATE public.pharmacy_coupons
    SET used_count = used_count + 1
    WHERE code = v_coupon_code;
  END IF;

  INSERT INTO public.audit_logs (actor_user_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_uid,
    'pharmacy_order_placed_atomic',
    'pharmacy_order',
    v_order.id::text,
    jsonb_build_object(
      'item_id', p_item_id,
      'quantity', p_quantity,
      'unit_price_egp', v_unit_price,
      'discount_egp', v_discount,
      'total_egp', v_total
    )
  );

  RETURN v_order;
END;
$$;

-- ============================================================================
-- 6. COMPOSITE & SORT PERFORMANCE INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_appointments_user_status_date
  ON public.appointments (user_id, status, appointment_date DESC);

CREATE INDEX IF NOT EXISTS idx_appointments_doctor_status_date
  ON public.appointments (doctor_id, status, appointment_date);

CREATE INDEX IF NOT EXISTS idx_doctors_specialty_rating
  ON public.doctors (specialty, rating DESC)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_clinics_location_rating
  ON public.clinics (location, rating DESC)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_reminders_pet_status_due
  ON public.reminders (pet_id, status, due_date);

CREATE INDEX IF NOT EXISTS idx_pharmacy_items_active_clinic
  ON public.pharmacy_items (clinic_id, is_active)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_ai_chats_user_pet_created
  ON public.ai_chats (user_id, pet_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_favorites_user_id
  ON public.favorites (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_pharmacy_orders_user_created
  ON public.pharmacy_orders (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_pharmacy_coupon_redemptions_user_id
  ON public.pharmacy_coupon_redemptions (user_id);

-- ============================================================================
-- 7. ROW-LEVEL SECURITY (ENABLE + FORCE ON EVERY NEW TABLE)
-- ============================================================================

ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites FORCE ROW LEVEL SECURITY;

ALTER TABLE public.pharmacy_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharmacy_items FORCE ROW LEVEL SECURITY;

ALTER TABLE public.pharmacy_coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharmacy_coupons FORCE ROW LEVEL SECURITY;

ALTER TABLE public.pharmacy_coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharmacy_coupon_redemptions FORCE ROW LEVEL SECURITY;

ALTER TABLE public.pharmacy_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pharmacy_orders FORCE ROW LEVEL SECURITY;

ALTER TABLE public.ai_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_chats FORCE ROW LEVEL SECURITY;

-- 7.1 favorites (owner-only SELECT/INSERT/DELETE)
CREATE POLICY favorites_select_own ON public.favorites
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY favorites_insert_own ON public.favorites
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY favorites_delete_own ON public.favorites
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- 7.2 pharmacy_items (read-only active catalog for authenticated)
CREATE POLICY pharmacy_items_select_active ON public.pharmacy_items
  FOR SELECT TO authenticated
  USING (is_active = true);

-- 7.3 pharmacy_coupons (no direct client access; validated strictly inside atomic RPC)
-- Intentionally no direct anon or authenticated policies.

-- 7.4 pharmacy_coupon_redemptions (owner-only SELECT; mutations strictly via atomic RPC)
CREATE POLICY pharmacy_coupon_redemptions_select_own ON public.pharmacy_coupon_redemptions
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- 7.5 pharmacy_orders (owner-only SELECT; mutations strictly via atomic RPC)
CREATE POLICY pharmacy_orders_select_own ON public.pharmacy_orders
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- 7.6 ai_chats (strict owner-only SELECT/INSERT/DELETE; zero write privilege elsewhere)
CREATE POLICY ai_chats_select_own ON public.ai_chats
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY ai_chats_insert_own ON public.ai_chats
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND (pet_id IS NULL OR public.can_read_pet(pet_id))
  );

CREATE POLICY ai_chats_delete_own ON public.ai_chats
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ============================================================================
-- 8. LEAST-PRIVILEGE GRANTS & REVOCATIONS
-- ============================================================================

REVOKE ALL ON TABLE
  public.favorites,
  public.pharmacy_items,
  public.pharmacy_coupons,
  public.pharmacy_coupon_redemptions,
  public.pharmacy_orders,
  public.ai_chats
FROM anon, public;

REVOKE ALL ON TABLE
  public.v_my_appointments_summary,
  public.v_public_vet_directory
FROM anon, public;

GRANT SELECT, INSERT, DELETE ON TABLE public.favorites TO authenticated;
REVOKE UPDATE, TRUNCATE ON TABLE public.favorites FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.pharmacy_items,
  public.pharmacy_coupon_redemptions,
  public.pharmacy_orders
TO authenticated;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE
  public.pharmacy_items,
  public.pharmacy_coupons,
  public.pharmacy_coupon_redemptions,
  public.pharmacy_orders
FROM PUBLIC, anon, authenticated;

REVOKE SELECT ON TABLE public.pharmacy_coupons FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, DELETE ON TABLE public.ai_chats TO authenticated;
REVOKE UPDATE, TRUNCATE ON TABLE public.ai_chats FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.v_my_appointments_summary,
  public.v_public_vet_directory
TO authenticated;

REVOKE ALL ON FUNCTION public.enforce_profile_no_role_escalation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_appointment_integrity() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_favorite_target_exists() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.book_appointment_atomic(uuid, uuid, date, text, text, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.book_appointment_atomic(uuid, uuid, date, text, text, text[]) TO authenticated;

REVOKE ALL ON FUNCTION public.place_pharmacy_order_atomic(uuid, uuid, integer, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_pharmacy_order_atomic(uuid, uuid, integer, text, text) TO authenticated;

COMMIT;
