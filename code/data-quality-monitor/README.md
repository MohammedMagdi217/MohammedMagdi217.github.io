# Data quality monitor

Personal project. Sample data only, all invented. Built with AI-assisted development.

Runs eight SQL checks against 14 daily loads of a small shop database and scores each table from 0 to 100. The checks cover repeated rows, missing values, broken links between tables and values that can't be right.

A table's score is the share of its rows with no failure, taken from its worst check that day.

## Run it

Python 3.10 or newer, no packages needed.

```
python run.py
python test_monitor.py
```

To add a check, add a query to `checks.sql` that returns the number of failing rows. The test makes sure that only the planted problems are reported, on the right days.
