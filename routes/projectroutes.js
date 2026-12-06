
const express = require("express");

const router = express.Router();

const projectController = require("../controllers/projectController");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// ======================================================
// PUBLIC PROJECT ROUTES
// ======================================================

// Get all published projects
// GET /api/projects
router.get(
    "/",
    projectController.getPublicProjects
);

// Get one published project
// GET /api/projects/:id
router.get(
    "/:id",
    projectController.getPublicProjectById
);

// ======================================================
// ADMIN PROJECT ROUTES
// All routes below require authentication
// ======================================================

// Get all projects, including drafts and archived
// GET /api/projects/admin/all
router.get(
    "/admin/all",
    authenticateToken,
    requireAdmin,
    projectController.getAdminProjects
);

// Create a new project
// POST /api/projects
router.post(
    "/",
    authenticateToken,
    requireAdmin,
    projectController.createProject
);

// Update an existing project
// PUT /api/projects/:id
router.put(
    "/:id",
    authenticateToken,
    requireAdmin,
    projectController.updateProject
);

// Archive a project
// PATCH /api/projects/:id/archive
router.patch(
    "/:id/archive",
    authenticateToken,
    requireAdmin,
    projectController.archiveProject
);

// Change featured status
// PATCH /api/projects/:id/featured
router.patch(
    "/:id/featured",
    authenticateToken,
    requireAdmin,
    projectController.toggleFeaturedProject
);

module.exports = router;
