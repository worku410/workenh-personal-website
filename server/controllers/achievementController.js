
const { pool } = require("../config/database");

const {
    successResponse,
    errorResponse,
    cleanText,
    getPagination,
    paginationMetadata,
    isPositiveInteger
} = require("../utils/helpers");

// ============================================================
// ACHIEVEMENT CONTROLLER
// Workenh Personal Website
// ============================================================

// Validate a date in YYYY-MM-DD format.
function isValidDate(value) {
    if (!value) return true;

    if (typeof value !== "string") return false;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

// Normalize database dates and incoming date values.
function normalizeDate(value) {
    if (!value) return null;

    if (value instanceof Date) {
        return [
            value.getFullYear(),
            String(value.getMonth() + 1).padStart(2, "0"),
            String(value.getDate()).padStart(2, "0")
        ].join("-");
    }

    return String(value).slice(0, 10);
}

// Convert database publication values to boolean.
function toBoolean(value) {
    return value === true || value === 1 || value === "1";
}

// ============================================================
// 1. GET PUBLIC ACHIEVEMENTS
// GET /api/achievements
// ============================================================

exports.getPublicAchievements = async (req, res) => {
    try {
        const { page, limit, offset } = getPagination(
            req.query.page,
            req.query.limit
        );

        const search = cleanText(req.query.search || "");

        let whereClause = "WHERE is_published = 1";
        const queryParams = [];

        if (search) {
            whereClause += `
                AND (
                    title LIKE ?
                    OR organization LIKE ?
                    OR description LIKE ?
                )
            `;

            const searchValue = `%${search}%`;

            queryParams.push(
                searchValue,
                searchValue,
                searchValue
            );
        }

        const [countRows] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM achievements
             ${whereClause}`,
            queryParams
        );

        const total = Number(countRows[0].total);

        const [achievements] = await pool.query(
            `SELECT
                id,
                title,
                organization,
                achievement_date,
                description,
                image,
                display_order,
                created_at
             FROM achievements
             ${whereClause}
             ORDER BY
                achievement_date DESC,
                display_order ASC,
                id DESC
             LIMIT ? OFFSET ?`,
            [...queryParams, limit, offset]
        );

        const formattedAchievements = achievements.map(item => ({
            ...item,
            achievement_date: normalizeDate(item.achievement_date)
        }));

        return successResponse(
            res,
            "Achievements retrieved successfully",
            {
                achievements: formattedAchievements,
                pagination: paginationMetadata(total, page, limit)
            }
        );

    } catch (error) {
        console.error("Get public achievements error:", error);

        return errorResponse(
            res,
            "Unable to retrieve achievements"
        );
    }
};

// ============================================================
// 2. GET SINGLE PUBLIC ACHIEVEMENT
// GET /api/achievements/:id
// ============================================================

exports.getPublicAchievementById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInteger(id)) {
            return errorResponse(
                res,
                "Invalid achievement ID",
                400
            );
        }

        const [rows] = await pool.query(
            `SELECT
                id,
                title,
                organization,
                achievement_date,
                description,
                image,
                display_order,
                created_at
             FROM achievements
             WHERE id = ?
             AND is_published = 1
             LIMIT 1`,
            [id]
        );

        if (rows.length === 0) {
            return errorResponse(
                res,
                "Achievement not found",
                404
            );
        }

        const achievement = {
            ...rows[0],
            achievement_date: normalizeDate(
                rows[0].achievement_date
            )
        };

        return successResponse(
            res,
            "Achievement retrieved successfully",
            achievement
        );

    } catch (error) {
        console.error("Get public achievement error:", error);

        return errorResponse(
            res,
            "Unable to retrieve achievement"
        );
    }
};

// ============================================================
// 3. GET ALL ACHIEVEMENTS FOR ADMIN
// GET /api/achievements/admin/all
// ============================================================

exports.getAdminAchievements = async (req, res) => {
    try {
        const { page, limit, offset } = getPagination(
            req.query.page,
            req.query.limit
        );

        const search = cleanText(req.query.search || "");
        const status = req.query.status;

        let whereClause = "WHERE 1 = 1";
        const queryParams = [];

        if (search) {
            whereClause += `
                AND (
                    title LIKE ?
                    OR organization LIKE ?
                    OR description LIKE ?
                )
            `;

            const searchValue = `%${search}%`;

            queryParams.push(
                searchValue,
                searchValue,
                searchValue
            );
        }

        if (status === "published") {
            whereClause += " AND is_published = 1";
        } else if (status === "unpublished") {
            whereClause += " AND is_published = 0";
        }

        const [countRows] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM achievements
             ${whereClause}`,
            queryParams
        );

        const total = Number(countRows[0].total);

        const [achievements] = await pool.query(
            `SELECT *
             FROM achievements
             ${whereClause}
             ORDER BY
                achievement_date DESC,
                display_order ASC,
                id DESC
             LIMIT ? OFFSET ?`,
            [...queryParams, limit, offset]
        );

        const [statisticsRows] = await pool.query(
            `SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) AS published,
                SUM(CASE WHEN is_published = 0 THEN 1 ELSE 0 END) AS unpublished
             FROM achievements`
        );

        const formattedAchievements = achievements.map(item => ({
            ...item,
            achievement_date: normalizeDate(item.achievement_date),
            is_published: toBoolean(item.is_published)
        }));

        return successResponse(
            res,
            "Admin achievements retrieved successfully",
            {
                achievements: formattedAchievements,
                statistics: {
                    total: Number(statisticsRows[0].total || 0),
                    published: Number(statisticsRows[0].published || 0),
                    unpublished: Number(statisticsRows[0].unpublished || 0)
                },
                pagination: paginationMetadata(total, page, limit)
            }
        );

    } catch (error) {
        console.error("Get admin achievements error:", error);

        return errorResponse(
            res,
            "Unable to retrieve admin achievements"
        );
    }
};

