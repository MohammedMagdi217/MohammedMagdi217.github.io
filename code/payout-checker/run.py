"""Loads the CSV files into SQLite, runs checks.sql and writes the claim list."""
import csv
import sqlite3
from pathlib import Path

HERE = Path(__file__).parent
NUMERIC = {"gross", "commission", "refund", "net", "amount", "commission_rate"}


def load(con: sqlite3.Connection, name: str) -> None:
    with open(HERE / "data" / f"{name}.csv", newline="") as f:
        rows = list(csv.reader(f))
    header, body = rows[0], rows[1:]
    cols = ", ".join(f"{c} {'REAL' if c in NUMERIC else 'TEXT'}" for c in header)
    con.execute(f"CREATE TABLE {name} ({cols})")
    con.executemany(f"INSERT INTO {name} VALUES ({', '.join('?' * len(header))})", body)


def build() -> sqlite3.Connection:
    con = sqlite3.connect(":memory:")
    con.row_factory = sqlite3.Row
    for name in ("orders", "statement", "bank", "contract"):
        load(con, name)
    con.executescript((HERE / "checks.sql").read_text())
    return con


if __name__ == "__main__":
    con = build()
    rows = con.execute("SELECT * FROM findings ORDER BY problem, ref").fetchall()
    with open(HERE / "data" / "claims.csv", "w", newline="") as f:
        csv.writer(f).writerows([["ref", "app", "problem", "amount"], *map(tuple, rows)])
    for r in con.execute(
        "SELECT problem, COUNT(*) AS n, ROUND(SUM(amount), 2) AS total FROM findings GROUP BY problem ORDER BY total DESC"
    ):
        print(f"{r['problem']:<22}{r['n']:>5}{r['total']:>12,.2f}")
