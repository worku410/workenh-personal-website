
const express = require("express");

const router = express.Router();

const educationController = require("../controllers/educationController");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// ======================================================
// PUBLIC EDUCATION ROUTES
// ======================================================

// Get all published education records
// GET /api/education
router.get(
    "/",
    educationController.getPublicEducation
);

// Get one published education record
// GET /api/education/:id
router.get(
    "/:id",
    educationController.getPublicEducationById
);

// ======================================================
// ADMIN EDUCATION ROUTES
// All routes below require authentication
// ======================================================

// Get all education records
// GET /api/education/admin/all
router.get(
    "/admin/all",
    authenticateToken,
    requireAdmin,
    educationController.getAdminEducation
);

// Create education record
// POST /api/education
router.post(
    "/",
    authenticateToken,
    requireAdmin,
    educationController.createEducation
);

// Update education record
// PUT /api/education/:id
router.put(
    "/:id",
    authenticateToken,
    requireAdmin,
    educationController.updateEducation
);

// Change education visibility
// PATCH /api/education/:id/visibility
router.patch(
    "/:id/visibility",
    authenticateToken,
    requireAdmin,
    educationController.updateEducationVisibility
);

// Delete education record
// DELETE /api/education/:id
router.delete(
    "/:id",
    authenticateToken,
    requireAdmin,
    educationController.deleteEducation
);

module.exports = router;
