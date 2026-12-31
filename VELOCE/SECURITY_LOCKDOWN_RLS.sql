-- ============================================================================
-- VELOCE WEAR: COMPLETE SECURITY LOCKDOWN (RLS + TRIGGERS + RPC HARDENING)
-- Run this ONCE in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/gyxjytykxzivbtmymtek/sql
-- ============================================================================
-- What this locks down:
--  1. public.users       -> Stops public anon reading all 76 customer profiles!
--                           Blocks users from changing their own role, disabled,
--                           or wallet_balance (fixes Admin escalation & free ₹).
--  2. public.products    -> Public READ only; INSERT/UPDATE/DELETE admins only!
--  3. public.orders      -> Users read own orders only; admins read/update/delete;
--                           INSERT requires auth.uid() = user_id AND status = 'pending'.
--  4. public.one_time_coupons -> Stops public anon dumping all 300 ₹699 codes!
--  5. public.wallet_transactions -> Users read own; admins manage.
--  6. site_settings, site_images, teams, mobile_showcase_* -> Public read, admin write.
--  7. storage.objects (site-images) -> Public read, admin upload/update/delete.
--  8. SECURITY DEFINER functions hardened with fixed search_path = public,
--     owner email confirmation check, and revoked anon execution privileges.
-- ============================================================================

-- 0. Hardened Admin Checker (SECURITY DEFINER + fixed search_path + confirmed owner email)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid()
        AND role = 'admin'
        AND COALESCE(disabled, false) = false
    )
    OR EXISTS (
      SELECT 1 FROM auth.users
      WHERE id = auth.uid()
        AND LOWER(email) = 'hemanthmadhusudhan@gmail.com'
        AND email_confirmed_at IS NOT NULL
    );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

-- Helper: Drop ALL existing policies on a table safely
CREATE OR REPLACE FUNCTION pg_temp.drop_all_policies(target_schema text, target_table text)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = target_schema AND tablename = target_table
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, target_schema, target_table);
  END LOOP;
END;
$$;

-- ============================================================================
-- 1. PUBLIC.USERS (RLS + PRIVILEGED COLUMN PROTECTION TRIGGER)
-- ============================================================================
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
SELECT pg_temp.drop_all_policies('public', 'users');

CREATE POLICY "users_select_own_or_admin" ON public.users
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "users_insert_own" ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id OR public.is_admin());

CREATE POLICY "users_update_own_or_admin" ON public.users
  FOR UPDATE TO authenticated
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

CREATE POLICY "users_delete_admin_only" ON public.users
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- Block non-admins from escalating role, re-enabling disabled accounts, or tampering with wallet_balance
CREATE OR REPLACE FUNCTION public.protect_user_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner_email text := 'hemanthmadhusudhan@gmail.com';
  v_is_privileged boolean;
BEGIN
  v_is_privileged :=
    current_user IN ('postgres', 'supabase_admin')
    OR COALESCE(auth.role(), '') = 'service_role'
    OR current_setting('veloce.allow_wallet_deduct', true) = '1'
    OR public.is_admin();

  IF TG_OP = 'INSERT' THEN
    IF NOT v_is_privileged THEN
      IF LOWER(COALESCE(NEW.email, '')) = v_owner_email THEN
        NEW.role := 'admin';
      ELSE
        NEW.role := 'user';
      END IF;
      NEW.disabled := false;
      NEW.wallet_balance := 200;
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE
  -- Never allow anyone (even another admin) to demote or disable the owner account
  IF LOWER(COALESCE(OLD.email, '')) = v_owner_email THEN
    NEW.role := 'admin';
    NEW.disabled := false;
  END IF;

  IF NOT v_is_privileged THEN
    NEW.role := OLD.role;
    NEW.disabled := OLD.disabled;
    NEW.wallet_balance := OLD.wallet_balance;
    NEW.email := OLD.email;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_protect_user_privileged_columns ON public.users;
CREATE TRIGGER tr_protect_user_privileged_columns
  BEFORE INSERT OR UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_user_privileged_columns();

