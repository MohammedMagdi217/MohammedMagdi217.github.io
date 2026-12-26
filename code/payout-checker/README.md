# Delivery payout checker

Personal project. Sample data only: every shop, app and number is invented. Built with AI-assisted development.

A cafe sells through delivery apps, and each app pays out in batches after taking commission and refunds. This project compares three sources (the cafe's orders, the app statements and the bank) and lists what the cafe can claim back.

| Check | What it catches |
| --- | --- |
| `missing_order` | Delivered, but never on a statement |
| `commission_too_high` | Charged above the contract rate |
| `refund_on_delivered` | Refunded although the order arrived |
| `payout_short` | Bank amount below the statement total |
| `payout_not_received` | Batch that has not reached the bank |

## Run it

Python 3.10 or newer, no packages needed.

```
python generate_data.py
python run.py
python test_checks.py
```

The data generator records every problem it plants. The test passes only if the checks find all of them and nothing else.
