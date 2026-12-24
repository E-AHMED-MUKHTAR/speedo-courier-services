const { readFirstSheet, writeProcessed } = require("../services/workbookService");
const { processShipments } = require("../services/shipmentService");
const reports = require("../repositories/reportRepository");

const handleUpload = async (req, res) => {
  try {
    const rows = processShipments(
      readFirstSheet(req.files.speedaf[0].buffer),
      readFirstSheet(req.files.speedo[0].buffer)
    );
    await reports.saveAll(rows);
    res.json({ buffer: writeProcessed(rows).toString("base64"), data: rows });
  } catch (error) {
    console.error("خطأ أثناء معالجة الملفات:", error.message);
    res.status(500).json({ error: "حدث خطأ أثناء معالجة الملفات." });
  }
};

module.exports = { handleUpload };
