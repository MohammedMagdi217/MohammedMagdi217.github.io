"""The monitor must report the planted problems, on the right days, and nothing else."""
import unittest

from generate_data import DAYS, build
from run import parse_checks, results

EXPECTED = {
    (4, "customers_email_present"): 36,
    (5, "customers_email_present"): 21,
    (8, "payments_id_unique"): 60,
    (11, "orders_customer_exists"): 25,
    (12, "orders_customer_exists"): 8,
    (12, "products_price_positive"): 3,
}


class TestMonitor(unittest.TestCase):
    def test_all_checks_are_parsed(self):
        self.assertEqual(len(parse_checks()), 8)

    def test_only_planted_problems_are_found(self):
        index = {d.isoformat(): i for i, d in enumerate(DAYS)}
        found = {(index[r["day"]], r["check"]): r["failed"] for r in results(build()) if r["failed"]}
        self.assertEqual(found, EXPECTED)


if __name__ == "__main__":
    unittest.main()
