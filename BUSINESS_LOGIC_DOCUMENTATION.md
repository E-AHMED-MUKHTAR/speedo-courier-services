# Business logic (as implemented in the code, not as described in README.md)

Source: `controllers/uploadController.js`, `utils/*.js`, `views/upload.ejs`.

## 1. Input
Two Excel files (`speedaf`, `speedo`). Only the **first sheet** of each is read with `sheet_to_json` defaults.
Empty cells are omitted from the row object, which matters for header lookup below.

Speedaf columns (exact names): `Waybill No.`, `Freight`, `COD`, `Claim Amount`, `Fuel surcharge`, `Chargeable weight`, `Type`.

Speedo columns:
| Value | How the column is found (per row, first match in column order) |
|---|---|
| Waybill | exactly `البوليصة` |
| Shipping | header contains `شحن` |
| Sender | header contains `اسم الراسل` or `إسم الراسل` |
| Receiver | header contains `اسم الراسل إليه` or `إسم المرسل إليه` |

## 2. Matching
- Waybill is converted to string and trimmed on both sides.
- Duplicate waybill in Speedaf: the **last** row wins.
- Duplicate waybill in Speedo: every row is processed.
- Speedo rows with no waybill or no match are silently dropped. Unmatched Speedaf rows are ignored.

## 3. Values
- `commission` = |Freight|, `total` = |COD|, `claim` = |Claim Amount|, `fuel` = |Fuel surcharge|, `weight` = |Chargeable weight|.
- Missing value = 0. Negative values lose their sign. `parseFloat` is used, so `"1,200"` becomes `1`.
- Sender/receiver are trimmed; `غير معروف` if the column is not found.

## 4. Shipping
If `Type` is exactly `Return Parcel` **and** the sender is in this list, the fixed price replaces the sheet price (no surcharges):

| Price | Senders (exact string match) |
|---|---|
| 0 | زارا, نفس |
| 25 | Hillt, Fitwear |
| 30 | أحمد علي مصطفى |
| 35 | Demand & Beyond, Dounista, Velora Skin, Wipy, Kids fashion, مصنع البن, محمود اسماعيل |
| 40 | دريم, Fire |
| 50 | amzoo +, سولار لايت لكشافات الطاقة, أنتي, علي مقاسك, محل مزايا, راقيا, Vivofit Store, el_3raby_store, مها عصام, مسار جاليري, فاطمة, سيمون عادل, رشا عادل, المدينة المنورة للادوات الصحية |
| 53 | وصفة طب عرب |

Otherwise: `shipping = |sheet shipping|`; if `weight > 3`, add `(weight − 3) × 10` (`× 5` for sender `Hillt`); then if `total > 3000`, add `total × 0.01`.

## 5. Formulas (keep this exact operation order; rewriting as `× 1.1` can change floating-point results)
- `adjustedClaim = claim < 70 ? 0 : claim`
- `profit = shipping - commission - 0.1 * commission`
- `collectionName = (total + adjustedClaim) - shipping`
- `supply = (total + adjustedClaim) - commission - 0.1 * commission`

No rounding is applied to stored or exported values. `fuel` is stored but used in no formula.

## 6. Colour by type
`Abnormal signed` red, `Collected` green, `Return Parcel` orange, anything else empty.

## 7. Outputs
- All rows are inserted into MongoDB (`Report`). Re-uploading the same files inserts them again.
- Response: `{ buffer: <xlsx base64>, data: [...] }`. Sheet `Processed Data`, columns in order:
  waybill, sender, shipping, commission, total, profit, collectionName, supply, weight, type, typeColor, receiver, fuel, createdAt.
- Upload page totals (computed in the browser, shown with 2 decimals, respect the sender filter):
  supply = Σ supply; collection = Σ collectionName; profit = Σ shipping − Σ commission − 0.1 × Σ commission.
- History page shows every saved row, newest first, money values with 2 decimals.

## 8. Not defined anywhere in the code
Revenue, expenses, net profit, monthly/yearly reports, P&L. These need your definitions before a dashboard can show them.
`adjustedClaim` is not saved, so it can only be inferred from `supply` or `collectionName` for stored rows.