-- Atomic signup sync trigger (authoritative role & ₹200 welcome credit)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text := 'user';
  v_name text := '';
BEGIN
  IF LOWER(COALESCE(NEW.email, '')) = 'hemanthmadhusudhan@gmail.com' THEN
    v_role := 'admin';
  END IF;

  v_name := COALESCE(
    NEW.raw_user_meta_data->>'fullName',
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    ''
  );

  INSERT INTO public.users (id, email, full_name, role, disabled, wallet_balance, created_at)
  VALUES (
    NEW.id,
    NEW.email,
    v_name,
    v_role,
    false,
    200,
    COALESCE(NEW.created_at, NOW())
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = CASE
      WHEN public.users.full_name IS NULL OR public.users.full_name = ''
      THEN EXCLUDED.full_name
      ELSE public.users.full_name
    END;

  BEGIN
    INSERT INTO public.wallet_transactions (user_id, amount, type, description)
    VALUES (NEW.id, 200, 'credit', 'Signup Welcome Bonus');
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 2. PUBLIC.PRODUCTS (PUBLIC READ ONLY · ADMIN WRITE ONLY)
-- ============================================================================
ALTER TABLE IF EXISTS public.products ENABLE ROW LEVEL SECURITY;
SELECT pg_temp.drop_all_policies('public', 'products');

CREATE POLICY "products_public_read" ON public.products
  FOR SELECT TO public
  USING (true);

CREATE POLICY "products_admin_insert" ON public.products
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "products_admin_update" ON public.products
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "products_admin_delete" ON public.products
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 3. PUBLIC.ORDERS (AUTHENTICATED OWN INSERT/READ · ADMIN MANAGE)
-- ============================================================================
ALTER TABLE IF EXISTS public.orders ENABLE ROW LEVEL SECURITY;
SELECT pg_temp.drop_all_policies('public', 'orders');

CREATE POLICY "orders_select_own_or_admin" ON public.orders
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "orders_insert_own_pending" ON public.orders
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
  );

CREATE POLICY "orders_update_admin_only" ON public.orders
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "orders_delete_admin_only" ON public.orders
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 4. PUBLIC.ONE_TIME_COUPONS (NO PUBLIC DUMPING · ADMIN + SAFE CHECK RPC)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'one_time_coupons') THEN
    EXECUTE 'ALTER TABLE public.one_time_coupons ENABLE ROW LEVEL SECURITY';
    PERFORM pg_temp.drop_all_policies('public', 'one_time_coupons');
    EXECUTE 'CREATE POLICY "one_time_coupons_admin_all" ON public.one_time_coupons FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.check_one_time_coupon(p_code text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_valid boolean := false;
BEGIN
  SELECT (is_used = false) INTO v_valid
  FROM public.one_time_coupons
  WHERE code = UPPER(TRIM(p_code))
  LIMIT 1;
  RETURN COALESCE(v_valid, false);
END;
$$;

REVOKE ALL ON FUNCTION public.check_one_time_coupon(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_one_time_coupon(text) TO authenticated, service_role;

-- ============================================================================
-- 5. PUBLIC.WALLET_TRANSACTIONS (OWN READ · ADMIN WRITE)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'wallet_transactions') THEN
    EXECUTE 'ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY';
    PERFORM pg_temp.drop_all_policies('public', 'wallet_transactions');
    EXECUTE 'CREATE POLICY "wallet_tx_select_own_or_admin" ON public.wallet_transactions FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin())';
    EXECUTE 'CREATE POLICY "wallet_tx_admin_insert" ON public.wallet_transactions FOR INSERT TO authenticated WITH CHECK (public.is_admin())';
    EXECUTE 'CREATE POLICY "wallet_tx_admin_modify" ON public.wallet_transactions FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())';
    EXECUTE 'CREATE POLICY "wallet_tx_admin_delete" ON public.wallet_transactions FOR DELETE TO authenticated USING (public.is_admin())';
  END IF;
END $$;

