-- ============================================================================
-- VELOCE WEAR: GROWTH & TRUST FEATURES SQL SETUP
-- Run ONCE in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/gyxjytykxzivbtmymtek/sql
-- ============================================================================
-- Creates tables & secure RPCs for:
--  1. product_reviews      (Real photo reviews on product pages)
--  2. restock_alerts       (Out-of-stock "Notify Me" alerts — admin-read only)
--  3. referrals            (Give ₹100 / Get ₹100 — credited only on delivery)
--  4. track_order_public() (Public /track-order lookup — returns no PII!)
-- ============================================================================

-- 1. REAL PRODUCT PHOTO REVIEWS
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewer_name text NOT NULL CHECK (char_length(reviewer_name) BETWEEN 2 AND 80),
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  fit_feedback text CHECK (fit_feedback IN ('runs_small', 'true_to_size', 'runs_large') OR fit_feedback IS NULL),
  comment text NOT NULL CHECK (char_length(comment) BETWEEN 5 AND 1000),
  photo_urls text[] DEFAULT '{}'::text[],
  verified_purchase boolean DEFAULT false,
  approved boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_reviews_product ON public.product_reviews(product_id, created_at DESC);

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reviews_public_read_approved" ON public.product_reviews;
CREATE POLICY "reviews_public_read_approved" ON public.product_reviews
  FOR SELECT TO public
  USING (approved = true OR public.is_admin());

DROP POLICY IF EXISTS "reviews_insert_authenticated" ON public.product_reviews;
CREATE POLICY "reviews_insert_authenticated" ON public.product_reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    (user_id IS NULL OR user_id = auth.uid())
    AND rating BETWEEN 1 AND 5
  );

DROP POLICY IF EXISTS "reviews_admin_manage" ON public.product_reviews;
CREATE POLICY "reviews_admin_manage" ON public.product_reviews
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reviews_admin_delete" ON public.product_reviews;
CREATE POLICY "reviews_admin_delete" ON public.product_reviews
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- Allow authenticated customers to upload review photos into site-images/reviews/<uid>/...
DROP POLICY IF EXISTS "Authenticated users upload review photos" ON storage.objects;
CREATE POLICY "Authenticated users upload review photos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'site-images'
    AND (storage.foldername(name))[1] = 'reviews'
  );

-- 2. OUT-OF-STOCK RESTOCK ALERTS ("NOTIFY ME") — WRITE-ONLY FOR PUBLIC
CREATE TABLE IF NOT EXISTS public.restock_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL,
  product_name text,
  size text DEFAULT '',
  contact text NOT NULL CHECK (char_length(contact) BETWEEN 5 AND 120),
  channel text NOT NULL CHECK (channel IN ('email', 'whatsapp')),
  notified boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_restock_alerts_product ON public.restock_alerts(product_id, size);

ALTER TABLE public.restock_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "restock_public_insert" ON public.restock_alerts;
CREATE POLICY "restock_public_insert" ON public.restock_alerts
  FOR INSERT TO public
  WITH CHECK (char_length(contact) BETWEEN 5 AND 120);

DROP POLICY IF EXISTS "restock_admin_read" ON public.restock_alerts;
CREATE POLICY "restock_admin_read" ON public.restock_alerts
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "restock_admin_manage" ON public.restock_alerts;
CREATE POLICY "restock_admin_manage" ON public.restock_alerts
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. REFERRAL PROGRAM (GIVE ₹100, GET ₹100 ON FIRST DELIVERED ORDER)
CREATE TABLE IF NOT EXISTS public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  referred_user_id uuid NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  referral_code text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'credited')),
  reward_inr numeric NOT NULL DEFAULT 100,
  credited_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "referrals_select_own_or_admin" ON public.referrals;
CREATE POLICY "referrals_select_own_or_admin" ON public.referrals
  FOR SELECT TO authenticated
  USING (auth.uid() = referrer_id OR auth.uid() = referred_user_id OR public.is_admin());

-- Helper: deterministic referral code from user UUID (e.g. VEL + first 6 hex chars upper)
CREATE OR REPLACE FUNCTION public.user_referral_code(p_user_id uuid)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT 'VEL' || UPPER(LEFT(REPLACE(p_user_id::text, '-', ''), 6));
$$;

