
/**
 * ============================================================
 * WORKENH PERSONAL WEBSITE
 * SECURE FILE UPLOAD CONTROLLER
 * ============================================================
 */

const fs = require("fs");
const path = require("path");

/**
 * Safely remove a file created by the upload middleware.
 */
async function removeUploadedFile(filePath) {
    if (!filePath || typeof filePath !== "string") return;

    try {
        const resolvedPath = path.resolve(filePath);

        await fs.promises.unlink(resolvedPath);
    } catch (error) {
        if (error.code !== "ENOENT") {
            console.error("Uploaded file cleanup failed:", error.message);
        }
    }
}

/**
 * Reusable upload handler.
 */
function createUploadHandler(allowedTypes, category) {
    return async function (req, res) {
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Please select a file to upload."
                });
            }

            const extension = path
                .extname(req.file.originalname)
                .toLowerCase();

            const valid = allowedTypes.some(type =>
                type.extensions.includes(extension) &&
                type.mimeTypes.includes(req.file.mimetype)
            );

            if (!valid) {
                await removeUploadedFile(req.file.path);

                return res.status(400).json({
                    success: false,
                    message: "This file type is not allowed for this upload."
                });
            }

            const filePath = `/uploads/${category}/${req.file.filename}`;

            return res.status(201).json({
                success: true,
                message: "File uploaded successfully.",
                data: {
                    filePath,
                    filename: req.file.filename,
                    originalName: req.file.originalname,
                    mimeType: req.file.mimetype,
                    size: req.file.size
                }
            });

        } catch (error) {
            if (req.file?.path) {
                await removeUploadedFile(req.file.path);
            }

            console.error("Upload controller error:", error);

            return res.status(500).json({
                success: false,
                message: "Unable to process the uploaded file."
            });
        }
    };
}

// Supported image formats.
const imageTypes = [
    {
        extensions: [".jpg", ".jpeg", ".png", ".webp"],
        mimeTypes: ["image/jpeg", "image/png", "image/webp"]
    }
];

// Supported PDF format.
const pdfTypes = [
    {
        extensions: [".pdf"],
        mimeTypes: ["application/pdf"]
    }
];

// Certificates may be images or PDFs.
const certificateTypes = [
    ...imageTypes,
    ...pdfTypes
];

module.exports = {
    uploadProfileImage: createUploadHandler(imageTypes, "profile"),
    uploadCoverImage: createUploadHandler(imageTypes, "profile"),
    uploadResume: createUploadHandler(pdfTypes, "profile"),
    uploadCertificate: createUploadHandler(certificateTypes, "certificates")
};
