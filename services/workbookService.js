const xlsx = require("xlsx");

function readFirstSheet(buffer) {
  const book = xlsx.read(buffer, { type: "buffer", sheets: 0 }); // parse only the sheet we use
  return xlsx.utils.sheet_to_json(book.Sheets[book.SheetNames[0]]);
}

function writeProcessed(rows) {
  const book = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(book, xlsx.utils.json_to_sheet(rows), "Processed Data");
  return xlsx.write(book, { type: "buffer", bookType: "xlsx", compression: true });
}

module.exports = { readFirstSheet, writeProcessed };
