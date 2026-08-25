-- ============================================================================
-- VELOCE WEAR: FIX PRODUCTS PERMISSIONS & SCHEMA SCRIPT
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)
-- ============================================================================

-- 1. Ensure all columns exist on the `products` table
ALTER TABLE IF EXISTS public.products ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE IF EXISTS public.products ADD COLUMN IF NOT EXISTS player text;
ALTER TABLE IF EXISTS public.products ADD COLUMN IF NOT EXISTS driver text;
ALTER TABLE IF EXISTS public.products ADD COLUMN IF NOT EXISTS series text;
ALTER TABLE IF EXISTS public.products ADD COLUMN IF NOT EXISTS zone text;
ALTER TABLE IF EXISTS public.products ADD COLUMN IF NOT EXISTS has_video boolean DEFAULT false;
ALTER TABLE IF EXISTS public.products ADD COLUMN IF NOT EXISTS has_360 boolean DEFAULT false;
ALTER TABLE IF EXISTS public.products ADD COLUMN IF NOT EXISTS stock_by_size jsonb;

-- 2. Ensure category check constraint allows all categories
ALTER TABLE IF EXISTS public.products DROP CONSTRAINT IF EXISTS products_category_check;
ALTER TABLE IF EXISTS public.products ADD CONSTRAINT products_category_check 
  CHECK (category IN ('football', 'f1', 'worldcup', 'basketball', 'cricket', 'badminton', 'accessories', 'retro'));

-- 3. Enable RLS on products table
ALTER TABLE IF EXISTS public.products ENABLE ROW LEVEL SECURITY;

-- 4. Clean up old policies on products
DROP POLICY IF EXISTS "Public can view products" ON public.products;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.products;
DROP POLICY IF EXISTS "Allow public read" ON public.products;
DROP POLICY IF EXISTS "Allow admin all" ON public.products;
DROP POLICY IF EXISTS "Admins can insert products" ON public.products;
DROP POLICY IF EXISTS "Admins can update products" ON public.products;
DROP POLICY IF EXISTS "Admins can delete products" ON public.products;
DROP POLICY IF EXISTS "Public read products" ON public.products;
DROP POLICY IF EXISTS "Enable full access for admins on products" ON public.products;
DROP POLICY IF EXISTS "Public full access products" ON public.products;
DROP POLICY IF EXISTS "Public insert products" ON public.products;
DROP POLICY IF EXISTS "Public update products" ON public.products;
DROP POLICY IF EXISTS "Public delete products" ON public.products;

-- 5. Open full access policies on products (Admin panel is gated by client-side auth & AdminGate)
CREATE POLICY "Public read products" ON public.products
FOR SELECT TO public
USING (true);

CREATE POLICY "Public insert products" ON public.products
FOR INSERT TO public
WITH CHECK (true);

CREATE POLICY "Public update products" ON public.products
FOR UPDATE TO public
USING (true)
WITH CHECK (true);

CREATE POLICY "Public delete products" ON public.products
FOR DELETE TO public
USING (true);

-- 6. Realtime replication publication for products
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

-- 7. Ensure Storage Bucket exists and has proper permissions
INSERT INTO storage.buckets (id, name, public)
VALUES ('site-images', 'site-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Storage Policies for public read and upload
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

CREATE POLICY "Public upload storage objects" ON storage.objects
FOR INSERT TO public
WITH CHECK (bucket_id = 'site-images');

CREATE POLICY "Public update storage objects" ON storage.objects
FOR UPDATE TO public
USING (bucket_id = 'site-images')
WITH CHECK (bucket_id = 'site-images');

CREATE POLICY "Public delete storage objects" ON storage.objects
FOR DELETE TO public
USING (bucket_id = 'site-images');
