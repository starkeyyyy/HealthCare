const express = require("express");
const router = express.Router();
const { getDoctors, getHospitals } = require("../controllers/searchController");
const { protect } = require("../middleware/authMiddleware");

router.get("/doctors", protect, getDoctors);
router.get("/hospitals", protect, getHospitals);

module.exports = router;
