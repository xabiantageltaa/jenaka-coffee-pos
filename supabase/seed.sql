-- ====================================================================
-- Jenaka Coffee POS & KDS — Seed Data
-- ====================================================================

-- 1. Seed Categories
INSERT INTO categories (category_id, category_name, description) VALUES
  ('c1111111-1111-1111-1111-111111111111', 'Coffee', 'Minuman berbasis espresso dan olahan kopi'),
  ('c2222222-2222-2222-2222-222222222222', 'Non-Coffee', 'Minuman signature tanpa kandungan kopi'),
  ('c3333333-3333-3333-3333-333333333333', 'Tea & Soda', 'Aneka olahan teh segar dan mocktail soda')
ON CONFLICT (category_name) DO NOTHING;

-- 2. Seed Products
INSERT INTO products (product_id, category_id, product_name, price_regular, price_large, is_regular_only, is_available) VALUES
  -- Coffee Category
  ('p1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'Americano', 18000, 18000, true, true),
  ('p2222222-2222-2222-2222-222222222222', 'c1111111-1111-1111-1111-111111111111', 'Caffe Latte', 20000, 24000, false, true),
  ('p3333333-3333-3333-3333-333333333333', 'c1111111-1111-1111-1111-111111111111', 'Cappuccino', 20000, 24000, false, true),
  ('p4444444-4444-4444-4444-444444444444', 'c1111111-1111-1111-1111-111111111111', 'Caramel Macchiato', 22000, 26000, false, true),
  
  -- Non-Coffee Category
  ('p5555555-5555-5555-5555-555555555555', 'c2222222-2222-2222-2222-222222222222', 'Matcha Latte', 22000, 26000, false, true),
  ('p6666666-6666-6666-6666-666666666666', 'c2222222-2222-2222-2222-222222222222', 'Chocolate Signature', 20000, 24000, false, true),
  ('p7777777-7777-7777-7777-777777777777', 'c2222222-2222-2222-2222-222222222222', 'Red Velvet Latte', 22000, 26000, false, true),
  
  -- Tea & Soda Category
  ('p8888888-8888-8888-8888-888888888888', 'c3333333-3333-3333-3333-333333333333', 'Lemon Tea Fresh', 15000, 18000, false, true),
  ('p9999999-9999-9999-9999-999999999999', 'c3333333-3333-3333-3333-333333333333', 'Lychee Berry Soda', 18000, 22000, false, true)
ON CONFLICT DO NOTHING;
