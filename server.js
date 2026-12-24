require("dotenv").config();
const express = require("express");
const path = require("path");
const mongoose = require("mongoose");

const app = express();
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));
app.use("/", require("./routes/uploadRoutes"));
app.use(require("./middlewares/errorHandler"));

if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI).catch(err => console.error("MongoDB connection error:", err.message));
} else console.error("MONGO_URI is not set");

if (require.main === module) {
  const port = process.env.PORT || 1000;
  app.listen(port, () => console.log(`Server running on http://localhost:${port}`));
}
module.exports = app;
