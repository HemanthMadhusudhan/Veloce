-- SQL Script to update product prices in Supabase database
-- ₹699 -> ₹999
-- ₹749 -> ₹1099

UPDATE products
SET price = 999
WHERE price = 699;

UPDATE products
SET price = 1099
WHERE price = 749;

-- Verification
SELECT price, count(*) 
FROM products 
WHERE price IN (699, 749, 999, 1099)
GROUP BY price;
