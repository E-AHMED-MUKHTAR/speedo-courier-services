// Shared by browser and server: the same totals the old upload page showed.
(function (root) {
  function totals(rows, start) {
    const t = start || { count: 0, shipping: 0, commission: 0, supply: 0, collection: 0, profit: 0 };
    for (const r of rows) {
      t.count++;
      t.shipping += r.shipping;
      t.commission += r.commission;
      t.supply += r.supply;
      t.collection += r.collectionName;
    }
    t.profit = t.shipping - t.commission - 0.1 * t.commission;
    return t;
  }
  if (typeof module === "object") module.exports = { totals };
  else root.totals = totals;
})(this);
