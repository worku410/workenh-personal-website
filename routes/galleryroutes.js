
const express = require("express");
const router = express.Router();

const galleryController = require("../controllers/galleryController");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

const {
    setUploadType,
    uploadImage
} = require("../middleware/uploadMiddleware");

// PUBLIC
router.get("/", galleryController.getPublicGallery);

// ADMIN
router.get(
    "/admin/all",
    authenticateToken,
    requireAdmin,
    galleryController.getAdminGallery
);

router.post(
    "/",
    authenticateToken,
    requireAdmin,
    setUploadType("gallery"),
    uploadImage("image"),
    (req, res, next) => {
        if (req.file) {
            req.body.image_path = `/uploads/gallery/${req.file.filename}`;
        }
        next();
    },
    galleryController.createGalleryItem
);

router.put(
    "/:id",
    authenticateToken,
    requireAdmin,
    setUploadType("gallery"),
    uploadImage("image"),
    (req, res, next) => {
        if (req.file) {
            req.body.image_path = `/uploads/gallery/${req.file.filename}`;
        }
        next();
    },
    galleryController.updateGalleryItem
);

router.patch(
    "/:id/visibility",
    authenticateToken,
    requireAdmin,
    galleryController.updateGalleryVisibility
);

router.delete(
    "/:id",
    authenticateToken,
    requireAdmin,
    galleryController.deleteGalleryItem
);

// PUBLIC SINGLE ITEM
router.get("/:id", galleryController.getPublicGalleryItem);

module.exports = router;
