
const express = require("express");

const router = express.Router();

const skillsController = require("../controllers/skillsController");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// ============================================================
// SKILLS ROUTES
// WORKENH PERSONAL WEBSITE
// ============================================================

// ------------------------------------------------------------
// PUBLIC ROUTES
// ------------------------------------------------------------

// Get all published skills
router.get(
    "/",
    skillsController.getPublicSkills
);

// Get one published skill
router.get(
    "/:id",
    skillsController.getPublicSkillById
);

// ------------------------------------------------------------
// ADMIN ROUTES
// All admin routes require authentication.
// ------------------------------------------------------------

// Get all skills for admin dashboard
router.get(
    "/admin/all",
    authenticateToken,
    requireAdmin,
    skillsController.getAdminSkills
);

// Create a new skill
router.post(
    "/",
    authenticateToken,
    requireAdmin,
    skillsController.createSkill
);

// Update an existing skill
router.put(
    "/:id",
    authenticateToken,
    requireAdmin,
    skillsController.updateSkill
);

// Publish or unpublish a skill
router.patch(
    "/:id/visibility",
    authenticateToken,
    requireAdmin,
    skillsController.updateSkillVisibility
);

// Delete a skill
router.delete(
    "/:id",
    authenticateToken,
    requireAdmin,
    skillsController.deleteSkill
);

module.exports = router;
