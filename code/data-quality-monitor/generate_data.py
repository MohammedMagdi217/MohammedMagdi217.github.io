"""Creates 14 invented daily loads of a small shop database, with problems planted on known days."""
import random
import sqlite3
from datetime import date, timedelta

DAYS = [date(2026, 11, 10) + timedelta(days=i) for i in range(14)]

SCHEMA = """
CREATE TABLE customers (customer_id INTEGER, email TEXT, country TEXT, load_date TEXT);
CREATE TABLE products  (product_id INTEGER, name TEXT, price REAL, load_date TEXT);
CREATE TABLE orders    (order_id INTEGER, customer_id INTEGER, product_id INTEGER, quantity INTEGER, order_date TEXT, load_date TEXT);
CREATE TABLE payments  (payment_id INTEGER, order_id INTEGER, amount REAL, load_date TEXT);
"""


def build(seed: int = 11) -> sqlite3.Connection:
    rng = random.Random(seed)
    con = sqlite3.connect(":memory:")
    con.executescript(SCHEMA)
    for i, day in enumerate(DAYS):
        d = day.isoformat()
        customers = [[1000 + n, f"user{n}@example.com", rng.choice(["AE", "EG", "FR", "IN", "UK"]), d] for n in range(300)]
        products = [[n, f"Product {n}", round(rng.uniform(5, 90), 2), d] for n in range(1, 41)]
        price = {p[0]: p[2] for p in products}
        orders, payments = [], []
        for n in range(500):
            oid = (i + 1) * 10000 + n
            pid, qty = rng.randint(1, 40), rng.randint(1, 4)
            orders.append([oid, 1000 + rng.randrange(300), pid, qty, d, d])
            payments.append([oid + 500000, oid, round(price[pid] * qty, 2), d])

        if i in (4, 5):                                  # a sign-up form stopped sending emails
            for c in rng.sample(customers, 36 if i == 4 else 21):
                c[1] = None
        if i == 8:                                       # one file was loaded twice
            payments += [p[:] for p in payments[:60]]
        if i in (11, 12):                                # orders arrived before their customers
            for o in rng.sample(orders, 25 if i == 11 else 8):
                o[1] = 99999
        if i == 12:                                      # a price list with a lost decimal sign
            for p in products[:3]:
                p[2] = -p[2]

        for table, rows in [("customers", customers), ("products", products), ("orders", orders), ("payments", payments)]:
            con.executemany(f"INSERT INTO {table} VALUES ({', '.join('?' * len(rows[0]))})", rows)
    return con
