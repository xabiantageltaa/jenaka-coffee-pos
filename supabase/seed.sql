-- ====================================================================
-- Jenaka Coffee POS & KDS — Seed Data (Berdasarkan Wireframe POS)
-- Catatan: Menggunakan format UUID heksadesimal valid [0-9a-f]
-- ====================================================================

-- 1. Seed Categories
INSERT INTO categories (category_id, category_name, description) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'Coffee', 'Minuman olahan espresso pilihan'),
  ('c2000000-0000-0000-0000-000000000002', 'Non-Coffee', 'Minuman signature segar tanpa kopi'),
  ('c3000000-0000-0000-0000-000000000003', 'Tea & Soda', 'Olahan teh dan mocktail soda menyegarkan'),
  ('c4000000-0000-0000-0000-000000000004', 'Snack', 'Aneka camilan gurih dan manis pendamping kopi'),
  ('c5000000-0000-0000-0000-000000000005', 'Food', 'Makanan utama rice bowl, pasta, dan olahan ayam')
ON CONFLICT (category_name) DO UPDATE 
SET description = EXCLUDED.description;

-- 2. Seed Products (9 Coffee, 6 Non-Coffee, 3 Tea & Soda, 6 Snack, 6 Food = 30 Products)
INSERT INTO products (product_id, category_id, product_name, description, price_regular, price_large, is_regular_only, is_available) VALUES
  -- Coffee Category (category_id: c1000000-0000-0000-0000-000000000001)
  ('b1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'Americano', 'Classic espresso with hot water', 18000, 18000, true, true),
  ('b1000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000001', 'Jenaka Coffee', 'Iced coffee with signature syrup', 18000, 22000, false, true),
  ('b1000000-0000-0000-0000-000000000003', 'c1000000-0000-0000-0000-000000000001', 'Jenaka Aren', 'Palm sugar syrup with strong espresso', 18000, 22000, false, true),
  ('b1000000-0000-0000-0000-000000000004', 'c1000000-0000-0000-0000-000000000001', 'Coffee Latte', 'Bold espresso and steamed milk', 18000, 22000, false, true),
  ('b1000000-0000-0000-0000-000000000005', 'c1000000-0000-0000-0000-000000000001', 'Butterscotch Coffee', 'Bold espresso and butterscotch syrup', 18000, 22000, false, true),
  ('b1000000-0000-0000-0000-000000000006', 'c1000000-0000-0000-0000-000000000001', 'Hazelnut Coffee', 'Bold espresso and hazelnut syrup', 18000, 22000, false, true),
  ('b1000000-0000-0000-0000-000000000007', 'c1000000-0000-0000-0000-000000000001', 'Cappuccino Latte', 'Bold espresso with velvety foam', 18000, 22000, false, true),
  ('b1000000-0000-0000-0000-000000000008', 'c1000000-0000-0000-0000-000000000001', 'Caramel Coffee', 'Bold espresso and caramel syrup', 18000, 22000, false, true),
  ('b1000000-0000-0000-0000-000000000009', 'c1000000-0000-0000-0000-000000000001', 'Pandan Coffee', 'Signature pandan syrup with bold espresso', 18000, 22000, false, true),

  -- Non-Coffee Category (category_id: c2000000-0000-0000-0000-000000000002)
  ('b2000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000002', 'Matcha Latte', 'Creamy matcha with signature milk', 18000, 22000, false, true),
  ('b2000000-0000-0000-0000-000000000002', 'c2000000-0000-0000-0000-000000000002', 'Pink Rush', 'Strawberry syrup shake with creamy milk', 18000, 22000, false, true),
  ('b2000000-0000-0000-0000-000000000003', 'c2000000-0000-0000-0000-000000000002', 'Green Rush', 'Melon syrup shake with creamy milk', 18000, 22000, false, true),
  ('b2000000-0000-0000-0000-000000000004', 'c2000000-0000-0000-0000-000000000002', 'Rush Berry', 'Blueberry syrup shake with creamy milk', 18000, 22000, false, true),
  ('b2000000-0000-0000-0000-000000000005', 'c2000000-0000-0000-0000-000000000002', 'Dark Choco', 'Chocolate shake with milk', 18000, 22000, false, true),
  ('b2000000-0000-0000-0000-000000000006', 'c2000000-0000-0000-0000-000000000002', 'Choco Hazel', 'Chocolate shake with hazelnut syrup and milk', 18000, 22000, false, true),

  -- Tea & Soda Category (category_id: c3000000-0000-0000-0000-000000000003)
  ('b3000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000003', 'Lemon Tea', 'Lemon syrup with tea', 18000, 22000, false, true),
  ('b3000000-0000-0000-0000-000000000002', 'c3000000-0000-0000-0000-000000000003', 'Red Hell', 'Strawberry syrup with soda', 18000, 22000, false, true),
  ('b3000000-0000-0000-0000-000000000003', 'c3000000-0000-0000-0000-000000000003', 'Green Chill', 'Melon syrup with soda', 18000, 22000, false, true),

  -- Snack Category (category_id: c4000000-0000-0000-0000-000000000004)
  ('b4000000-0000-0000-0000-000000000001', 'c4000000-0000-0000-0000-000000000004', 'French Fries', 'Kentang goreng with sauce and mayonnaise', 15000, 15000, true, true),
  ('b4000000-0000-0000-0000-000000000002', 'c4000000-0000-0000-0000-000000000004', 'Crispy Enoki', 'Jamur enoki with crispy flour', 15000, 15000, true, true),
  ('b4000000-0000-0000-0000-000000000003', 'c4000000-0000-0000-0000-000000000004', 'Onion Rings', 'Potongan bawang bombay with crispy flour', 12000, 12000, true, true),
  ('b4000000-0000-0000-0000-000000000004', 'c4000000-0000-0000-0000-000000000004', 'Mix Platter', 'Kentang goreng, nugget goreng, onion rings, sosis goreng, bakso', 25000, 25000, true, true),
  ('b4000000-0000-0000-0000-000000000005', 'c4000000-0000-0000-0000-000000000004', 'Cheese Cake', 'Slices of cake with a dominant creamy and soft cheese flavor', 25000, 25000, true, true),
  ('b4000000-0000-0000-0000-000000000006', 'c4000000-0000-0000-0000-000000000004', 'Pisang Ganduik', 'Banana pop with palm sugar powder', 15000, 15000, true, true),

  -- Food Category (category_id: c5000000-0000-0000-0000-000000000005)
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
