-- ====================================================================
-- Jenaka Coffee POS & KDS — Seed Data Tambahan: Kategori Snack & Food
-- Jalankan skrip ini pada SQL Editor Supabase untuk menambahkan menu baru
-- ====================================================================

-- 1. Tambah Kategori Baru: Snack dan Food
INSERT INTO categories (category_id, category_name, description) VALUES
  ('c4000000-0000-0000-0000-000000000004', 'Snack', 'Aneka camilan gurih dan manis pendamping kopi'),
  ('c5000000-0000-0000-0000-000000000005', 'Food', 'Makanan utama rice bowl, pasta, dan olahan ayam')
ON CONFLICT (category_name) DO UPDATE 
SET description = EXCLUDED.description;

-- 2. Tambah Menu Produk Snack (6 Menu) & Food (6 Menu)
-- Catatan: Sesuai arahan, harga hanya 1 harga tetap (is_regular_only = true)
INSERT INTO products (product_id, category_id, product_name, description, price_regular, price_large, is_regular_only, is_available) VALUES
  -- === Kategori Snack (c4000000-0000-0000-0000-000000000004) ===
  ('b4000000-0000-0000-0000-000000000001', 'c4000000-0000-0000-0000-000000000004', 'French Fries', 'Kentang goreng with sauce and mayonnaise', 15000, 15000, true, true),
  ('b4000000-0000-0000-0000-000000000002', 'c4000000-0000-0000-0000-000000000004', 'Crispy Enoki', 'Jamur enoki with crispy flour', 15000, 15000, true, true),
  ('b4000000-0000-0000-0000-000000000003', 'c4000000-0000-0000-0000-000000000004', 'Onion Rings', 'Potongan bawang bombay with crispy flour', 12000, 12000, true, true),
  ('b4000000-0000-0000-0000-000000000004', 'c4000000-0000-0000-0000-000000000004', 'Mix Platter', 'Kentang goreng, nugget goreng, onion rings, sosis goreng, bakso', 25000, 25000, true, true),
  ('b4000000-0000-0000-0000-000000000005', 'c4000000-0000-0000-0000-000000000004', 'Cheese Cake', 'Slices of cake with a dominant creamy and soft cheese flavor', 25000, 25000, true, true),
  ('b4000000-0000-0000-0000-000000000006', 'c4000000-0000-0000-0000-000000000004', 'Pisang Ganduik', 'Banana pop with palm sugar powder', 15000, 15000, true, true),

  -- === Kategori Food (c5000000-0000-0000-0000-000000000005) ===
  ('b5000000-0000-0000-0000-000000000001', 'c5000000-0000-0000-0000-000000000005', 'Jenaka Rice Bowl', 'A bowl of rice with sliced chicken', 22000, 22000, true, true),
  ('b5000000-0000-0000-0000-000000000002', 'c5000000-0000-0000-0000-000000000005', 'Cheasy Chicken Mac', 'Macaroni with creamy cheese and chicken pieces', 20000, 20000, true, true),
  ('b5000000-0000-0000-0000-000000000003', 'c5000000-0000-0000-0000-000000000005', 'Jenaka Ramen', 'Indomie ramen with creamy sauce and complete toppings', 16000, 16000, true, true),
  ('b5000000-0000-0000-0000-000000000004', 'c5000000-0000-0000-0000-000000000005', 'Jenaka Spaghetti', 'Spaghetti with bolognese and jenaka sauce', 17000, 17000, true, true),
  ('b5000000-0000-0000-0000-000000000005', 'c5000000-0000-0000-0000-000000000005', 'Ayam Sambal Matah', 'Diced chicken with hot rice and sambal matah', 23000, 23000, true, true),
  ('b5000000-0000-0000-0000-000000000006', 'c5000000-0000-0000-0000-000000000005', 'Ayam Black Pepper', 'Diced chicken with hot rice and black pepper sauce', 23000, 23000, true, true)
ON CONFLICT (product_id) DO UPDATE
SET product_name = EXCLUDED.product_name,
    description = EXCLUDED.description,
    price_regular = EXCLUDED.price_regular,
    price_large = EXCLUDED.price_large,
    is_regular_only = EXCLUDED.is_regular_only,
    is_available = EXCLUDED.is_available;