-- ============================================================================
-- 6. CONFIG / CONTENT TABLES (PUBLIC READ · ADMIN WRITE ONLY)
-- ============================================================================
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['site_settings', 'site_images', 'teams', 'mobile_showcase_settings']
  LOOP
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = tbl) THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
      PERFORM pg_temp.drop_all_policies('public', tbl);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO public USING (true)', tbl || '_public_read', tbl);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (public.is_admin())', tbl || '_admin_insert', tbl);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())', tbl || '_admin_update', tbl);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (public.is_admin())', tbl || '_admin_delete', tbl);
    END IF;
  END LOOP;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'mobile_showcase_videos') THEN
    EXECUTE 'ALTER TABLE public.mobile_showcase_videos ENABLE ROW LEVEL SECURITY';
    PERFORM pg_temp.drop_all_policies('public', 'mobile_showcase_videos');
    EXECUTE 'CREATE POLICY "showcase_videos_public_read" ON public.mobile_showcase_videos FOR SELECT TO public USING (active = true OR public.is_admin())';
    EXECUTE 'CREATE POLICY "showcase_videos_admin_insert" ON public.mobile_showcase_videos FOR INSERT TO authenticated WITH CHECK (public.is_admin())';
    EXECUTE 'CREATE POLICY "showcase_videos_admin_update" ON public.mobile_showcase_videos FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())';
    EXECUTE 'CREATE POLICY "showcase_videos_admin_delete" ON public.mobile_showcase_videos FOR DELETE TO authenticated USING (public.is_admin())';
  END IF;
END $$;

-- ============================================================================
-- 7. STORAGE BUCKET: site-images (PUBLIC READ · ADMIN WRITE ONLY)
-- ============================================================================
DROP POLICY IF EXISTS "Public can view storage objects" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload storage objects" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update storage objects" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete storage objects" ON storage.objects;
DROP POLICY IF EXISTS "Public upload storage objects" ON storage.objects;
DROP POLICY IF EXISTS "Public update storage objects" ON storage.objects;
DROP POLICY IF EXISTS "Public delete storage objects" ON storage.objects;

CREATE POLICY "Public can view storage objects" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'site-images');

CREATE POLICY "Admins can upload storage objects" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'site-images' AND public.is_admin());

CREATE POLICY "Admins can update storage objects" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'site-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'site-images' AND public.is_admin());

CREATE POLICY "Admins can delete storage objects" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'site-images' AND public.is_admin());

-- ============================================================================
-- 8. SECURE RPCs (LOCKED search_path, ATOMIC WALLET DEDUCT, ADMIN CHECKS)
-- ============================================================================

-- Safe atomic wallet deduction for the currently signed-in user (prevents overdraft / client tampering)
DROP FUNCTION IF EXISTS public.deduct_own_wallet(numeric, text);
CREATE OR REPLACE FUNCTION public.deduct_own_wallet(p_amount numeric, p_description text DEFAULT 'Order payment')
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_balance numeric;
  v_new_balance numeric;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid wallet deduction amount';
  END IF;

  SELECT COALESCE(wallet_balance, 0) INTO v_balance
  FROM public.users
  WHERE id = v_uid
  FOR UPDATE;

  IF v_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient wallet balance';
  END IF;

  v_new_balance := v_balance - p_amount;

  PERFORM set_config('veloce.allow_wallet_deduct', '1', true);
  UPDATE public.users
  SET wallet_balance = v_new_balance
  WHERE id = v_uid;

  INSERT INTO public.wallet_transactions (user_id, amount, type, description)
  VALUES (v_uid, p_amount, 'debit', LEFT(COALESCE(p_description, 'Order payment'), 200));

  RETURN v_new_balance;
END;
$$;

