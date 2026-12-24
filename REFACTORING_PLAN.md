# Refactoring plan

| Phase | Work | Status |
|---|---|---|
| 1 | Audit and documentation | done |
| 2 | Regression tests against unchanged code | done for server side; browser totals and real-file samples still needed |
| 3 | Backend layers, central error handler | done |
| 4 | Parse first sheet only, compressed export, paginated history | done, not benchmarked |
| 5 | UI redesign, search, pagination, monthly and yearly sums | done; revenue and expense figures await definitions |
| 6 | Untrack `.env`, upload limits, escaping, dependency updates, authentication | authentication needs a decision |
| 7–8 | Full regression run, documentation | |

No new layer is added without something to put in it: no separate interfaces or dependency-injection container for an app of this size.

## Questions for the owner
1. B1–B4: keep as is, or fix (each as its own commit with its own expected-output change)?
2. B7: is the code or the README correct?
3. How are Revenue, Expenses, Net Profit, "Commissions" and "Shipping costs" defined? (`commission` in code is Speedaf's Freight.)
4. There is no login today. Should one be added, and who are the users?
5. Should re-uploading a waybill be blocked, replaced or kept?
