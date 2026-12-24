// Characterization tests: they record CURRENT behaviour, including known defects (B1-B4 in PROJECT_AUDIT.md).
// Change an expected value only when the owner has approved a behaviour change.
const test = require('node:test');
const assert = require('node:assert/strict');
const xlsx = require('xlsx');
const Report = require('../models/Report');
const { handleUpload } = require('../controllers/uploadController');
const calculateShipping = require('../utils/calculateShipping');
const getFixedShippingCost = require('../utils/getFixedShippingCost');
const getTypeColor = require('../utils/getTypeColor');

const S = 'اسم الراسل', R = 'اسم الراسل إليه', H = 'سعر الشحن', W = 'البوليصة';
const speedaf = (o = {}) => ({ 'Waybill No.': '1', Freight: 30, COD: 500, 'Claim Amount': 0, 'Chargeable weight': 5, Type: 'Collected', ...o });
const speedo = (o = {}) => ({ [W]: '1', [S]: 'x', [R]: 'y', [H]: 50, ...o });

const file = rows => {
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, xlsx.utils.json_to_sheet(rows), 's');
  return [{ buffer: xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' }) }];
};

async function upload(t, a, b) {
  t.mock.method(Report, 'insertMany', async () => {});
  const res = { code: 200, setHeader() {}, status(c) { this.code = c; return this; }, json(body) { this.body = body; } };
  await handleUpload({ files: { speedaf: file(a), speedo: file(b) } }, res);
  return res;
}
const money = r => [r.shipping, r.commission, r.total, r.profit, r.collectionName, r.supply];
const rows = async (t, a, b) => (await upload(t, a, b)).body.data;

test('standard row', async t => {
  const [r] = await rows(t, [speedaf()], [speedo()]);
  assert.deepEqual(money(r), [70, 30, 500, 37, 430, 467]);
});

test('negative inputs are made positive; decimals are not rounded', async t => {
  const [r] = await rows(t, [speedaf({ Freight: -33.33, COD: -100.1, 'Chargeable weight': 1 })], [speedo({ [H]: -45.55 })]);
  const c = 33.33, total = 100.1, s = 45.55;
  assert.deepEqual(money(r), [s, c, total, s - c - 0.1 * c, total - s, total - c - 0.1 * c]);
});

test('claim threshold is 70 inclusive', async t => {
  const out = await rows(t, [speedaf({ 'Claim Amount': 69.99 }), speedaf({ 'Waybill No.': '2', 'Claim Amount': 70 })],
    [speedo(), speedo({ [W]: '2' })]);
  assert.deepEqual(out.map(r => r.supply), [467, 537]);
});

test('shipping surcharges and thresholds', () => {
  assert.equal(calculateShipping(50, 3, 'x', 3000), 50);
  assert.equal(calculateShipping(50, 5, 'x', 0), 70);
  assert.equal(calculateShipping(50, 5, 'Hillt', 0), 60);
  assert.equal(calculateShipping(50, 1, 'x', 4000), 90);
});

test('fixed return prices apply only to Return Parcel', () => {
  for (const [name, price] of [['زارا', 0], ['Hillt', 25], ['أحمد علي مصطفى', 30], ['Wipy', 35], ['Fire', 40], ['فاطمة', 50], ['وصفة طب عرب', 53]])
    assert.equal(getFixedShippingCost(name, 'Return Parcel'), price);
  assert.equal(getFixedShippingCost('Hillt', 'Collected'), null);
  assert.equal(getFixedShippingCost('unknown', 'Return Parcel'), null);
});

test('type colours', () => {
  assert.deepEqual(['Abnormal signed', 'Collected', 'Return Parcel', 'Returned'].map(getTypeColor), ['red', 'green', 'orange', '']);
});

test('matching: trim, unmatched dropped, last Speedaf duplicate wins, Speedo duplicates kept', async t => {
  const out = await rows(t, [speedaf(), speedaf({ COD: 900 })], [speedo({ [W]: ' 1 ' }), speedo(), speedo({ [W]: '9' })]);
  assert.deepEqual(out.map(r => r.total), [900, 900]);
});

test('missing money columns count as zero', async t => {
  const [r] = await rows(t, [{ 'Waybill No.': '1' }], [{ [W]: '1' }]);
  assert.deepEqual(money(r), [0, 0, 0, 0, 0, 0]);
  assert.equal(r.sender, 'غير معروف');
});

test('B1: empty sender cell takes the receiver', async t => {
  const [r] = await rows(t, [speedaf()], [{ [W]: '1', [R]: 'y', [H]: 50 }]);
  assert.equal(r.sender, 'y');
});

test('B2: alternate receiver spelling is not recognised', async t => {
  const [r] = await rows(t, [speedaf()], [{ [W]: '1', [S]: 'x', 'اسم المرسل إليه': 'y' }]);
  assert.equal(r.receiver, 'غير معروف');
});

test('B3: thousands separator truncates the number', async t => {
  const [r] = await rows(t, [speedaf()], [speedo({ [H]: '1,200' })]);
  assert.equal(r.shipping, 21);
});

test('B4: a non-numeric value fails schema validation', () => {
  assert.ok(new Report({ shipping: NaN }).validateSync().errors.shipping);
});

test('empty files give an empty result', async t => {
  assert.deepEqual(await rows(t, [], []), []);
});

test('exported workbook keeps sheet name and column order', async t => {
  const { body } = await upload(t, [speedaf()], [speedo()]);
  const wb = xlsx.read(body.buffer, { type: 'base64' });
  assert.deepEqual(wb.SheetNames, ['Processed Data']);
  assert.deepEqual(xlsx.utils.sheet_to_json(wb.Sheets['Processed Data'], { header: 1 })[0],
    ['waybill', 'sender', 'shipping', 'commission', 'total', 'profit', 'collectionName', 'supply', 'weight', 'type', 'typeColor', 'receiver', 'fuel', 'createdAt']);
});

test('20,000 rows', async t => {
  const ids = Array.from({ length: 20000 }, (_, i) => String(i));
  const out = await rows(t, ids.map(i => speedaf({ 'Waybill No.': i })), ids.map(i => speedo({ [W]: i })));
  assert.equal(out.length, 20000);
  assert.equal(out.reduce((n, r) => n + r.supply, 0), 467 * 20000);
});