REVOKE ALL ON FUNCTION public.deduct_own_wallet(numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.deduct_own_wallet(numeric, text) TO authenticated, service_role;

-- Admin-only arbitrary wallet adjustment RPC
DROP FUNCTION IF EXISTS public.update_wallet_balance(uuid, numeric);
CREATE OR REPLACE FUNCTION public.update_wallet_balance(p_user_id uuid, p_amount numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (
    current_user IN ('postgres', 'supabase_admin')
    OR COALESCE(auth.role(), '') = 'service_role'
    OR public.is_admin()
  ) THEN
    RAISE EXCEPTION 'Forbidden: admin only';
  END IF;

  UPDATE public.users
  SET wallet_balance = GREATEST(0, COALESCE(wallet_balance, 0) + p_amount)
  WHERE id = p_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.update_wallet_balance(uuid, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_wallet_balance(uuid, numeric) TO authenticated, service_role;

-- Admin-only delete user RPC (revoke anon!)
DROP FUNCTION IF EXISTS public.delete_user_admin(uuid);
CREATE OR REPLACE FUNCTION public.delete_user_admin(target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target_email text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: only admins can delete users';
  END IF;
  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot delete own account';
  END IF;

  SELECT LOWER(email) INTO v_target_email FROM public.users WHERE id = target_user_id;
  IF v_target_email = 'hemanthmadhusudhan@gmail.com' THEN
    RAISE EXCEPTION 'Cannot delete owner account';
  END IF;

  DELETE FROM public.users WHERE id = target_user_id;
  DELETE FROM auth.users WHERE id = target_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_user_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_user_admin(uuid) TO authenticated, service_role;

-- Harden deduct_product_stock (authenticated + service_role only, bounded qty)
DROP FUNCTION IF EXISTS public.deduct_product_stock(jsonb);
CREATE OR REPLACE FUNCTION public.deduct_product_stock(p_items jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  item jsonb;
  v_product_id text;
  v_qty int;
  v_size text;
  v_stock int;
  v_stock_by_size jsonb;
  v_new_total int;
  v_current_size_stock int;
BEGIN
  IF auth.uid() IS NULL AND COALESCE(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  FOR item IN SELECT * FROM jsonb_array_elements(COALESCE(p_items, '[]'::jsonb))
  LOOP
    v_product_id := item->>'id';
    v_qty := GREATEST(1, LEAST(50, COALESCE((item->>'qty')::int, 1)));
    v_size := COALESCE(item->>'size', '');

    IF v_product_id IS NULL OR v_product_id = '' THEN
      CONTINUE;
    END IF;

    SELECT stock, COALESCE(stock_by_size::jsonb, '{}'::jsonb)
    INTO v_stock, v_stock_by_size
    FROM public.products
    WHERE id = v_product_id
    FOR UPDATE;

    IF NOT FOUND THEN
      CONTINUE;
    END IF;

    IF jsonb_typeof(v_stock_by_size) != 'object' THEN
      v_stock_by_size := '{}'::jsonb;
    END IF;

    IF v_size <> '' AND v_stock_by_size ? v_size THEN
      v_current_size_stock := COALESCE((v_stock_by_size->>v_size)::int, 0);
      v_stock_by_size := jsonb_set(v_stock_by_size, array[v_size], to_jsonb(GREATEST(0, v_current_size_stock - v_qty)));
      SELECT COALESCE(SUM(value::text::int), 0) INTO v_new_total FROM jsonb_each(v_stock_by_size);
    ELSE
      v_new_total := GREATEST(0, COALESCE(v_stock, 0) - v_qty);
    END IF;

    UPDATE public.products
    SET stock = v_new_total,
        stock_by_size = NULLIF(v_stock_by_size, '{}'::jsonb)
    WHERE id = v_product_id;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.deduct_product_stock(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.deduct_product_stock(jsonb) TO authenticated, service_role;

-- Harden refund trigger search_path
CREATE OR REPLACE FUNCTION public.refund_wallet_on_cancel()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status <> 'cancelled' AND NEW.payment->>'method' = 'wallet' THEN
    PERFORM set_config('veloce.allow_wallet_deduct', '1', true);
    UPDATE public.users
    SET wallet_balance = COALESCE(wallet_balance, 0) + NEW.total
    WHERE id = NEW.user_id;

    INSERT INTO public.wallet_transactions (user_id, amount, type, description)
    VALUES (
      NEW.user_id,
      NEW.total,
      'credit',
      'Refund for cancelled order #' || substr(NEW.id::text, 1, 8)
    );
  END IF;
  RETURN NEW;
END;
$$;
