-- Each check returns the number of failing rows for one load date (:day).
-- The comment above each query holds its name, its table and what it means.

-- check: customers_id_unique | customers | Customer IDs are never repeated
SELECT COALESCE(SUM(n - 1), 0) FROM (SELECT COUNT(*) AS n FROM customers WHERE load_date = :day GROUP BY customer_id);

-- check: customers_email_present | customers | Every customer has an email
SELECT COUNT(*) FROM customers WHERE load_date = :day AND (email IS NULL OR email = '');

-- check: products_price_positive | products | Prices are above zero
SELECT COUNT(*) FROM products WHERE load_date = :day AND (price IS NULL OR price <= 0);

-- check: orders_customer_exists | orders | Every order points to a real customer
SELECT COUNT(*) FROM orders o WHERE o.load_date = :day
  AND NOT EXISTS (SELECT 1 FROM customers c WHERE c.customer_id = o.customer_id AND c.load_date = o.load_date);

-- check: orders_product_exists | orders | Every order points to a real product
SELECT COUNT(*) FROM orders o WHERE o.load_date = :day
  AND NOT EXISTS (SELECT 1 FROM products p WHERE p.product_id = o.product_id AND p.load_date = o.load_date);

-- check: orders_quantity_valid | orders | Quantities are 1 or more
SELECT COUNT(*) FROM orders WHERE load_date = :day AND (quantity IS NULL OR quantity < 1);

-- check: payments_id_unique | payments | Payments are never loaded twice
SELECT COALESCE(SUM(n - 1), 0) FROM (SELECT COUNT(*) AS n FROM payments WHERE load_date = :day GROUP BY payment_id);

-- check: payments_order_exists | payments | Every payment belongs to an order
SELECT COUNT(*) FROM payments p WHERE p.load_date = :day
  AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.order_id = p.order_id AND o.load_date = p.load_date);
