
const express = require("express");

const router = express.Router();

const achievementController = require("../controllers/achievementController");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// ============================================================
// PUBLIC ACHIEVEMENT ROUTES
// ============================================================

// Get all published achievements
router.get(
    "/",
    achievementController.getPublicAchievements
);

// Get one published achievement
router.get(
    "/:id",
    achievementController.getPublicAchievementById
);

// ============================================================
// ADMIN ACHIEVEMENT ROUTES
// All routes below require administrator authentication.
// ============================================================

// Get all achievements for admin dashboard
router.get(
    "/admin/all",
    authenticateToken,
    requireAdmin,
    achievementController.getAdminAchievements
);

// Create achievement
router.post(
    "/",
    authenticateToken,
    requireAdmin,
    achievementController.createAchievement
);

// Update achievement
router.put(
    "/:id",
    authenticateToken,
    requireAdmin,
    achievementController.updateAchievement
);

// Publish or unpublish achievement
router.patch(
    "/:id/visibility",
    authenticateToken,
    requireAdmin,
    achievementController.updateAchievementVisibility
);

// Delete achievement
router.delete(
    "/:id",
    authenticateToken,
    requireAdmin,
    achievementController.deleteAchievement
);

module.exports = router;
