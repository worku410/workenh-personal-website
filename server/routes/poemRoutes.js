
const express = require("express");
const router = express.Router();

const controller = require("../controllers/poemController");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// Public routes
router.get("/", controller.getPublicPoems);

// Protected admin routes
router.get(
    "/admin/all",
    authenticateToken,
    requireAdmin,
    controller.getAdminPoems
);

router.post(
    "/",
    authenticateToken,
    requireAdmin,
    controller.createPoem
);

router.put(
    "/:id",
    authenticateToken,
    requireAdmin,
    controller.updatePoem
);

router.patch(
    "/:id/status",
    authenticateToken,
    requireAdmin,
    controller.updatePoemStatus
);

router.delete(
    "/:id",
    authenticateToken,
    requireAdmin,
    controller.deletePoem
);

// Public single poem
router.get("/:id", controller.getPublicPoem);

module.exports = router;
