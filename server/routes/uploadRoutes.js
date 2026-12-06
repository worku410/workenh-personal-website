
/**
 * WORKENH PERSONAL WEBSITE
 * Protected File Upload Routes
 */

const express = require("express");
const router = express.Router();

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

const {
    setUploadType,
    uploadImage
} = require("../middleware/uploadMiddleware");

const {
    uploadProfileImage,
    uploadCoverImage,
    uploadResume,
    uploadCertificate
} = require("../controllers/uploadController");

// All upload endpoints require an authenticated administrator.
router.use(authenticateToken, requireAdmin);

// Profile photo
router.post(
    "/profile-image",
    setUploadType("profile"),
    uploadImage("file"),
    uploadProfileImage
);

// Cover photo
router.post(
    "/cover-image",
    setUploadType("profile"),
    uploadImage("file"),
    uploadCoverImage
);

// CV / Resume PDF
router.post(
    "/resume",
    setUploadType("profile"),
    uploadImage("file"),
    uploadResume
);

// Certificate image or PDF
router.post(
    "/certificate",
    setUploadType("certificates"),
    uploadImage("file"),
    uploadCertificate
);

module.exports = router;
