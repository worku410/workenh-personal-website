
const { pool } = require("../config/database");
const {
    successResponse,
    errorResponse,
    cleanText,
    getPagination,
    paginationMetadata
} = require("../utils/helpers");

const ALLOWED_CATEGORIES = [
    "profile",
    "projects",
    "workplace",
    "education",
    "certificates",
    "achievements",
    "personal",
    "other"
];

const ALLOWED_FIELDS = [
    "title",
    "description",
    "image_path",
    "category",
    "alt_text",
    "display_order",
    "is_published"
];

// ======================================================
// PUBLIC: GET PUBLISHED GALLERY ITEMS
// ======================================================

exports.getPublicGallery = async (req, res) => {
    try {
        const { page, limit, offset } = getPagination(
            req.query.page,
            req.query.limit
        );

        const conditions = ["is_published = TRUE"];
        const params = [];

        if (req.query.category) {
            const category = cleanText(req.query.category);

            if (!ALLOWED_CATEGORIES.includes(category)) {
                return errorResponse(
                    res,
                    "Invalid gallery category.",
                    400
                );
            }

            conditions.push("category = ?");
            params.push(category);
        }

        const whereClause = conditions.join(" AND ");

        const [countRows] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM gallery
             WHERE ${whereClause}`,
            params
        );

        const [items] = await pool.query(
            `SELECT
                id,
                title,
                description,
                image_path,
                category,
                alt_text,
                display_order,
                created_at
             FROM gallery
             WHERE ${whereClause}
             ORDER BY display_order ASC, created_at DESC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        return successResponse(
            res,
            "Gallery retrieved successfully.",
            {
                items,
                pagination: paginationMetadata(
                    countRows[0].total,
                    page,
                    limit
                )
            }
        );
    } catch (error) {
        console.error("Get public gallery error:", error.message);

        return errorResponse(
            res,
            "Unable to retrieve gallery."
        );
    }
};

// ======================================================
// PUBLIC: GET ONE PUBLISHED GALLERY ITEM
// ======================================================

exports.getPublicGalleryItem = async (req, res) => {
    try {
        const itemId = Number(req.params.id);

        if (!Number.isInteger(itemId) || itemId <= 0) {
            return errorResponse(
                res,
                "Invalid gallery item ID.",
                400
            );
        }

        const [items] = await pool.query(
            `SELECT
                id,
                title,
                description,
                image_path,
                category,
                alt_text,
                created_at
             FROM gallery
             WHERE id = ? AND is_published = TRUE
             LIMIT 1`,
            [itemId]
        );

        if (items.length === 0) {
            return errorResponse(
                res,
                "Gallery item not found.",
                404
            );
        }

        return successResponse(
            res,
            "Gallery item retrieved successfully.",
            items[0]
        );
    } catch (error) {
        console.error("Get gallery item error:", error.message);

        return errorResponse(
            res,
            "Unable to retrieve gallery item."
        );
    }
};

// ======================================================
// ADMIN: GET ALL GALLERY ITEMS
// ======================================================

