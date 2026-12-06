
const express = require("express");

const router = express.Router();

const trainingController = require("../controllers/trainingController");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// ============================================================
// TRAINING ROUTES
// WORKENH PERSONAL WEBSITE
// ============================================================

// ------------------------------------------------------------
// PUBLIC ROUTES
// ------------------------------------------------------------

// Get all published training records
router.get(
    "/",
    trainingController.getPublicTrainings
);

// Get one published training record
router.get(
    "/:id",
    trainingController.getPublicTrainingById
);

// ------------------------------------------------------------
// ADMIN ROUTES
// All admin operations require authentication.
// ------------------------------------------------------------

// Get all training records for admin
router.get(
    "/admin/all",
    authenticateToken,
    requireAdmin,
    trainingController.getAdminTrainings
);

// Create a new training record
router.post(
    "/",
    authenticateToken,
    requireAdmin,
    trainingController.createTraining
);

// Update a training record
router.put(
    "/:id",
    authenticateToken,
    requireAdmin,
    trainingController.updateTraining
);

// Publish or unpublish a training record
router.patch(
    "/:id/visibility",
    authenticateToken,
    requireAdmin,
    trainingController.updateTrainingVisibility
);

// Delete a training record
router.delete(
    "/:id",
    authenticateToken,
    requireAdmin,
    trainingController.deleteTraining
);

module.exports = router;
