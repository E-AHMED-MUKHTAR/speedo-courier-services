const reports = require("../repositories/reportRepository");

const home = (req, res) => res.render("upload");

const history = async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  res.render("history", { q, ...(await reports.findPage({ q, page, size: 50 })) });
};

const summary = async (req, res) => {
  const period = req.query.period === "year" ? "year" : "month";
  res.render("reports", { period, groups: await reports.summarise(period) });
};

module.exports = { home, history, summary };
