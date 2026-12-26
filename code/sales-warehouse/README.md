# Sales data warehouse

Personal project. Sample data only, all invented. Built with AI-assisted development.

Turns a messy order export into a tested star schema.

- **Staging** fixes mixed date formats and untidy text, and removes repeated lines.
- **Dimensions** describe customers, products and dates. Customers keep their history: when someone moves city, old orders stay with the old city.
- **Fact table** holds one row per order line.
- **Reporting table** gives monthly sales by category.
- **Eight tests** run after every build. The build fails if any test does.

## Run it

Python 3.10 or newer, no packages needed.

```
python generate_data.py
python build.py
```

The SQL runs on SQLite so anyone can try it. The modeling is the same on SQL Server, with small syntax changes.
