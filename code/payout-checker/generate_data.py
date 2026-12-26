"""Creates one invented month of cafe orders, two delivery-app statements and bank lines.

Every name and number is made up. The problems planted here are written to
data/planted.csv, so the checks can be tested against a known answer.
"""
import csv
import random
from datetime import date, timedelta
from pathlib import Path

OUT = Path(__file__).parent / "data"
RATES = {"App A": 0.25, "App B": 0.22}
OVERCHARGED = {"App A": 0.27}
MONTH_START, DAYS = date(2026, 11, 1), 30


def main(seed: int = 7) -> None:
    rng = random.Random(seed)
    OUT.mkdir(exist_ok=True)
    orders, statement, planted, payouts = [], [], [], {}

    for n in range(1, 1201):
        app = "App A" if rng.random() < 0.65 else "App B"
        day = MONTH_START + timedelta(days=rng.randrange(DAYS))
        order_id = f"{app[-1]}{10000 + n}"
        gross = round(rng.uniform(22, 145), 2)
        orders.append([order_id, app, day.isoformat(), f"{gross:.2f}", "delivered"])

        roll = rng.random()
        if roll < 0.012:                       # delivered, but never on a statement
            planted.append([order_id, "missing_order"])
            continue

        rate = RATES[app]
        if app in OVERCHARGED and day.day >= 16:  # contract rate ignored from the 16th
            rate = OVERCHARGED[app]
            planted.append([order_id, "commission_too_high"])
        commission = round(gross * rate, 2)

        refund = 0.0
        if 0.012 <= roll < 0.022:              # refund taken for an order that arrived
            refund = gross
            planted.append([order_id, "refund_on_delivered"])

        batch = f"{app[-1]}-W{(day.day - 1) // 7 + 1}"
        net = round(gross - commission - refund, 2)
        statement.append([order_id, app, batch, f"{gross:.2f}", f"{commission:.2f}", f"{refund:.2f}", f"{net:.2f}"])
        payouts[batch] = payouts.get(batch, 0) + net

    bank = []
    for batch, amount in sorted(payouts.items()):
        if batch == "A-W5":                    # last payout had not arrived by month end
            planted.append([batch, "payout_not_received"])
            continue
        if batch == "B-W3":                    # paid short
            amount -= 180
            planted.append([batch, "payout_short"])
        bank.append([f"PAYOUT {batch}", f"{amount:.2f}"])

    contract = [[app, rate] for app, rate in RATES.items()]
    for name, header, rows in [
        ("orders", ["order_id", "app", "order_date", "gross", "status"], orders),
        ("statement", ["order_id", "app", "batch", "gross", "commission", "refund", "net"], statement),
        ("bank", ["reference", "amount"], bank),
        ("contract", ["app", "commission_rate"], contract),
        ("planted", ["ref", "problem"], planted),
    ]:
        with open(OUT / f"{name}.csv", "w", newline="") as f:
            csv.writer(f).writerows([header, *rows])


if __name__ == "__main__":
    main()