exports.getAdminGallery = async (req, res) => {
    try {
        const { page, limit, offset } = getPagination(
            req.query.page,
            req.query.limit
        );

        const conditions = [];
        const params = [];

        if (req.query.category) {
            const category = cleanText(req.query.category);

            if (!ALLOWED_CATEGORIES.includes(category)) {
                return errorResponse(
                    res,
                    "Invalid gallery category.",
                    400
                );
            }

            conditions.push("category = ?");
            params.push(category);
        }

        if (req.query.search) {
            const search = `%${cleanText(req.query.search)}%`;

            conditions.push(
                "(title LIKE ? OR description LIKE ? OR alt_text LIKE ?)"
            );

            params.push(search, search, search);
        }

        if (req.query.visibility === "published") {
            conditions.push("is_published = TRUE");
        } else if (req.query.visibility === "private") {
            conditions.push("is_published = FALSE");
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const [countRows] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM gallery
             ${whereClause}`,
            params
        );

        const [items] = await pool.query(
            `SELECT *
             FROM gallery
             ${whereClause}
             ORDER BY display_order ASC, created_at DESC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        return successResponse(
            res,
            "Admin gallery retrieved successfully.",
            {
                items,
                pagination: paginationMetadata(
                    countRows[0].total,
                    page,
                    limit
                )
            }
        );
    } catch (error) {
        console.error("Get admin gallery error:", error.message);

        return errorResponse(
            res,
            "Unable to retrieve admin gallery."
        );
    }
};

// ======================================================
// ADMIN: CREATE GALLERY ITEM
// ======================================================

exports.createGalleryItem = async (req, res) => {
    try {
        const data = req.body;

        const title = cleanText(data.title);
        const imagePath = cleanText(data.image_path);
        const category = cleanText(data.category);

        if (!title) {
            return errorResponse(
                res,
                "Gallery title is required.",
                400
            );
        }

        if (!imagePath) {
            return errorResponse(
                res,
                "Image path is required.",
                400
            );
        }

        if (!ALLOWED_CATEGORIES.includes(category)) {
            return errorResponse(
                res,
                "Please select a valid gallery category.",
                400
            );
        }

        const displayOrder = Number(data.display_order ?? 0);

        if (
            !Number.isInteger(displayOrder) ||
            displayOrder < 0
        ) {
            return errorResponse(
                res,
                "Display order must be a non-negative integer.",
                400
            );
        }

        const isPublished =
            data.is_published === true ||
            data.is_published === 1 ||
            data.is_published === "1" ||
            data.is_published === "true";

        const [result] = await pool.query(
            `INSERT INTO gallery (
                title,
                description,
                image_path,
                category,
                alt_text,
                display_order,
                is_published
            ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                title,
                cleanText(data.description),
                imagePath,
                category,
                cleanText(data.alt_text),
                displayOrder,
                isPublished
            ]
        );

        return successResponse(
            res,
            "Gallery item created successfully.",
            {
                id: result.insertId
            },
            201
        );
    } catch (error) {
        console.error("Create gallery item error:", error.message);

        return errorResponse(
            res,
            "Unable to create gallery item."
        );
    }
};

// ======================================================
// ADMIN: UPDATE GALLERY ITEM
// ======================================================

exports.updateGalleryItem = async (req, res) => {
    try {
        const itemId = Number(req.params.id);

        if (!Number.isInteger(itemId) || itemId <= 0) {
            return errorResponse(
                res,
                "Invalid gallery item ID.",
                400
            );
        }

        const [existing] = await pool.query(
            "SELECT id FROM gallery WHERE id = ? LIMIT 1",
            [itemId]
        );

        if (existing.length === 0) {
            return errorResponse(
                res,
                "Gallery item not found.",
                404
            );
        }

        const updates = {};

        for (const field of ALLOWED_FIELDS) {
            if (
                Object.prototype.hasOwnProperty.call(
                    req.body,
                    field
                )
            ) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return errorResponse(
                res,
                "No valid update fields provided.",
                400
            );
        }

        if (updates.title !== undefined) {
            updates.title = cleanText(updates.title);

            if (!updates.title) {
                return errorResponse(
                    res,
                    "Gallery title cannot be empty.",
                    400
                );
            }
        }

        if (updates.category !== undefined) {
            updates.category = cleanText(updates.category);

            if (!ALLOWED_CATEGORIES.includes(updates.category)) {
                return errorResponse(
                    res,
                    "Invalid gallery category.",
                    400
                );
            }
        }

        if (updates.display_order !== undefined) {
            updates.display_order = Number(
                updates.display_order
            );

            if (
                !Number.isInteger(updates.display_order) ||
                updates.display_order < 0
            ) {
                return errorResponse(
                    res,
                    "Display order must be a non-negative integer.",
                    400
                );
            }
        }

        if (updates.is_published !== undefined) {
            const value = updates.is_published;

            if (
                ![
                    true,
                    false,
                    1,
                    0,
                    "1",
                    "0",
                    "true",
                    "false"
                ].includes(value)
            ) {
                return errorResponse(
                    res,
                    "Invalid publication status.",
                    400
                );
            }

            updates.is_published =
                value === true ||
                value === 1 ||
                value === "1" ||
                value === "true";
        }

        for (const field of [
            "description",
            "image_path",
            "alt_text"
        ]) {
            if (updates[field] !== undefined) {
                updates[field] = cleanText(updates[field]);
            }
        }

        const fields = Object.keys(updates);

        const setClause = fields
            .map(field => `\`${field}\` = ?`)
            .join(", ");

        const values = fields.map(field => updates[field]);

        await pool.query(
            `UPDATE gallery
             SET ${setClause}
             WHERE id = ?`,
            [...values, itemId]
        );

        return successResponse(
            res,
            "Gallery item updated successfully."
        );
    } catch (error) {
        console.error("Update gallery item error:", error.message);

        return errorResponse(
            res,
            "Unable to update gallery item."
        );
    }
};

// ======================================================
// ADMIN: DELETE GALLERY ITEM
// ======================================================

exports.deleteGalleryItem = async (req, res) => {
    try {
        const itemId = Number(req.params.id);

        if (!Number.isInteger(itemId) || itemId <= 0) {
            return errorResponse(
                res,
                "Invalid gallery item ID.",
                400
            );
        }

        const [result] = await pool.query(
            "DELETE FROM gallery WHERE id = ?",
            [itemId]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Gallery item not found.",
                404
            );
        }

        return successResponse(
            res,
            "Gallery item deleted successfully."
        );
    } catch (error) {
        console.error("Delete gallery item error:", error.message);

        return errorResponse(
            res,
            "Unable to delete gallery item."
        );
    }
};

// ======================================================
// ADMIN: CHANGE GALLERY VISIBILITY
// ======================================================

exports.updateGalleryVisibility = async (req, res) => {
    try {
        const itemId = Number(req.params.id);

        if (!Number.isInteger(itemId) || itemId <= 0) {
            return errorResponse(
                res,
                "Invalid gallery item ID.",
                400
            );
        }

        if (typeof req.body.is_published !== "boolean") {
            return errorResponse(
                res,
                "is_published must be true or false.",
                400
            );
        }

        const [result] = await pool.query(
            `UPDATE gallery
             SET is_published = ?
             WHERE id = ?`,
            [req.body.is_published, itemId]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Gallery item not found.",
                404
            );
        }

        return successResponse(
            res,
            req.body.is_published
                ? "Gallery item published successfully."
                : "Gallery item made private successfully."
        );
    } catch (error) {
        console.error(
            "Update gallery visibility error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to update gallery visibility."
        );
    }
};
