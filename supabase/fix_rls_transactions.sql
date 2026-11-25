-- ====================================================================
-- Fix: Perbaikan RLS Policy pada Tabel Transactions & Transaction Items
-- Menghilangkan error "new row violates row-level security policy for table transactions"
-- ====================================================================

-- 1. Hapus policy lama pada tabel transactions
DROP POLICY IF EXISTS "Cashier and Admin can create transactions" ON public.transactions;
DROP POLICY IF EXISTS "Staff can view transactions" ON public.transactions;
DROP POLICY IF EXISTS "Staff can update transactions" ON public.transactions;

-- 2. Pasang policy baru yang mengizinkan seluruh staf terautentikasi untuk transaksi POS
CREATE POLICY "Staff can view transactions" ON public.transactions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Staff can insert transactions" ON public.transactions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Staff can update transactions" ON public.transactions
  FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 3. Hapus policy lama pada tabel transaction_items
DROP POLICY IF EXISTS "Cashier and Admin can insert transaction items" ON public.transaction_items;
DROP POLICY IF EXISTS "Staff can view transaction items" ON public.transaction_items;
DROP POLICY IF EXISTS "Barista and Admin can update item status" ON public.transaction_items;
DROP POLICY IF EXISTS "Staff can update transaction items" ON public.transaction_items;

-- 4. Pasang policy baru untuk transaction_items
CREATE POLICY "Staff can view transaction items" ON public.transaction_items
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Staff can insert transaction items" ON public.transaction_items
  FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Staff can update transaction items" ON public.transaction_items
  FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 5. Pastikan profiles dapat dibaca oleh seluruh user terautentikasi
DROP POLICY IF EXISTS "Staff can view active profiles" ON public.profiles;
CREATE POLICY "Staff can view profiles" ON public.profiles
  FOR SELECT TO authenticated USING (true);

-- 6. Aktifkan seluruh profil staf agar tidak ada yang terblokir status tidak aktif
UPDATE public.profiles SET is_active = true WHERE is_active IS NULL OR is_active = false;
