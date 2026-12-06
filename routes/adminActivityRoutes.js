const express = require("express");
const router = express.Router();

const {
  getActivityLogs
} = require("../controllers/adminActivityController");

const {
  authenticateToken,
  requireAdmin
} = require("../middleware/authMiddleware");

router.get("/", authenticateToken, requireAdmin, getActivityLogs);

module.exports = router;