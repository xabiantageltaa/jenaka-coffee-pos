-- ====================================================================
-- Jenaka Coffee POS & KDS — Initial Database Schema
-- Supabase PostgreSQL Baseline
-- ====================================================================

-- 1. Custom Types / Enums
CREATE TYPE user_role AS ENUM ('ADMIN', 'CASHIER', 'BARISTA');
CREATE TYPE order_type AS ENUM ('DINE_IN', 'TAKEAWAY');
CREATE TYPE payment_method AS ENUM ('CASH', 'QRIS');
CREATE TYPE transaction_status AS ENUM ('PAID', 'CANCELLED');
CREATE TYPE item_size AS ENUM ('REGULAR', 'LARGE');
CREATE TYPE sugar_level AS ENUM ('100%', '50%', '0%');
CREATE TYPE ice_level AS ENUM ('NORMAL', 'LESS', 'EXTRA');
CREATE TYPE item_status AS ENUM ('PENDING', 'IN_PROGRESS', 'READY');

-- 2. Staff Profiles Table (Linked 1:1 to auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  role user_role NOT NULL DEFAULT 'CASHIER',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger to auto-create profile on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  default_username text;
  default_role public.user_role := 'CASHIER'::public.user_role;
BEGIN
  -- 1. Tentukan username aman
  default_username := COALESCE(
    new.raw_user_meta_data->>'username',
    NULLIF(split_part(new.email, '@', 1), ''),
    'user_' || substr(new.id::text, 1, 8)
  );

  -- 2. Pastikan username unik di profiles jika terjadi tabrakan
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = default_username AND id <> new.id) THEN
    default_username := default_username || '_' || substr(new.id::text, 1, 4);
  END IF;

  -- 3. Tentukan role dengan aman
  IF new.raw_user_meta_data->>'role' IS NOT NULL THEN
    BEGIN
      default_role := (new.raw_user_meta_data->>'role')::public.user_role;
    EXCEPTION WHEN OTHERS THEN
      default_role := 'CASHIER'::public.user_role;
    END;
  END IF;

  -- 4. Masukkan ke public.profiles
  INSERT INTO public.profiles (id, username, email, full_name, role, is_active)
  VALUES (
    new.id,
    default_username,
    COALESCE(new.email, ''),
    COALESCE(new.raw_user_meta_data->>'full_name', default_username),
    default_role,
    true
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = EXCLUDED.full_name;

  RETURN new;
EXCEPTION WHEN OTHERS THEN
  -- Mencegah transaksi pembuatan user auth gagal/rollback
  RAISE WARNING 'handle_new_user error: %', SQLERRM;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Categories Table
CREATE TABLE categories (
  category_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Products Table
CREATE TABLE products (
  product_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES categories(category_id) ON DELETE RESTRICT,
  product_name VARCHAR(100) NOT NULL,
  description TEXT,
  price_regular DECIMAL(10,2) NOT NULL CHECK (price_regular >= 0),
  price_large DECIMAL(10,2) NOT NULL CHECK (price_large >= 0),
  is_regular_only BOOLEAN NOT NULL DEFAULT false,
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Transactions Table
CREATE TABLE transactions (
  transaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cashier_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  ticket_number VARCHAR(20) NOT NULL UNIQUE,
  customer_name VARCHAR(100) NOT NULL,
  order_type order_type NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL CHECK (subtotal >= 0),
  tax_amount DECIMAL(10,2) NOT NULL CHECK (tax_amount >= 0),
  grand_total DECIMAL(10,2) NOT NULL CHECK (grand_total >= 0),
  payment_method payment_method NOT NULL,
  cash_received DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (cash_received >= 0),
  change_given DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (change_given >= 0),
  transaction_status transaction_status NOT NULL DEFAULT 'PAID',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Transaction Items Table
CREATE TABLE transaction_items (
  item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES transactions(transaction_id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(product_id) ON DELETE RESTRICT,
  size item_size NOT NULL,
  sugar_level sugar_level NOT NULL,
  ice_level ice_level NOT NULL,
  special_notes TEXT,
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_price DECIMAL(10,2) NOT NULL CHECK (unit_price >= 0),
  subtotal_price DECIMAL(10,2) NOT NULL CHECK (subtotal_price >= 0),
  item_status item_status NOT NULL DEFAULT 'PENDING',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Indexes for Performance
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_available ON products(is_available);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
CREATE INDEX idx_transactions_status ON transactions(transaction_status);
CREATE INDEX idx_transaction_items_tx ON transaction_items(transaction_id);
CREATE INDEX idx_transaction_items_status ON transaction_items(item_status);

-- 8. Enable Row Level Security (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_items ENABLE ROW LEVEL SECURITY;

-- 9. Basic RLS Policies (Authenticated Staff)
CREATE POLICY "Staff can view active profiles" ON profiles
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin can update profiles" ON profiles
  FOR UPDATE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'ADMIN'
      AND profiles.is_active = true
    )
  );

CREATE POLICY "Staff can view categories" ON categories
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Staff can view products" ON products
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Staff can view transactions" ON transactions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Staff can view transaction items" ON transaction_items
  FOR SELECT TO authenticated USING (true);

-- Insert/Update permissions
CREATE POLICY "Cashier and Admin can create transactions" ON transactions
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('ADMIN', 'CASHIER')
      AND profiles.is_active = true
    )
  );

CREATE POLICY "Cashier and Admin can insert transaction items" ON transaction_items
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('ADMIN', 'CASHIER')
      AND profiles.is_active = true
    )
  );

CREATE POLICY "Barista and Admin can update item status" ON transaction_items
  FOR UPDATE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('ADMIN', 'BARISTA')
      AND profiles.is_active = true
    )
  );

CREATE POLICY "Admin can manage products" ON products
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'ADMIN'
      AND profiles.is_active = true
    )
  );

-- 10. Enable Supabase Realtime for KDS
ALTER PUBLICATION supabase_realtime ADD TABLE transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE transaction_items;
