"""Creates raw, messy order lines the way a shop system might export them. All invented."""
import csv
import random
from datetime import date, timedelta
from pathlib import Path

OUT = Path(__file__).parent / "data"
CATEGORIES = {"Coffee": (18, 60), "Equipment": (90, 420), "Mugs": (25, 80), "Gifts": (30, 150)}
CITIES = ["Cairo", "Dubai", "Lyon", "Mumbai", "Leeds"]


def main(seed: int = 5) -> None:
    rng = random.Random(seed)
    OUT.mkdir(exist_ok=True)
    products = []
    for cat, (lo, hi) in CATEGORIES.items():
        for n in range(1, 9):
            products.append((f"{cat[:2].upper()}{n:02}", f"{cat} item {n}", cat, round(rng.uniform(lo, hi), 2)))

    customers = {f"C{n:04}": rng.choice(CITIES) for n in range(1, 401)}
    rows, start = [], date(2026, 1, 1)
    for n in range(1, 6001):
        day = start + timedelta(days=min(int(rng.triangular(0, 334, 250)), 333))
        cid = f"C{rng.randint(1, 400):04}"
        if rng.random() < 0.004:                       # some customers move, which history must keep
            customers[cid] = rng.choice(CITIES)
        for line in range(1, rng.choice([1, 1, 2, 3]) + 1):
            sku, name, cat, price = rng.choice(products)
            qty = rng.randint(1, 3)
            rows.append([day, f"O{n:05}", line, cid, customers[cid], sku, name, cat, qty, price])
    rows.sort(key=lambda r: (r[0], r[1], r[2]))

    # A moved customer keeps one city per day, in date order.
    moves, city_now = {}, {}
    for r in rows:
        city_now.setdefault(r[3], r[4])
        if r[4] != city_now[r[3]] and rng.random() < 0.5:
            city_now[r[3]] = r[4]
        moves.setdefault((r[3], r[0]), city_now[r[3]])
        r[4] = moves[(r[3], r[0])]

    messy = []
    for r in rows:
        d = r[0].strftime("%d/%m/%Y") if rng.random() < 0.3 else r[0].isoformat()   # two date formats
        city = r[4].upper() + " " if rng.random() < 0.15 else r[4]                  # untidy text
        messy.append([r[1], r[2], d, r[3], city, r[5], r[6], r[7], r[8], f"{r[9]:.2f}"])
    messy += [m[:] for m in rng.sample(messy, 140)]                                 # repeated lines

    with open(OUT / "raw_orders.csv", "w", newline="") as f:
        csv.writer(f).writerows(
            [["order_id", "line_no", "order_date", "customer_id", "city", "sku", "product_name", "category", "quantity", "unit_price"], *messy]
        )


if __name__ == "__main__":
    main()
