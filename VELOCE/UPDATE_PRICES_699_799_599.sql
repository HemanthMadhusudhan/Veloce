-- SQL Script to update jersey prices in Supabase database
-- ₹999  -> ₹699
-- ₹1099 -> ₹799
-- ₹899  -> ₹599

UPDATE products
SET price = 699
WHERE price = 999;

UPDATE products
SET price = 799
WHERE price = 1099;

UPDATE products
SET price = 599
WHERE price = 899;

-- Verification
SELECT price, count(*)
FROM products
GROUP BY price
ORDER BY price;
