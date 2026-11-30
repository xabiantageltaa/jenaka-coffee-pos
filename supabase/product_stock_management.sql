-- ====================================================================
-- Jenaka Coffee POS & KDS — Automatic Stock Management Migration
-- ====================================================================

-- 1. Tambahkan kolom manajemen stok pada tabel products (Minuman & Makanan/Snack)
ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS track_stock BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS stock_quantity INTEGER NOT NULL DEFAULT 50 CHECK (stock_quantity >= 0);

ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0);

-- Berikan deskripsi dokumentasi kolom
COMMENT ON COLUMN public.products.track_stock IS 'Menentukan apakah produk ini melacak stok otomatis (true) atau tidak terbatas (false)';
COMMENT ON COLUMN public.products.stock_quantity IS 'Jumlah stok saat ini (otomatis berkurang saat transaksi selesai di POS)';
COMMENT ON COLUMN public.products.low_stock_threshold IS 'Batas ambang peringatan stok menipis (misal: <= 5 peringatan low stock)';

-- 2. Fungsi RPC Atomic untuk Pengurangan Stok saat Transaksi Kasir
-- Menggunakan SECURITY DEFINER agar kasir dapat memotong stok secara aman & atomik tanpa konflik race condition
CREATE OR REPLACE FUNCTION public.decrement_product_stock(p_product_id UUID, p_quantity INT)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_stock INT;
BEGIN
  UPDATE public.products
  SET stock_quantity = GREATEST(0, stock_quantity - p_quantity)
  WHERE product_id = p_product_id AND track_stock = true
  RETURNING stock_quantity INTO v_new_stock;

  RETURN COALESCE(v_new_stock, 0);
END;
$$;

GRANT EXECUTE ON FUNCTION public.decrement_product_stock(UUID, INT) TO authenticated;

-- 3. Kebijakan RLS cadangan (Fallback policy) agar staff terautentikasi dapat memperbarui stok
DROP POLICY IF EXISTS "Staff can update product stock" ON public.products;
CREATE POLICY "Staff can update product stock" ON public.products
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

-- 4. Pastikan tabel products masuk dalam Realtime Publication Supabase
-- Agar perubahan stok (Restock oleh Admin / Pengurangan oleh Kasir) langsung ter-update live di layar POS & Admin
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'products'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
  END IF;
END $$;
