"""Builds the warehouse from the raw file, then runs every test."""
import csv
import re
import sqlite3
from pathlib import Path

HERE = Path(__file__).parent


def build() -> sqlite3.Connection:
    con = sqlite3.connect(":memory:")
    with open(HERE / "data" / "raw_orders.csv", newline="") as f:
        rows = list(csv.reader(f))
    con.execute(f"CREATE TABLE raw_orders ({', '.join(c + ' TEXT' for c in rows[0])})")
    con.executemany(f"INSERT INTO raw_orders VALUES ({', '.join('?' * len(rows[0]))})", rows[1:])
    con.executescript((HERE / "models.sql").read_text())
    return con


def run_tests(con: sqlite3.Connection) -> list[tuple[str, int]]:
    text = (HERE / "tests.sql").read_text()
    return [(name.strip(), con.execute(sql).fetchone()[0]) for name, sql in re.findall(r"-- test: ([^\n]+)\n(.+?);", text, flags=re.DOTALL)]


if __name__ == "__main__":
    con = build()
    for table in ("raw_orders", "stg_order_lines", "dim_customer", "dim_product", "dim_date", "fct_order_lines", "mart_monthly_sales"):
        print(f"{table:<22}{con.execute(f'SELECT COUNT(*) FROM {table}').fetchone()[0]:>8,} rows")
    tests = run_tests(con)
    for name, bad in tests:
        print("PASS" if bad == 0 else f"FAIL ({bad})", name)
    raise SystemExit(any(bad for _, bad in tests))
