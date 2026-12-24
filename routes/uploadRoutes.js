const router = require("express").Router();
const multer = require("multer");
const { handleUpload } = require("../controllers/uploadController");
const pages = require("../controllers/pageController");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: (Number(process.env.MAX_UPLOAD_MB) || 20) * 1024 * 1024, files: 2 }
});
const wrap = fn => (req, res, next) => fn(req, res).catch(next);

router.get("/", pages.home);
router.post("/upload", upload.fields([{ name: "speedaf", maxCount: 1 }, { name: "speedo", maxCount: 1 }]), handleUpload);
router.get("/history", wrap(pages.history));
router.get("/reports", wrap(pages.summary));

module.exports = router;
