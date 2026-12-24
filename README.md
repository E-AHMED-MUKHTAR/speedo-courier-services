# Speedo

Merges Speedaf and Speedo Excel files by waybill and keeps the results in MongoDB.

Run: `cp .env.example .env`, set `MONGO_URI`, then `npm ci && npm start`. Test: `npm test`.

| Route | Purpose |
|---|---|
| `GET /` | Upload page |
| `POST /upload` | Multipart `speedaf`, `speedo`; returns `{ buffer, data }` or `{ error }` |
| `GET /history?q=&page=` | Saved rows, 50 per page |
| `GET /reports?period=month\|year` | Sums of saved rows, Cairo time |

Layout: routes → controllers → services (matching, Excel) and repositories (database).
Business rules: `BUSINESS_LOGIC_DOCUMENTATION.md` (authoritative). There is **no login**: do not expose publicly.
