-- One row per problem, in the same shape, so every check adds to one claim list.
-- amount = what the cafe is owed.
CREATE VIEW findings AS

-- 1. Delivered orders that never reached a statement: owed the full net amount.
SELECT o.order_id AS ref, o.app, 'missing_order' AS problem,
       ROUND(o.gross * (1 - c.commission_rate), 2) AS amount
FROM orders o
JOIN contract c USING (app)
LEFT JOIN statement s USING (order_id)
WHERE o.status = 'delivered' AND s.order_id IS NULL

UNION ALL
-- 2. Commission above the contract rate. One cent of tolerance for rounding.
SELECT s.order_id, s.app, 'commission_too_high',
       ROUND(s.commission - s.gross * c.commission_rate, 2)
FROM statement s
JOIN contract c USING (app)
WHERE s.commission - s.gross * c.commission_rate > 0.01

UNION ALL
-- 3. Refund taken although the cafe delivered the order.
SELECT s.order_id, s.app, 'refund_on_delivered', s.refund
FROM statement s
JOIN orders o USING (order_id)
WHERE s.refund > 0 AND o.status = 'delivered'

UNION ALL
-- 4 and 5. Statement totals against the bank, per payout batch.
SELECT t.batch, t.app,
       CASE WHEN b.amount IS NULL THEN 'payout_not_received' ELSE 'payout_short' END,
       ROUND(t.net - COALESCE(b.amount, 0), 2)
FROM (SELECT batch, app, SUM(net) AS net FROM statement GROUP BY batch, app) t
LEFT JOIN bank b ON b.reference = 'PAYOUT ' || t.batch
WHERE t.net - COALESCE(b.amount, 0) > 0.05;
