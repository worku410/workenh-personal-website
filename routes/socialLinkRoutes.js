
const express = require("express");
const router = express.Router();

const controller = require("../controllers/socialLinkController");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// Public
router.get("/", controller.getPublicLinks);

// Protected admin
router.get(
    "/admin/all",
    authenticateToken,
    requireAdmin,
    controller.getAdminLinks
);

router.post(
    "/",
    authenticateToken,
    requireAdmin,
    controller.createLink
);

router.put(
    "/:id",
    authenticateToken,
    requireAdmin,
    controller.updateLink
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
    controller.deleteLink
);

module.exports = router;
