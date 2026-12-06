
const express = require("express");
const router = express.Router();

const controller = require("../controllers/siteSettingController");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// Public settings
router.get("/", controller.getPublicSettings);

// Protected admin settings
router.get(
    "/admin/all",
    authenticateToken,
    requireAdmin,
    controller.getAdminSettings
);

router.post(
    "/",
    authenticateToken,
    requireAdmin,
    controller.createSetting
);

router.put(
    "/:id",
    authenticateToken,
    requireAdmin,
    controller.updateSetting
);

router.delete(
    "/:id",
    authenticateToken,
    requireAdmin,
    controller.deleteSetting
);

module.exports = router;
