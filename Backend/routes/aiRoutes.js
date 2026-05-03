const express = require("express");
const router = express.Router();
const { suggest, analyzeReport } = require("../controllers/aiController");
const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

router.post("/suggest", protect, suggest);
router.post("/analyze-report", protect, upload.single("reportFile"), analyzeReport);

module.exports = router;
