module.exports = (err, req, res, next) => {
  console.error(err.message);
  if (res.headersSent) return next(err);
  if (err.name === "MulterError") {
    return res.status(400).json({ error: err.code === "LIMIT_FILE_SIZE" ? "حجم الملف أكبر من المسموح." : "الملفات المرفوعة غير صحيحة." });
  }
  res.status(500).send("حدث خطأ أثناء جلب البيانات.");
};
