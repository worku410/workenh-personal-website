
/**
 * ============================================================
 * WORKENH PERSONAL WEBSITE
 * Content Management Routes
 * Version 1.0
 * ============================================================
 */

const express = require("express");

const router = express.Router();

const contentController = require("../controllers/contentcontroller");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// ------------------------------------------------------------
// 1. PUBLIC PROFILE
// GET /api/content/profile
// ------------------------------------------------------------

router.get(
    "/profile",
    contentController.getProfile
);

// ------------------------------------------------------------
// 2. ADMIN PROFILE
// GET /api/content/profile/admin
// ------------------------------------------------------------

router.get(
    "/profile/admin",
    authenticateToken,
    requireAdmin,
    contentController.getAdminProfile
);

// ------------------------------------------------------------
// 3. UPDATE PROFILE
// PUT /api/content/profile
// ------------------------------------------------------------

router.put(
    "/profile",
    authenticateToken,
    requireAdmin,
    contentController.updateProfile
);

// ------------------------------------------------------------
// 4. CHANGE PROFILE VISIBILITY
// PATCH /api/content/profile/visibility
// ------------------------------------------------------------

router.patch(
    "/profile/visibility",
    authenticateToken,
    requireAdmin,
    contentController.updateProfileVisibility
);

// ------------------------------------------------------------
// 5. EXPORT ROUTER
// ------------------------------------------------------------

module.exports = router;