-- Safe RPC for a newly signed-up user to link their referrer code (no self-referral, once only)
CREATE OR REPLACE FUNCTION public.register_referral(p_code text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean text := UPPER(TRIM(COALESCE(p_code, '')));
  v_referrer uuid;
BEGIN
  IF v_uid IS NULL OR v_clean = '' THEN
    RETURN false;
  END IF;

  IF EXISTS (SELECT 1 FROM public.referrals WHERE referred_user_id = v_uid) THEN
    RETURN false;
  END IF;

  SELECT id INTO v_referrer
  FROM public.users
  WHERE public.user_referral_code(id) = v_clean
    AND id <> v_uid
  LIMIT 1;

  IF v_referrer IS NULL THEN
    RETURN false;
  END IF;

  INSERT INTO public.referrals (referrer_id, referred_user_id, referral_code, status, reward_inr)
  VALUES (v_referrer, v_uid, v_clean, 'pending', 100)
  ON CONFLICT (referred_user_id) DO NOTHING;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.register_referral(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_referral(text) TO authenticated, service_role;

-- Trigger: Credit BOTH referrer & referred user ₹100 wallet balance when first order is marked 'delivered'
CREATE OR REPLACE FUNCTION public.credit_referral_on_delivery()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref record;
BEGIN
  IF NEW.status = 'delivered' AND COALESCE(OLD.status, '') <> 'delivered' AND NEW.user_id IS NOT NULL THEN
    SELECT * INTO v_ref
    FROM public.referrals
    WHERE referred_user_id = NEW.user_id
      AND status = 'pending'
    FOR UPDATE;

    IF FOUND THEN
      PERFORM set_config('veloce.allow_wallet_deduct', '1', true);

      UPDATE public.users
      SET wallet_balance = COALESCE(wallet_balance, 0) + v_ref.reward_inr
      WHERE id = v_ref.referrer_id;

      UPDATE public.users
      SET wallet_balance = COALESCE(wallet_balance, 0) + v_ref.reward_inr
      WHERE id = v_ref.referred_user_id;

      INSERT INTO public.wallet_transactions (user_id, amount, type, description)
      VALUES
        (v_ref.referrer_id, v_ref.reward_inr, 'credit', 'Referral reward (friend order delivered)'),
        (v_ref.referred_user_id, v_ref.reward_inr, 'credit', 'Referral bonus (first order delivered)');

      UPDATE public.referrals
      SET status = 'credited', credited_at = now()
      WHERE id = v_ref.id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_credit_referral_on_delivery ON public.orders;
CREATE TRIGGER tr_credit_referral_on_delivery
  AFTER UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.credit_referral_on_delivery();

-- 4. PUBLIC ORDER TRACKER RPC (NO PII EXPOSED — REQUIRES ORDER ID + EMAIL/PHONE MATCH)
CREATE OR REPLACE FUNCTION public.track_order_public(p_order_ref text, p_contact text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref text := UPPER(REGEXP_REPLACE(TRIM(COALESCE(p_order_ref, '')), '^VEL-', '', 'i'));
  v_contact text := LOWER(TRIM(COALESCE(p_contact, '')));
  v_phone_digits text := RIGHT(REGEXP_REPLACE(v_contact, '\D', '', 'g'), 10);
  v_row record;
  v_items jsonb;
BEGIN
  IF char_length(v_ref) < 4 OR char_length(v_contact) < 4 THEN
    RETURN NULL;
  END IF;

  SELECT
    id, status, created_at, total, subtotal, discount, items, customer, payment
  INTO v_row
  FROM public.orders
  WHERE (
    UPPER(id::text) = v_ref
    OR UPPER(SPLIT_PART(id::text, '-', 1)) = v_ref
    OR UPPER(id::text) = 'VEL-' || v_ref
  )
  AND (
    LOWER(COALESCE(customer->>'email', '')) = v_contact
    OR (
      char_length(v_phone_digits) = 10
      AND RIGHT(REGEXP_REPLACE(COALESCE(customer->>'phone', ''), '\D', '', 'g'), 10) = v_phone_digits
    )
  )
  ORDER BY created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'name', COALESCE(it->>'name', 'Jersey'),
    'qty', COALESCE((it->>'qty')::int, 1),
    'size', COALESCE(it->>'size', ''),
    'patch', COALESCE(it->>'patch', '')
  )), '[]'::jsonb)
  INTO v_items
  FROM jsonb_array_elements(COALESCE(v_row.items, '[]'::jsonb)) it;

  RETURN jsonb_build_object(
    'order_id', 'VEL-' || UPPER(SPLIT_PART(v_row.id::text, '-', 1)),
    'status', v_row.status,
    'created_at', v_row.created_at,
    'total', v_row.total,
    'payment_mode', COALESCE(v_row.payment->>'mode', v_row.payment->>'method', 'prepaid'),
    'city', COALESCE(v_row.customer->>'city', ''),
    'items', v_items
  );
END;
$$;

REVOKE ALL ON FUNCTION public.track_order_public(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_order_public(text, text) TO anon, authenticated, service_role;
