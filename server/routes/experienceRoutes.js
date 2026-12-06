
const express = require("express");

const router = express.Router();

const experienceController = require("../controllers/experienceController");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// ============================================================
// EXPERIENCE ROUTES
// WORKENH PERSONAL WEBSITE
// ============================================================

// PUBLIC ROUTES

// Get all published experience records
router.get(
    "/",
    experienceController.getPublicExperience
);

// Get one published experience record
router.get(
    "/:id",
    experienceController.getPublicExperienceById
);

// ============================================================
// ADMIN ROUTES
// All administrative routes require authentication.
// ============================================================

// Get all experience records for admin
router.get(
    "/admin/all",
    authenticateToken,
    requireAdmin,
    experienceController.getAdminExperience
);

// Create new experience
router.post(
    "/",
    authenticateToken,
    requireAdmin,
    experienceController.createExperience
);

// Update existing experience
router.put(
    "/:id",
    authenticateToken,
    requireAdmin,
    experienceController.updateExperience
);

// Publish or unpublish experience
router.patch(
    "/:id/visibility",
    authenticateToken,
    requireAdmin,
    experienceController.updateExperienceVisibility
);

// Delete experience
router.delete(
    "/:id",
    authenticateToken,
    requireAdmin,
    experienceController.deleteExperience
);

module.exports = router;
