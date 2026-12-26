-- Each test counts bad rows. Zero means it passed.
-- test: One row per order line
SELECT COUNT(*) - COUNT(DISTINCT order_id || '-' || line_no) FROM fct_order_lines;
-- test: No order line lost on the way
SELECT ABS((SELECT COUNT(DISTINCT order_id || '-' || line_no) FROM raw_orders) - (SELECT COUNT(*) FROM fct_order_lines));
-- test: Every line has a customer
SELECT COUNT(*) FROM fct_order_lines f LEFT JOIN dim_customer c USING (customer_key) WHERE c.customer_key IS NULL;
-- test: Every line has a product
SELECT COUNT(*) FROM fct_order_lines f LEFT JOIN dim_product p USING (product_key) WHERE p.product_key IS NULL;
-- test: All dates are real dates
SELECT COUNT(*) FROM dim_date WHERE date(date_key) IS NULL OR date(date_key) <> date_key;
-- test: Customer history never overlaps
SELECT COUNT(*) FROM dim_customer a JOIN dim_customer b
  ON a.customer_id = b.customer_id AND a.customer_key < b.customer_key AND a.valid_to > b.valid_from;
-- test: Quantities and prices are above zero
SELECT COUNT(*) FROM fct_order_lines WHERE quantity < 1 OR unit_price <= 0;
-- test: Report total equals the fact table
SELECT ABS((SELECT SUM(revenue) FROM mart_monthly_sales) - (SELECT SUM(revenue) FROM fct_order_lines)) > 0.01;
