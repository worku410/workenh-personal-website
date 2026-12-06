
const { pool } = require("../config/database");

const {
    successResponse,
    errorResponse,
    cleanText,
    isPositiveInteger
} = require("../utils/helpers");

const ALLOWED_FIELDS = [
    "platform",
    "profile_url",
    "icon",
    "display_order",
    "is_visible"
];

function toBoolean(value) {
    return value === true || value === 1 || value === "1";
}

function validVisibility(value) {
    return [true, false, 0, 1, "0", "1"].includes(value);
}

function validateUrl(value) {
    if (typeof value !== "string" || !value.trim() || value.length > 500) {
        return null;
    }

    try {
        const parsed = new URL(value.trim());

        if (!["http:", "https:"].includes(parsed.protocol)) {
            return null;
        }

        return parsed.toString();
    } catch {
        return null;
    }
}

function formatLink(row) {
    return {
        ...row,
        display_order: Number(row.display_order || 0),
        is_visible: toBoolean(row.is_visible)
    };
}

function validateLink(data, existing = {}) {
    const merged = { ...existing, ...data };

    if (
        !merged.platform ||
        typeof merged.platform !== "string" ||
        !cleanText(merged.platform) ||
        merged.platform.length > 100
    ) {
        return "A valid platform name is required (maximum 100 characters)";
    }

    if (!validateUrl(merged.profile_url)) {
        return "A valid HTTP or HTTPS profile URL is required";
    }

    if (merged.icon && String(merged.icon).length > 100) {
        return "Icon cannot exceed 100 characters";
    }

    if (
        merged.display_order !== undefined &&
        merged.display_order !== null &&
        (
            !Number.isInteger(Number(merged.display_order)) ||
            Number(merged.display_order) < 0
        )
    ) {
        return "Display order must be a non-negative integer";
    }

    if (
        merged.is_visible !== undefined &&
        !validVisibility(merged.is_visible)
    ) {
        return "Invalid visibility value";
    }

    return null;
}

// PUBLIC: GET /api/social-links
exports.getPublicLinks = async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT id, platform, profile_url, icon,
                    display_order, is_visible
             FROM social_links
             WHERE is_visible = 1
             ORDER BY display_order ASC, id ASC`
        );

        return successResponse(
            res,
            "Social links retrieved successfully",
            rows.map(formatLink)
        );
    } catch (error) {
        console.error("Public social links error:", error);
        return errorResponse(res, "Unable to retrieve social links");
    }
};

// ADMIN: GET /api/social-links/admin/all
exports.getAdminLinks = async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT *
             FROM social_links
             ORDER BY display_order ASC, id ASC`
        );

        const [stats] = await pool.query(
            `SELECT
                COUNT(*) AS total,
                SUM(is_visible = 1) AS visible,
                SUM(is_visible = 0) AS hidden
             FROM social_links`
        );

        return successResponse(
            res,
            "Admin social links retrieved successfully",
            {
                links: rows.map(formatLink),
                statistics: {
                    total: Number(stats[0].total || 0),
                    visible: Number(stats[0].visible || 0),
                    hidden: Number(stats[0].hidden || 0)
                }
            }
        );
    } catch (error) {
        console.error("Admin social links error:", error);
        return errorResponse(res, "Unable to retrieve admin social links");
    }
};

// CREATE
exports.createLink = async (req, res) => {
    try {
        const data = req.body || {};
        const validationError = validateLink(data);

        if (validationError) {
            return errorResponse(res, validationError, 400);
        }

        const [result] = await pool.query(
            `INSERT INTO social_links (
                platform, profile_url, icon,
                display_order, is_visible
            ) VALUES (?, ?, ?, ?, ?)`,
            [
                cleanText(data.platform),
                validateUrl(data.profile_url),
                data.icon ? cleanText(data.icon) : null,
                Number(data.display_order || 0),
                data.is_visible === undefined
                    ? 1
                    : Number(toBoolean(data.is_visible))
            ]
        );

        const [rows] = await pool.query(
            "SELECT * FROM social_links WHERE id = ?",
            [result.insertId]
        );

        return successResponse(
            res,
            "Social link created successfully",
            formatLink(rows[0]),
            201
        );
    } catch (error) {
        console.error("Create social link error:", error);
        return errorResponse(res, "Unable to create social link");
    }
};

// UPDATE
exports.updateLink = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInteger(id)) {
            return errorResponse(res, "Invalid social link ID", 400);
        }

        const [existingRows] = await pool.query(
            "SELECT * FROM social_links WHERE id = ? LIMIT 1",
            [id]
        );

        if (!existingRows.length) {
            return errorResponse(res, "Social link not found", 404);
        }

        const data = req.body || {};
        const validationError = validateLink(data, existingRows[0]);

        if (validationError) {
            return errorResponse(res, validationError, 400);
        }

        const updates = [];
        const values = [];

        for (const field of ALLOWED_FIELDS) {
            if (!Object.prototype.hasOwnProperty.call(data, field)) {
                continue;
            }

            let value = data[field];

            if (field === "platform") {
                value = cleanText(value);
            }

            if (field === "profile_url") {
                value = validateUrl(value);
            }

            if (field === "icon") {
                value = value ? cleanText(value) : null;
            }

            if (field === "display_order") {
                value = Number(value);
            }

            if (field === "is_visible") {
                value = Number(toBoolean(value));
            }

            updates.push(`${field} = ?`);
            values.push(value);
        }

        if (!updates.length) {
            return errorResponse(res, "No update fields provided", 400);
        }

        await pool.query(
            `UPDATE social_links
             SET ${updates.join(", ")}
             WHERE id = ?`,
            [...values, id]
        );

        const [rows] = await pool.query(
            "SELECT * FROM social_links WHERE id = ?",
            [id]
        );

        return successResponse(
            res,
            "Social link updated successfully",
            formatLink(rows[0])
        );
    } catch (error) {
        console.error("Update social link error:", error);
        return errorResponse(res, "Unable to update social link");
    }
};

// VISIBILITY
exports.updateVisibility = async (req, res) => {
    try {
        const { id } = req.params;
        const { is_visible } = req.body || {};

        if (!isPositiveInteger(id) || !validVisibility(is_visible)) {
            return errorResponse(res, "Invalid ID or visibility value", 400);
        }

        const [result] = await pool.query(
            "UPDATE social_links SET is_visible = ? WHERE id = ?",
            [Number(toBoolean(is_visible)), id]
        );

        if (!result.affectedRows) {
            return errorResponse(res, "Social link not found", 404);
        }

        return successResponse(
            res,
            "Social link visibility updated successfully",
            {
                id: Number(id),
                is_visible: toBoolean(is_visible)
            }
        );
    } catch (error) {
        console.error("Social link visibility error:", error);
        return errorResponse(res, "Unable to update visibility");
    }
};

// DELETE
exports.deleteLink = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInteger(id)) {
            return errorResponse(res, "Invalid social link ID", 400);
        }

        const [result] = await pool.query(
            "DELETE FROM social_links WHERE id = ?",
            [id]
        );

        if (!result.affectedRows) {
            return errorResponse(res, "Social link not found", 404);
        }

        return successResponse(
            res,
            "Social link deleted successfully",
            { id: Number(id) }
        );
    } catch (error) {
        console.error("Delete social link error:", error);
        return errorResponse(res, "Unable to delete social link");
    }
};
