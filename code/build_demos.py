"""Runs the three projects and writes the demo pages in ../demos from their real output."""
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).parent
DEMOS = HERE.parent / "demos"


def run_in(folder: str, code: str):
    """Runs code inside a project folder and returns the JSON it prints."""
    out = subprocess.run([sys.executable, "-c", code], cwd=HERE / folder, capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


PAYOUT = """
import json, generate_data, run
generate_data.main(); con = run.build(); q = lambda s: [dict(r) for r in con.execute(s)]
print(json.dumps(dict(
  findings=q("SELECT f.*, o.order_date FROM findings f LEFT JOIN orders o ON o.order_id=f.ref ORDER BY amount DESC"),
  apps=q('''SELECT s.app, SUM(s.gross) AS gross, SUM(s.net) AS net FROM statement s GROUP BY 1'''),
  sources=dict(orders=q("SELECT COUNT(*) n FROM orders")[0]["n"], statement=q("SELECT COUNT(*) n FROM statement")[0]["n"], bank=q("SELECT COUNT(*) n FROM bank")[0]["n"]))))
"""
QUALITY = """
import json, run
res = run.results(run.build()); days = sorted({r["day"] for r in res}); tables = ["customers","products","orders","payments"]
print(json.dumps(dict(res=res, days=days, tables=tables, scores={t:[run.score(res,t,d) for d in days] for t in tables}, checks=run.parse_checks())))
"""
WAREHOUSE = """
import json, generate_data, build
generate_data.main(); con = build.build(); one = lambda s: con.execute(s).fetchone()[0]
con.row_factory = __import__("sqlite3").Row
names = ["raw_orders","stg_order_lines","dim_customer","dim_product","dim_date","fct_order_lines","mart_monthly_sales"]
mover = one("SELECT customer_id FROM dim_customer GROUP BY 1 HAVING COUNT(DISTINCT city)>1 AND COUNT(*)=2 LIMIT 1")
print(json.dumps(dict(rows={n: con.execute(f"SELECT COUNT(*) FROM {n}").fetchone()[0] for n in names},
  mart=[dict(r) for r in con.execute("SELECT * FROM mart_monthly_sales")], tests=build.run_tests(con),
  raw=[dict(r) for r in con.execute("SELECT * FROM raw_orders WHERE order_id IN (SELECT order_id FROM raw_orders GROUP BY order_id, line_no HAVING COUNT(*)>1 AND COUNT(DISTINCT order_date||city)=1 LIMIT 2) OR (rowid>9000 AND city LIKE '% ' AND order_date LIKE '%/%') LIMIT 7")],
  history=[dict(r) for r in con.execute("SELECT * FROM dim_customer WHERE customer_id=? ORDER BY valid_from", (mover,))])))
"""

for name, folder, code in [("payout-checker", "payout-checker", PAYOUT), ("data-quality-monitor", "data-quality-monitor", QUALITY), ("sales-warehouse", "sales-warehouse", WAREHOUSE)]:
    data = run_in(folder, code)
    page = (HERE / "templates" / f"{name}.html").read_text().replace("/*DATA*/", json.dumps(data, separators=(",", ":")))
    (DEMOS / f"{name}.html").write_text(page)
    print(name, len(page))
