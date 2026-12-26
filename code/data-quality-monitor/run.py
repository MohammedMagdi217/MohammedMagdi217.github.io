"""Runs every check in checks.sql for every daily load.

A table's score is the share of its rows with no failure, from its worst check.
"""
import re
import sqlite3
from pathlib import Path

from generate_data import DAYS, build

HERE = Path(__file__).parent


def parse_checks() -> list[dict]:
    text = (HERE / "checks.sql").read_text()
    pattern = r"-- check: (\w+) \| (\w+) \| ([^\n]+)\n(.+?);"
    return [
        dict(name=n, table=t, meaning=m.strip(), sql=q)
        for n, t, m, q in re.findall(pattern, text, flags=re.DOTALL)
    ]


def results(con: sqlite3.Connection) -> list[dict]:
    out = []
    for day in (d.isoformat() for d in DAYS):
        for c in parse_checks():
            failed = con.execute(c["sql"], {"day": day}).fetchone()[0]
            rows = con.execute(f"SELECT COUNT(*) FROM {c['table']} WHERE load_date = ?", (day,)).fetchone()[0]
            out.append({"day": day, "check": c["name"], "table": c["table"], "meaning": c["meaning"], "failed": failed, "rows": rows})
    return out


def score(res: list[dict], table: str, day: str) -> float:
    worst = max(r["failed"] / r["rows"] for r in res if r["table"] == table and r["day"] == day)
    return round(100 * (1 - worst), 1)


if __name__ == "__main__":
    for r in results(build()):
        if r["failed"]:
            print(f"{r['day']}  {r['check']:<26}{r['failed']:>4} of {r['rows']} rows")
