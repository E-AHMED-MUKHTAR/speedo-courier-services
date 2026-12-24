const Report = require("../models/Report");
const { totals } = require("../public/totals");

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const saveAll = rows => Report.insertMany(rows);

async function findPage({ q, page, size }) {
  const match = q ? new RegExp(escape(q), "i") : null;
  const filter = match ? { $or: [{ waybill: match }, { sender: match }, { receiver: match }] } : {};
  const count = await Report.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(count / size));
  const current = Math.min(page, pages);
  const rows = await Report.find(filter).sort({ createdAt: -1 }).skip((current - 1) * size).limit(size).lean();
  return { rows, count, pages, page: current };
}

// Streams rows so memory does not grow with history size. Periods use Cairo time.
async function summarise(period) {
  const format = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit" });
  const groups = new Map();
  const cursor = Report.find({}, "shipping commission supply collectionName createdAt").sort({ createdAt: -1 }).lean().cursor();
  for await (const row of cursor) {
    const key = format.format(row.createdAt).slice(0, period === "year" ? 4 : 7);
    groups.set(key, totals([row], groups.get(key)));
  }
  return [...groups].map(([key, sum]) => ({ key, ...sum }));
}

module.exports = { saveAll, findPage, summarise };
