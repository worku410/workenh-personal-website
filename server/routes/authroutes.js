const express = require("express");
const router = express.Router();

const {
  login,
  getCurrentAdmin,
  changePassword
} = require("../controllers/authController");

const {
  authenticateToken,
  requireAdmin
} = require("../middleware/authMiddleware");

const { rateLimit } = require("express-rate-limit");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false
});

router.post("/login", loginLimiter, login);

router.get("/me", authenticateToken, requireAdmin, getCurrentAdmin);

router.put(
  "/change-password",
  authenticateToken,
  requireAdmin,
  changePassword
);

module.exports = router;