
const express = require("express");
const router = express.Router();

const controller = require("../controllers/certificateController");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// Public routes
router.get("/", controller.getPublic);

// Protected admin routes
router.get(
    "/admin/all",
    authenticateToken,
    requireAdmin,
    controller.getAdmin
);

router.post(
    "/",
    authenticateToken,
    requireAdmin,
    controller.create
);

router.put(
    "/:id",
    authenticateToken,
    requireAdmin,
    controller.update
);

router.patch(
    "/:id/visibility",
    authenticateToken,
    requireAdmin,
    controller.updateVisibility
);

router.delete(
    "/:id",
    authenticateToken,
    requireAdmin,
    controller.remove
);

// Public single certificate
router.get("/:id", controller.getPublicById);

module.exports = router;
