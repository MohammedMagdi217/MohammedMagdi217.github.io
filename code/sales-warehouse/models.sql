-- Raw export -> cleaned staging -> star schema -> one reporting table.

-- STAGING: one date format, tidy text, repeated lines removed.
CREATE TABLE stg_order_lines AS
SELECT DISTINCT
    order_id,
    CAST(line_no AS INTEGER) AS line_no,
    CASE WHEN order_date LIKE '__/__/____'
         THEN substr(order_date, 7, 4) || '-' || substr(order_date, 4, 2) || '-' || substr(order_date, 1, 2)
         ELSE order_date END AS order_date,
    customer_id,
    upper(substr(trim(city), 1, 1)) || lower(substr(trim(city), 2)) AS city,
    sku, product_name, category,
    CAST(quantity AS INTEGER) AS quantity,
    CAST(unit_price AS REAL) AS unit_price
FROM raw_orders;

-- DIMENSIONS
CREATE TABLE dim_product AS
SELECT ROW_NUMBER() OVER (ORDER BY sku) AS product_key, sku, product_name, category
FROM (SELECT DISTINCT sku, product_name, category FROM stg_order_lines);

CREATE TABLE dim_date AS
SELECT DISTINCT order_date AS date_key, substr(order_date, 1, 7) AS month,
       CAST(strftime('%w', order_date) AS INTEGER) AS weekday
FROM stg_order_lines;

-- Customer history (type 2): a new row each time a customer's city changes.
CREATE TABLE dim_customer AS
WITH days AS (
    SELECT DISTINCT customer_id, city, order_date FROM stg_order_lines
), changes AS (
    SELECT *, LAG(city) OVER (PARTITION BY customer_id ORDER BY order_date) AS previous_city FROM days
), versions AS (
    SELECT customer_id, city, order_date AS valid_from FROM changes
    WHERE previous_city IS NULL OR previous_city <> city
)
SELECT ROW_NUMBER() OVER (ORDER BY customer_id, valid_from) AS customer_key,
       customer_id, city, valid_from,
       COALESCE(LEAD(valid_from) OVER (PARTITION BY customer_id ORDER BY valid_from), '9999-12-31') AS valid_to
FROM versions;

-- FACT: one row per order line, tied to the customer row that was true on that day.
CREATE TABLE fct_order_lines AS
SELECT s.order_id, s.line_no, s.order_date AS date_key, c.customer_key, p.product_key,
       s.quantity, s.unit_price, ROUND(s.quantity * s.unit_price, 2) AS revenue
FROM stg_order_lines s
JOIN dim_product p USING (sku)
JOIN dim_customer c ON c.customer_id = s.customer_id
                   AND s.order_date >= c.valid_from AND s.order_date < c.valid_to;

-- REPORTING
CREATE TABLE mart_monthly_sales AS
SELECT d.month, p.category, SUM(f.revenue) AS revenue, SUM(f.quantity) AS units, COUNT(DISTINCT f.order_id) AS orders
FROM fct_order_lines f JOIN dim_date d USING (date_key) JOIN dim_product p USING (product_key)
GROUP BY d.month, p.category;
