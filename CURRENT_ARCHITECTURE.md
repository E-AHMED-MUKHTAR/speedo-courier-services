# Current architecture

Node 22, Express 4, EJS, Multer (memory storage), SheetJS `xlsx`, Mongoose/MongoDB. Deployed config: `vercel.json` (`@vercel/node`).

```
server.js                    Express app, DB connection, listen
routes/uploadRoutes.js       GET /, POST /upload, GET /history (includes its own DB query)
controllers/uploadController.js  parse, match, calculate, save, export (all in one function)
utils/calculateShipping.js, getFixedShippingCost.js, getTypeColor.js
models/Report.js             single collection
views/upload.ejs             upload form, results table, sender filter, totals (inline JS/CSS)
views/history.ejs            table of all saved rows
```

## Data flow
browser form → `POST /upload` (multipart) → Multer buffers in RAM → first sheet of each file to JSON →
Speedaf map by waybill → map over Speedo rows → `Report.insertMany` → build xlsx → JSON response with
base64 file and rows → browser downloads the file, renders the table and totals.

No services, repositories, validation layer, error middleware, authentication, tests or logging library.

> Written before the modernization: this records the old code. See README.md for the current layout.
