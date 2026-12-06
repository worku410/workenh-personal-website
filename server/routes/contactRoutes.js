
const express = require("express");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const contactController = require("../controllers/contactController");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// ======================================================
// PUBLIC CONTACT RATE LIMITER
// ======================================================

const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many messages submitted. Please try again later."
    }
});

// ======================================================
// PUBLIC CONTACT ROUTE
// ======================================================

// Submit a new contact message
// POST /api/contact
router.post(
    "/",
    contactLimiter,
    contactController.submitContactMessage
);

// ======================================================
// ADMIN CONTACT ROUTES
// All routes below require authentication
// ======================================================

// Get contact message statistics
// GET /api/contact/admin/statistics
router.get(
    "/admin/statistics",
    authenticateToken,
    requireAdmin,
    contactController.getMessageStatistics
);

// Get all contact messages
// GET /api/contact/admin/all
router.get(
    "/admin/all",
    authenticateToken,
    requireAdmin,
    contactController.getAdminMessages
);

// Get one contact message
// GET /api/contact/admin/:id
router.get(
    "/admin/:id",
    authenticateToken,
    requireAdmin,
    contactController.getAdminMessageById
);

// Update message status
// PATCH /api/contact/admin/:id/status
router.patch(
    "/admin/:id/status",
    authenticateToken,
    requireAdmin,
    contactController.updateMessageStatus
);

// Reply to a contact message
// POST /api/contact/admin/:id/reply
router.post(
    "/admin/:id/reply",
    authenticateToken,
    requireAdmin,
    contactController.replyToMessage
);

module.exports = router;
