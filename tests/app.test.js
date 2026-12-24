const test = require('node:test');
const assert = require('node:assert/strict');
delete process.env.MONGO_URI;
process.env.DOTENV_CONFIG_PATH = '/nonexistent';
const app = require('../server');
const Report = require('../models/Report');
const { totals } = require('../public/totals');

const query = rows => {
  const q = { sort: () => q, skip: () => q, limit: () => q, lean: () => q,
    cursor: () => rows, then: (ok, no) => Promise.resolve(rows).then(ok, no) };
  return q;
};

test('totals match the old browser formula', () => {
  const t = totals([{ shipping: 70, commission: 30, supply: 467, collectionName: 430 }]);
  assert.deepEqual([t.supply, t.profit, t.collection], [467, 70 - 30 - 0.1 * 30, 430]);
});

test('pages render, escape data, and bad uploads fail cleanly', async t => {
  const row = { waybill: '<script>', shipping: 70, commission: 30, total: 500, profit: 37, collectionName: 430, supply: 467, createdAt: new Date('2026-12-31T23:00:00Z') };
  t.mock.method(Report, 'find', () => query([row]));
  t.mock.method(Report, 'countDocuments', async () => 1);
  const server = app.listen(0);
  t.after(() => server.close());
  const url = `http://localhost:${server.address().port}`;
  const get = async p => { const r = await fetch(url + p); assert.equal(r.status, 200, p); return r.text(); };
  await get('/'); await get('/totals.js');
  assert.ok(!(await get('/history?q=(&page=9')).includes('<script>'));
  assert.match(await get('/reports'), /2027-01/); // Cairo month
  const bad = await fetch(url + '/upload', { method: 'POST', body: new FormData() });
  assert.equal(bad.status, 500);
  assert.ok((await bad.json()).error);
});
