-- ====================================================================
-- Jenaka Coffee POS & KDS — Seed Data (Berdasarkan Wireframe POS)
-- ====================================================================

-- 1. Seed Categories
INSERT INTO categories (category_id, category_name, description) VALUES
  ('c1111111-1111-1111-1111-111111111111', 'Coffee', 'Minuman olahan espresso pilihan'),
  ('c2222222-2222-2222-2222-222222222222', 'Non-Coffee', 'Minuman signature segar tanpa kopi'),
  ('c3333333-3333-3333-3333-333333333333', 'Tea & Soda', 'Olahan teh dan mocktail soda menyegarkan')
ON CONFLICT (category_name) DO UPDATE 
SET description = EXCLUDED.description;

-- 2. Seed Products (9 Coffee, 6 Non-Coffee, 3 Tea & Soda)
INSERT INTO products (product_id, category_id, product_name, description, price_regular, price_large, is_regular_only, is_available) VALUES
  -- Coffee Category
  ('p1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'Americano', 'Classic espresso with hot water', 18000, 18000, true, true),
  ('p1111111-1111-1111-1111-111111111112', 'c1111111-1111-1111-1111-111111111111', 'Jenaka Coffee', 'Iced coffee with signature syrup', 18000, 22000, false, true),
  ('p1111111-1111-1111-1111-111111111113', 'c1111111-1111-1111-1111-111111111111', 'Jenaka Aren', 'Palm sugar syrup with strong espresso', 18000, 22000, false, true),
  ('p1111111-1111-1111-1111-111111111114', 'c1111111-1111-1111-1111-111111111111', 'Coffee Latte', 'Bold espresso and steamed milk', 18000, 22000, false, true),
  ('p1111111-1111-1111-1111-111111111115', 'c1111111-1111-1111-1111-111111111111', 'Butterscotch Coffee', 'Bold espresso and butterscotch syrup', 18000, 22000, false, true),
  ('p1111111-1111-1111-1111-111111111116', 'c1111111-1111-1111-1111-111111111111', 'Hazelnut Coffee', 'Bold espresso and hazelnut syrup', 18000, 22000, false, true),
  ('p1111111-1111-1111-1111-111111111117', 'c1111111-1111-1111-1111-111111111111', 'Cappuccino Latte', 'Bold espresso with velvety foam', 18000, 22000, false, true),
  ('p1111111-1111-1111-1111-111111111118', 'c1111111-1111-1111-1111-111111111111', 'Caramel Coffee', 'Bold espresso and caramel syrup', 18000, 22000, false, true),
  ('p1111111-1111-1111-1111-111111111119', 'c1111111-1111-1111-1111-111111111111', 'Pandan Coffee', 'Signature pandan syrup with bold espresso', 18000, 22000, false, true),

  -- Non-Coffee Category
  ('p2222222-2222-2222-2222-222222222221', 'c2222222-2222-2222-2222-222222222222', 'Matcha Latte', 'Creamy matcha with signature milk', 18000, 22000, false, true),
  ('p2222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', 'Pink Rush', 'Strawberry syrup shake with creamy milk', 18000, 22000, false, true),
  ('p2222222-2222-2222-2222-222222222223', 'c2222222-2222-2222-2222-222222222222', 'Green Rush', 'Melon syrup shake with creamy milk', 18000, 22000, false, true),
  ('p2222222-2222-2222-2222-222222222224', 'c2222222-2222-2222-2222-222222222222', 'Rush Berry', 'Blueberry syrup shake with creamy milk', 18000, 22000, false, true),
  ('p2222222-2222-2222-2222-222222222225', 'c2222222-2222-2222-2222-222222222222', 'Dark Choco', 'Chocolate shake with milk', 18000, 22000, false, true),
  ('p2222222-2222-2222-2222-222222222226', 'c2222222-2222-2222-2222-222222222222', 'Choco Hazel', 'Chocolate shake with hazelnut syrup and milk', 18000, 22000, false, true),

  -- Tea & Soda Category
  ('p3333333-3333-3333-3333-333333333331', 'c3333333-3333-3333-3333-333333333333', 'Lemon Tea', 'Lemon syrup with tea', 18000, 22000, false, true),
  ('p3333333-3333-3333-3333-333333333332', 'c3333333-3333-3333-3333-333333333333', 'Red Hell', 'Strawberry syrup with soda', 18000, 22000, false, true),
  ('p3333333-3333-3333-3333-333333333333', 'c3333333-3333-3333-3333-333333333333', 'Green Chill', 'Melon syrup with soda', 18000, 22000, false, true)
ON CONFLICT (product_id) DO UPDATE
SET product_name = EXCLUDED.product_name,
    description = EXCLUDED.description,
    price_regular = EXCLUDED.price_regular,
    price_large = EXCLUDED.price_large,
    is_regular_only = EXCLUDED.is_regular_only,
    is_available = EXCLUDED.is_available;