// ============================================================
// 4. CREATE ACHIEVEMENT
// POST /api/achievements
// ============================================================

exports.createAchievement = async (req, res) => {
    try {
        const {
            title,
            organization,
            achievement_date,
            description,
            image,
            display_order,
            is_published
        } = req.body;

        if (!title || !cleanText(title)) {
            return errorResponse(
                res,
                "Achievement title is required",
                400
            );
        }

        if (String(title).trim().length > 200) {
            return errorResponse(
                res,
                "Achievement title cannot exceed 200 characters",
                400
            );
        }

        if (
            organization &&
            String(organization).trim().length > 200
        ) {
            return errorResponse(
                res,
                "Organization cannot exceed 200 characters",
                400
            );
        }

        if (!isValidDate(achievement_date)) {
            return errorResponse(
                res,
                "Achievement date must be a valid YYYY-MM-DD date",
                400
            );
        }

        if (
            display_order !== undefined &&
            display_order !== null &&
            (!Number.isInteger(Number(display_order)) ||
                Number(display_order) < 0)
        ) {
            return errorResponse(
                res,
                "Display order must be a non-negative integer",
                400
            );
        }

        if (image && String(image).length > 500) {
            return errorResponse(
                res,
                "Image path cannot exceed 500 characters",
                400
            );
        }

        const published =
            is_published === undefined
                ? 1
                : Number(toBoolean(is_published));

        const [result] = await pool.query(
            `INSERT INTO achievements (
                title,
                organization,
                achievement_date,
                description,
                image,
                display_order,
                is_published
            ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                cleanText(title),
                organization ? cleanText(organization) : null,
                achievement_date || null,
                description ? cleanText(description) : null,
                image ? cleanText(image) : null,
                display_order === undefined ? 0 : Number(display_order),
                published
            ]
        );

        const [rows] = await pool.query(
            "SELECT * FROM achievements WHERE id = ?",
            [result.insertId]
        );

        const achievement = {
            ...rows[0],
            achievement_date: normalizeDate(rows[0].achievement_date),
            is_published: toBoolean(rows[0].is_published)
        };

        return successResponse(
            res,
            "Achievement created successfully",
            achievement,
            201
        );

    } catch (error) {
        console.error("Create achievement error:", error);

        return errorResponse(
            res,
            "Unable to create achievement"
        );
    }
};

// ============================================================
// 5. UPDATE ACHIEVEMENT
// PUT /api/achievements/:id
// ============================================================

exports.updateAchievement = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInteger(id)) {
            return errorResponse(
                res,
                "Invalid achievement ID",
                400
            );
        }

        const [existingRows] = await pool.query(
            "SELECT * FROM achievements WHERE id = ? LIMIT 1",
            [id]
        );

        if (existingRows.length === 0) {
            return errorResponse(
                res,
                "Achievement not found",
                404
            );
        }

        const existing = existingRows[0];

        const allowedFields = [
            "title",
            "organization",
            "achievement_date",
            "description",
            "image",
            "display_order",
            "is_published"
        ];

        const updates = [];
        const values = [];

        for (const field of allowedFields) {
            if (!Object.prototype.hasOwnProperty.call(req.body, field)) {
                continue;
            }

            let value = req.body[field];

            if (field === "title") {
                if (!value || !cleanText(value)) {
                    return errorResponse(
                        res,
                        "Achievement title cannot be empty",
                        400
                    );
                }

                value = cleanText(value);

                if (value.length > 200) {
                    return errorResponse(
                        res,
                        "Achievement title cannot exceed 200 characters",
                        400
                    );
                }
            }

            if (field === "organization") {
                value = value ? cleanText(value) : null;

                if (value && value.length > 200) {
                    return errorResponse(
                        res,
                        "Organization cannot exceed 200 characters",
                        400
                    );
                }
            }

            if (field === "achievement_date") {
                if (!isValidDate(value)) {
                    return errorResponse(
                        res,
                        "Achievement date must be a valid YYYY-MM-DD date",
                        400
                    );
                }

                value = value || null;
            }

            if (field === "description") {
                value = value ? cleanText(value) : null;
            }

            if (field === "image") {
                value = value ? cleanText(value) : null;

                if (value && value.length > 500) {
                    return errorResponse(
                        res,
                        "Image path cannot exceed 500 characters",
                        400
                    );
                }
            }

            if (field === "display_order") {
                if (
                    value === null ||
                    !Number.isInteger(Number(value)) ||
                    Number(value) < 0
                ) {
                    return errorResponse(
                        res,
                        "Display order must be a non-negative integer",
                        400
                    );
                }

                value = Number(value);
            }

            if (field === "is_published") {
                if (
                    ![true, false, 0, 1, "0", "1"].includes(value)
                ) {
                    return errorResponse(
                        res,
                        "Publication status must be true or false",
                        400
                    );
                }

                value = Number(toBoolean(value));
            }

            updates.push(`${field} = ?`);
            values.push(value);
        }

        if (updates.length === 0) {
            return errorResponse(
                res,
                "No valid fields were provided for updating",
                400
            );
        }

        values.push(id);

        await pool.query(
            `UPDATE achievements
             SET ${updates.join(", ")}
             WHERE id = ?`,
            values
        );

        const [updatedRows] = await pool.query(
            "SELECT * FROM achievements WHERE id = ?",
            [id]
        );

        const achievement = {
            ...updatedRows[0],
            achievement_date: normalizeDate(
                updatedRows[0].achievement_date
            ),
            is_published: toBoolean(updatedRows[0].is_published)
        };

        return successResponse(
            res,
            "Achievement updated successfully",
            achievement
        );

    } catch (error) {
        console.error("Update achievement error:", error);

        return errorResponse(
            res,
            "Unable to update achievement"
        );
    }
};

// ============================================================
// 6. UPDATE ACHIEVEMENT PUBLICATION STATUS
// PATCH /api/achievements/:id/visibility
// ============================================================

exports.updateAchievementVisibility = async (req, res) => {
    try {
        const { id } = req.params;
        const { is_published } = req.body;

        if (!isPositiveInteger(id)) {
            return errorResponse(
                res,
                "Invalid achievement ID",
                400
            );
        }

        if (
            ![true, false, 0, 1, "0", "1"].includes(is_published)
        ) {
            return errorResponse(
                res,
                "A valid publication status is required",
                400
            );
        }

        const [result] = await pool.query(
            `UPDATE achievements
             SET is_published = ?
             WHERE id = ?`,
            [Number(toBoolean(is_published)), id]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Achievement not found",
                404
            );
        }

        return successResponse(
            res,
            "Achievement publication status updated successfully",
            {
                id: Number(id),
                is_published: toBoolean(is_published)
            }
        );

    } catch (error) {
        console.error("Update achievement visibility error:", error);

        return errorResponse(
            res,
            "Unable to update achievement publication status"
        );
    }
};

// ============================================================
// 7. DELETE ACHIEVEMENT
// DELETE /api/achievements/:id
// ============================================================

exports.deleteAchievement = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInteger(id)) {
            return errorResponse(
                res,
                "Invalid achievement ID",
                400
            );
        }

        const [result] = await pool.query(
            "DELETE FROM achievements WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Achievement not found",
                404
            );
        }

        return successResponse(
            res,
            "Achievement deleted successfully",
            { id: Number(id) }
        );

    } catch (error) {
        console.error("Delete achievement error:", error);

        return errorResponse(
            res,
            "Unable to delete achievement"
        );
    }
};
