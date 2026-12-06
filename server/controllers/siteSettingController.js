
const { pool } = require("../config/database");

const {
    successResponse,
    errorResponse,
    cleanText,
    isPositiveInteger
} = require("../utils/helpers");

// Only these settings are exposed through the public API.
const PUBLIC_KEYS = [
    "site_title",
    "site_description",
    "theme",
    "footer_text"
];

// Core public settings cannot be deleted accidentally.
const PROTECTED_KEYS = [...PUBLIC_KEYS];

const ALLOWED_FIELDS = [
    "setting_key",
    "setting_value",
    "description"
];

function validSettingKey(value) {
    return (
        typeof value === "string" &&
        /^[a-zA-Z0-9_-]{1,150}$/.test(value)
    );
}

function validSettingValue(value) {
    return (
        value === null ||
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
    );
}

function validDescription(value) {
    return (
        value === null ||
        value === undefined ||
        (
            typeof value === "string" &&
            value.length <= 255
        )
    );
}

function normalizeSettingValue(value) {
    if (value === null || value === undefined) return null;
    return String(value);
}

// PUBLIC SETTINGS
// GET /api/settings
exports.getPublicSettings = async (req, res) => {
    try {
        const placeholders = PUBLIC_KEYS.map(() => "?").join(", ");

        const [rows] = await pool.query(
            `SELECT setting_key, setting_value
             FROM site_settings
             WHERE setting_key IN (${placeholders})
             ORDER BY setting_key ASC`,
            PUBLIC_KEYS
        );

        const settings = {};

        rows.forEach(row => {
            settings[row.setting_key] = row.setting_value;
        });

        return successResponse(
            res,
            "Public settings retrieved successfully",
            settings
        );
    } catch (error) {
        console.error("Public settings error:", error);
        return errorResponse(res, "Unable to retrieve public settings");
    }
};

// ADMIN SETTINGS
// GET /api/settings/admin/all
exports.getAdminSettings = async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT id, setting_key, setting_value,
                    description, updated_at
             FROM site_settings
             ORDER BY setting_key ASC`
        );

        return successResponse(
            res,
            "Admin settings retrieved successfully",
            rows
        );
    } catch (error) {
        console.error("Admin settings error:", error);
        return errorResponse(res, "Unable to retrieve settings");
    }
};

// CREATE SETTING
// POST /api/settings
exports.createSetting = async (req, res) => {
    try {
        const data = req.body || {};

        const {
            setting_key,
            setting_value,
            description
        } = data;

        if (!validSettingKey(setting_key)) {
            return errorResponse(
                res,
                "Setting key must contain only letters, numbers, underscores or hyphens (maximum 150 characters)",
                400
            );
        }

        if (!validSettingValue(setting_value)) {
            return errorResponse(
                res,
                "Setting value must be text, a number, a boolean or null",
                400
            );
        }

        if (!validDescription(description)) {
            return errorResponse(
                res,
                "Description cannot exceed 255 characters",
                400
            );
        }

        const [result] = await pool.query(
            `INSERT INTO site_settings (
                setting_key,
                setting_value,
                description
            ) VALUES (?, ?, ?)`,
            [
                setting_key,
                normalizeSettingValue(setting_value),
                description ? cleanText(description) : null
            ]
        );

        const [rows] = await pool.query(
            "SELECT * FROM site_settings WHERE id = ?",
            [result.insertId]
        );

        return successResponse(
            res,
            "Setting created successfully",
            rows[0],
            201
        );
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return errorResponse(
                res,
                "That setting key already exists",
                409
            );
        }

        console.error("Create setting error:", error);
        return errorResponse(res, "Unable to create setting");
    }
};

// UPDATE SETTING
// PUT /api/settings/:id
exports.updateSetting = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInteger(id)) {
            return errorResponse(res, "Invalid setting ID", 400);
        }

        const [existingRows] = await pool.query(
            "SELECT * FROM site_settings WHERE id = ? LIMIT 1",
            [id]
        );

        if (!existingRows.length) {
            return errorResponse(res, "Setting not found", 404);
        }

        const data = req.body || {};
        const updates = [];
        const values = [];

        for (const field of ALLOWED_FIELDS) {
            if (!Object.prototype.hasOwnProperty.call(data, field)) {
                continue;
            }

            let value = data[field];

            if (field === "setting_key") {
                if (!validSettingKey(value)) {
                    return errorResponse(res, "Invalid setting key", 400);
                }
            }

            if (field === "setting_value") {
                if (!validSettingValue(value)) {
                    return errorResponse(
                        res,
                        "Setting value must be text, a number, a boolean or null",
                        400
                    );
                }

                value = normalizeSettingValue(value);
            }

            if (field === "description") {
                if (!validDescription(value)) {
                    return errorResponse(
                        res,
                        "Description cannot exceed 255 characters",
                        400
                    );
                }

                value = value ? cleanText(value) : null;
            }

            updates.push(`${field} = ?`);
            values.push(value);
        }

        if (!updates.length) {
            return errorResponse(
                res,
                "No update fields provided",
                400
            );
        }

        await pool.query(
            `UPDATE site_settings
             SET ${updates.join(", ")}
             WHERE id = ?`,
            [...values, id]
        );

        const [updatedRows] = await pool.query(
            "SELECT * FROM site_settings WHERE id = ?",
            [id]
        );

        return successResponse(
            res,
            "Setting updated successfully",
            updatedRows[0]
        );
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return errorResponse(
                res,
                "That setting key already exists",
                409
            );
        }

        console.error("Update setting error:", error);
        return errorResponse(res, "Unable to update setting");
    }
};

// DELETE SETTING
// DELETE /api/settings/:id
exports.deleteSetting = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInteger(id)) {
            return errorResponse(res, "Invalid setting ID", 400);
        }

        const [existingRows] = await pool.query(
            "SELECT id, setting_key FROM site_settings WHERE id = ?",
            [id]
        );

        if (!existingRows.length) {
            return errorResponse(res, "Setting not found", 404);
        }

        const settingKey = existingRows[0].setting_key;

        if (PROTECTED_KEYS.includes(settingKey)) {
            return errorResponse(
                res,
                "Core public settings cannot be deleted. You can update their values instead.",
                403
            );
        }

        await pool.query(
            "DELETE FROM site_settings WHERE id = ?",
            [id]
        );

        return successResponse(
            res,
            "Setting deleted successfully",
            { id: Number(id) }
        );
    } catch (error) {
        console.error("Delete setting error:", error);
        return errorResponse(res, "Unable to delete setting");
    }
};
