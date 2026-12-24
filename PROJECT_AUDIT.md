# Project audit

Items marked **verified** were reproduced by running the code. Nothing here has been fixed.

## Urgent security
1. `.env` is committed to a public repository. An older commit (736703b) holds a database URI containing `@`, which indicates embedded credentials. **Rotate the database password and `SESSION_SECRET`**, then untrack `.env`. Deleting the file does not remove it from history.
2. No authentication on any route: anyone with the URL can upload files and read all history.
3. Stored/reflected XSS: `upload.ejs` puts spreadsheet values into `innerHTML`.
4. No upload size, count or type limits.
5. `npm audit`: 3 critical, 9 high, 2 moderate. Direct: express, mongoose (fixes available); xlsx 0.18.5 and `git` (no fix from npm). SheetJS publishes newer xlsx builds from its own CDN; switching needs approval and regression runs.

## Behaviour that affects money or data (needs your decision)
| # | Finding | Status |
|---|---|---|
| B1 | Empty sender cell: the receiver header also contains `اسم الراسل`, so the **receiver is saved as sender**. This can change which price applies. | verified |
| B2 | Receiver header `اسم المرسل إليه` (plain alef) is not recognised. | verified |
| B3 | Shipping `"1,200"` is read as `1` (result: 21 after a 2 kg surcharge, profit −12). | verified |
| B4 | One non-numeric shipping cell rejects the **whole** upload. | verified |
| B5 | Re-uploading the same files duplicates history rows. | from code |
| B6 | Unmatched rows disappear with no count or warning. | from code |
| B7 | README says returns use `Claim Amount` as total and `Abnormal signed` has shipping 0. The code does neither. Which is right? | from code |

## Other defects
- `npm start` runs `application.js`, which does not exist.
- History row colours never render: the `style` attribute is quoted with backticks. (verified)
- History page calls `.toFixed` on values that may be missing, and loads every record with no pagination.
- A waybill such as `constructor` would match the plain object used as a map.

## Technical debt
- One function does parsing, matching, calculation, persistence and export.
- Business data (sender prices, `Hillt`) is hardcoded.
- Unused or unneeded dependencies: `fs`, `git`, `path`; `nodemon` belongs in devDependencies. Unused xlsx script in `upload.ejs`.
- `express.static('uploads')` points to a folder that does not exist.
- README route and schema details are out of date (`collection` vs `collectionName`).

## Performance
Matching is already O(n + m). Header lookup is O(columns) per row. There is no meaningful algorithmic gain available.
The real costs are memory (files, parsed rows, output and base64 all held at once), sending the rows twice in one
response, and unpaginated history. Serverless hosting may also cap request and response sizes; check your plan's limits.

> Written before the modernization: this records the old code. See README.md for the current layout.
