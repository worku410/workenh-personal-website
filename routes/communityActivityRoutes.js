
const express = require("express");
const router = express.Router();

const controller = require("../controllers/communityActivityController");
const { authenticateToken, requireAdmin } = require("../middleware/authMiddleware");

router.get("/", controller.getPublic);
router.get("/:id", controller.getPublicById);

router.get("/admin/all", authenticateToken, requireAdmin, controller.getAdmin);
router.post("/", authenticateToken, requireAdmin, controller.create);
router.put("/:id", authenticateToken, requireAdmin, controller.update);
router.patch("/:id/visibility", authenticateToken, requireAdmin, controller.updateVisibility);
router.delete("/:id", authenticateToken, requireAdmin, controller.remove);

module.exports = router;
