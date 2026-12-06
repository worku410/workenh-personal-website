
/**
 * ============================================================
 * WORKENH PERSONAL WEBSITE
 * SECURE FILE UPLOAD MIDDLEWARE
 * Version 1.1
 * ============================================================
 */

const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

// ------------------------------------------------------------
// 1. UPLOAD DIRECTORIES
// ------------------------------------------------------------

const uploadRoot = path.join(__dirname, "../uploads");

const uploadFolders = {
    profile: path.join(uploadRoot, "profile"),
    projects: path.join(uploadRoot, "projects"),
    certificates: path.join(uploadRoot, "certificates"),
    gallery: path.join(uploadRoot, "gallery")
};

try {
    Object.values(uploadFolders).forEach(folder => {
        fs.mkdirSync(folder, { recursive: true });
    });
} catch (error) {
    console.error("Unable to initialize upload directories:", error);
    throw error;
}

// ------------------------------------------------------------
// 2. FILE RULES
// ------------------------------------------------------------

const allowedMimeTypes = {
    image: ["image/jpeg", "image/png", "image/webp"],
    document: ["application/pdf"]
};

const allowedExtensions = {
    image: [".jpg", ".jpeg", ".png", ".webp"],
    document: [".pdf"]
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

// ------------------------------------------------------------
// 3. FILE STORAGE
// ------------------------------------------------------------

const storage = multer.diskStorage({
    destination(req, file, callback) {
        const uploadType = req.uploadType || "gallery";
        const destination = uploadFolders[uploadType];

        if (!destination) {
            return callback(new Error("Invalid upload destination."));
        }

        callback(null, destination);
    },

    filename(req, file, callback) {
        const extension = path.extname(file.originalname).toLowerCase();

        const safeName =
            `${Date.now()}-${crypto.randomBytes(12).toString("hex")}${extension}`;

        callback(null, safeName);
    }
});

// ------------------------------------------------------------
// 4. FILE FILTER
// ------------------------------------------------------------

function fileFilter(req, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();

    const isImage =
        allowedMimeTypes.image.includes(file.mimetype) &&
        allowedExtensions.image.includes(extension);

    const isDocument =
        allowedMimeTypes.document.includes(file.mimetype) &&
        allowedExtensions.document.includes(extension);

    if (!isImage && !isDocument) {
        return callback(
            new Error("Only JPG, PNG, WEBP images and PDF documents are allowed.")
        );
    }

    callback(null, true);
}

// ------------------------------------------------------------
// 5. MULTER CONFIGURATION
// ------------------------------------------------------------

const upload = multer({
    storage,
    fileFilter,

    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 1,
        fields: 10,
        parts: 11,
        fieldNameSize: 100
    }
});

// ------------------------------------------------------------
// 6. UPLOAD DESTINATION SELECTOR
// ------------------------------------------------------------

function setUploadType(type) {
    return function (req, res, next) {
        if (!Object.prototype.hasOwnProperty.call(uploadFolders, type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid upload category."
            });
        }

        req.uploadType = type;
        next();
    };
}

// ------------------------------------------------------------
// 7. UPLOAD ERROR HANDLER
// ------------------------------------------------------------

function getUploadErrorMessage(error) {
    if (error instanceof multer.MulterError) {
        switch (error.code) {
            case "LIMIT_FILE_SIZE":
                return "File is too large. Maximum size is 5 MB.";

            case "LIMIT_FILE_COUNT":
                return "Only one file can be uploaded at a time.";

            case "LIMIT_UNEXPECTED_FILE":
                return "Unexpected file field. Please use the correct upload field.";

            case "LIMIT_PART_COUNT":
                return "Too many form fields.";

            case "LIMIT_FIELD_KEY":
                return "A form field name is too long.";

            default:
                return "File upload failed. Please try again.";
        }
    }

    return error.message || "File upload failed.";
}

// ------------------------------------------------------------
// 8. FILE UPLOAD MIDDLEWARE
// ------------------------------------------------------------

function uploadImage(fieldName = "image") {
    return function (req, res, next) {
        upload.single(fieldName)(req, res, function (error) {
            if (error) {
                console.error("Multer upload error:", error.message);

                return res.status(400).json({
                    success: false,
                    message: getUploadErrorMessage(error)
                });
            }

            next();
        });
    };
}

// ------------------------------------------------------------
// 9. EXPORTS
// ------------------------------------------------------------

module.exports = {
    setUploadType,
    uploadImage,
    uploadFolders
};
