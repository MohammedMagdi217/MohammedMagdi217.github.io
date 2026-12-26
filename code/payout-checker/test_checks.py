"""The checks must find every planted problem and nothing else."""
import csv
import unittest
from pathlib import Path

import generate_data
import run

HERE = Path(__file__).parent


class TestChecks(unittest.TestCase):
    def test_findings_match_planted(self):
        for seed in (7, 8, 9):
            generate_data.main(seed)
            with open(HERE / "data" / "planted.csv", newline="") as f:
                planted = {(r["ref"], r["problem"]) for r in csv.DictReader(f)}
            con = run.build()
            found = [(r["ref"], r["problem"]) for r in con.execute("SELECT * FROM findings")]
            con.close()
            self.assertEqual(len(found), len(set(found)), "a problem was reported twice")
            self.assertEqual(set(found), planted)

    def tearDown(self):
        generate_data.main()


if __name__ == "__main__":
    unittest.main()
