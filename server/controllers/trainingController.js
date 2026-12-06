
const { pool } = require("../config/database");
const {
    successResponse,
    errorResponse
} = require("../utils/helpers");

// ============================================================
// TRAINING CONTROLLER
// WORKENH PERSONAL WEBSITE
// ============================================================

const ALLOWED_FIELDS = [
    "training_title",
    "provider",
    "category",
    "completion_date",
    "description",
    "certificate_file",
    "display_order",
    "is_published"
];

// ------------------------------------------------------------
// HELPER: Validate record ID
// ------------------------------------------------------------
function validId(value) {
    return /^\d+$/.test(String(value)) &&
        Number(value) > 0;
}

// ------------------------------------------------------------
// HELPER: Normalize text
// ------------------------------------------------------------
function normalizeText(value) {
    if (value === undefined || value === null) {
        return null;
    }

    const result = String(value).trim();

    return result === "" ? null : result;
}

// ------------------------------------------------------------
// HELPER: Validate date
// ------------------------------------------------------------
function isValidDate(value) {
    if (value === null || value === undefined || value === "") {
        return true;
    }

    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
}

// ------------------------------------------------------------
// HELPER: Validate non-negative integer
// ------------------------------------------------------------
function validInteger(value) {
    return Number.isInteger(Number(value)) &&
        Number(value) >= 0;
}

// ------------------------------------------------------------
// HELPER: Convert boolean values
// ------------------------------------------------------------
function toBoolean(value) {
    return (
        value === true ||
        value === 1 ||
        value === "1" ||
        value === "true"
    );
}

// ============================================================
// 1. GET PUBLIC TRAININGS
// GET /api/trainings
// ============================================================
exports.getPublicTrainings = async (req, res) => {
    try {
        const page = Math.max(
            parseInt(req.query.page, 10) || 1,
            1
        );

        const limit = Math.min(
            Math.max(
                parseInt(req.query.limit, 10) || 20,
                1
            ),
            100
        );

        const offset = (page - 1) * limit;
        const category = normalizeText(req.query.category);

        const conditions = ["is_published = 1"];
        const values = [];

        if (category) {
            conditions.push("category = ?");
            values.push(category);
        }

        const whereClause = `WHERE ${conditions.join(" AND ")}`;

        const [trainings] = await pool.query(
            `SELECT
                id,
                training_title,
                provider,
                category,
                completion_date,
                description,
                certificate_file,
                display_order
             FROM trainings
             ${whereClause}
             ORDER BY
                completion_date DESC,
                display_order ASC,
                id DESC
             LIMIT ? OFFSET ?`,
            [...values, limit, offset]
        );

        const [[countResult]] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM trainings
             ${whereClause}`,
            values
        );

        const [[categoryResult]] = await pool.query(
            `SELECT DISTINCT category
             FROM trainings
             WHERE is_published = 1
               AND category IS NOT NULL
               AND category <> ''
             ORDER BY category ASC`
        );

        const total = Number(countResult.total);

        return successResponse(
            res,
            "Training records retrieved successfully.",
            {
                trainings,
                categories: categoryResult.map(
                    item => item.category
                ),
                pagination: {
                    currentPage: page,
                    limit,
                    totalItems: total,
                    totalPages: Math.ceil(total / limit)
                }
            }
        );

    } catch (error) {
        console.error("Get public trainings error:", error);

        return errorResponse(
            res,
            "Unable to retrieve training records."
        );
    }
};

// ============================================================
// 2. GET SINGLE PUBLIC TRAINING
// GET /api/trainings/:id
// ============================================================
exports.getPublicTrainingById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!validId(id)) {
            return errorResponse(
                res,
                "Invalid training ID.",
                400
            );
        }

        const [rows] = await pool.query(
            `SELECT
                id,
                training_title,
                provider,
                category,
                completion_date,
                description,
                certificate_file,
                display_order
             FROM trainings
             WHERE id = ?
               AND is_published = 1
             LIMIT 1`,
            [id]
        );

        if (rows.length === 0) {
            return errorResponse(
                res,
                "Training record not found.",
                404
            );
        }

        return successResponse(
            res,
            "Training record retrieved successfully.",
            rows[0]
        );

    } catch (error) {
        console.error("Get public training error:", error);

        return errorResponse(
            res,
            "Unable to retrieve this training record."
        );
    }
};

// ============================================================
// 3. GET ALL TRAININGS FOR ADMIN
// GET /api/trainings/admin/all
// ============================================================
exports.getAdminTrainings = async (req, res) => {
    try {
        const page = Math.max(
            parseInt(req.query.page, 10) || 1,
            1
        );

        const limit = Math.min(
            Math.max(
                parseInt(req.query.limit, 10) || 20,
                1
            ),
            100
        );

        const offset = (page - 1) * limit;

        const search = normalizeText(req.query.search);
        const category = normalizeText(req.query.category);
        const publication = req.query.publication;

        const conditions = [];
        const values = [];

        if (search) {
            conditions.push(
                `(training_title LIKE ?
                  OR provider LIKE ?
                  OR category LIKE ?)`
            );

            const keyword = `%${search}%`;

            values.push(keyword, keyword, keyword);
        }

        if (category) {
            conditions.push("category = ?");
            values.push(category);
        }

        if (publication === "published") {
            conditions.push("is_published = 1");
        } else if (publication === "unpublished") {
            conditions.push("is_published = 0");
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const [trainings] = await pool.query(
            `SELECT *
             FROM trainings
             ${whereClause}
             ORDER BY
                display_order ASC,
                completion_date DESC,
                id DESC
             LIMIT ? OFFSET ?`,
            [...values, limit, offset]
        );

        const [[countResult]] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM trainings
             ${whereClause}`,
            values
        );

        const [[statistics]] = await pool.query(
            `SELECT
                COUNT(*) AS total_trainings,
                SUM(is_published = 1) AS published_trainings,
                SUM(is_published = 0) AS unpublished_trainings
             FROM trainings`
        );

        const total = Number(countResult.total);

        return successResponse(
            res,
            "Admin training records retrieved successfully.",
            {
                trainings,
                statistics,
                pagination: {
                    currentPage: page,
                    limit,
                    totalItems: total,
                    totalPages: Math.ceil(total / limit)
                }
            }
        );

    } catch (error) {
        console.error("Get admin trainings error:", error);

        return errorResponse(
            res,
            "Unable to retrieve admin training records."
        );
    }
};

// ============================================================
// 4. CREATE TRAINING
// POST /api/trainings
// ============================================================
exports.createTraining = async (req, res) => {
    try {
        const data = req.body || {};

        const trainingTitle = normalizeText(data.training_title);

        if (!trainingTitle) {
            return errorResponse(
                res,
                "Training title is required.",
                400
            );
        }

        if (trainingTitle.length > 200) {
            return errorResponse(
                res,
                "Training title cannot exceed 200 characters.",
                400
            );
        }

        const provider = normalizeText(data.provider);
        const category = normalizeText(data.category);
        const completionDate = normalizeText(data.completion_date);
        const description = normalizeText(data.description);
        const certificateFile = normalizeText(data.certificate_file);

        if (provider && provider.length > 200) {
            return errorResponse(
                res,
                "Provider cannot exceed 200 characters.",
                400
            );
        }

        if (category && category.length > 150) {
            return errorResponse(
                res,
                "Category cannot exceed 150 characters.",
                400
            );
        }

        if (certificateFile && certificateFile.length > 500) {
            return errorResponse(
                res,
                "Certificate file path cannot exceed 500 characters.",
                400
            );
        }

        if (!isValidDate(completionDate)) {
            return errorResponse(
                res,
                "Completion date must use YYYY-MM-DD format.",
                400
            );
        }

        const displayOrder = data.display_order === undefined
            ? 0
            : Number(data.display_order);

        if (!validInteger(displayOrder)) {
            return errorResponse(
                res,
                "Display order must be a non-negative integer.",
                400
            );
        }

        const isPublished = data.is_published === undefined
            ? 1
            : toBoolean(data.is_published) ? 1 : 0;

        const [result] = await pool.query(
            `INSERT INTO trainings (
                training_title,
                provider,
                category,
                completion_date,
                description,
                certificate_file,
                display_order,
                is_published
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                trainingTitle,
                provider,
                category,
                completionDate || null,
                description,
                certificateFile,
                displayOrder,
                isPublished
            ]
        );

        const [rows] = await pool.query(
            "SELECT * FROM trainings WHERE id = ?",
            [result.insertId]
        );

        return successResponse(
            res,
            "Training record created successfully.",
            rows[0],
            201
        );

    } catch (error) {
        console.error("Create training error:", error);

        return errorResponse(
            res,
            "Unable to create training record."
        );
    }
};

// ============================================================
// 5. UPDATE TRAINING
// PUT /api/trainings/:id
// ============================================================
exports.updateTraining = async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body || {};

        if (!validId(id)) {
            return errorResponse(
                res,
                "Invalid training ID.",
                400
            );
        }

        const [existingRows] = await pool.query(
            "SELECT * FROM trainings WHERE id = ? LIMIT 1",
            [id]
        );

        if (existingRows.length === 0) {
            return errorResponse(
                res,
                "Training record not found.",
                404
            );
        }

        const existing = existingRows[0];
        const updates = {};

        for (const field of ALLOWED_FIELDS) {
            if (
                Object.prototype.hasOwnProperty.call(data, field)
            ) {
                updates[field] = data[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return errorResponse(
                res,
                "No valid fields provided for updating.",
                400
            );
        }

        const trainingTitle = normalizeText(
            updates.training_title !== undefined
                ? updates.training_title
                : existing.training_title
        );

        if (!trainingTitle || trainingTitle.length > 200) {
            return errorResponse(
                res,
                "A valid training title of up to 200 characters is required.",
                400
            );
        }

        const provider = normalizeText(
            updates.provider !== undefined
                ? updates.provider
                : existing.provider
        );

        const category = normalizeText(
            updates.category !== undefined
                ? updates.category
                : existing.category
        );

        const completionDate = normalizeText(
            updates.completion_date !== undefined
                ? updates.completion_date
                : existing.completion_date
                    ? String(existing.completion_date).slice(0, 10)
                    : null
        );

        const description = normalizeText(
            updates.description !== undefined
                ? updates.description
                : existing.description
        );

        const certificateFile = normalizeText(
            updates.certificate_file !== undefined
                ? updates.certificate_file
                : existing.certificate_file
        );

        if (provider && provider.length > 200) {
            return errorResponse(
                res,
                "Provider cannot exceed 200 characters.",
                400
            );
        }

        if (category && category.length > 150) {
            return errorResponse(
                res,
                "Category cannot exceed 150 characters.",
                400
            );
        }

        if (certificateFile && certificateFile.length > 500) {
            return errorResponse(
                res,
                "Certificate file path cannot exceed 500 characters.",
                400
            );
        }

        if (!isValidDate(completionDate)) {
            return errorResponse(
                res,
                "Completion date must use YYYY-MM-DD format.",
                400
            );
        }

        const displayOrder = updates.display_order !== undefined
            ? Number(updates.display_order)
            : Number(existing.display_order || 0);

        if (!validInteger(displayOrder)) {
            return errorResponse(
                res,
                "Display order must be a non-negative integer.",
                400
            );
        }

        const publicationValue = updates.is_published !== undefined
            ? updates.is_published
            : existing.is_published;

        const isPublished = toBoolean(publicationValue) ? 1 : 0;

        await pool.query(
            `UPDATE trainings SET
                training_title = ?,
                provider = ?,
                category = ?,
                completion_date = ?,
                description = ?,
                certificate_file = ?,
                display_order = ?,
                is_published = ?
             WHERE id = ?`,
            [
                trainingTitle,
                provider,
                category,
                completionDate || null,
                description,
                certificateFile,
                displayOrder,
                isPublished,
                id
            ]
        );

        const [updatedRows] = await pool.query(
            "SELECT * FROM trainings WHERE id = ?",
            [id]
        );

        return successResponse(
            res,
            "Training record updated successfully.",
            updatedRows[0]
        );

    } catch (error) {
        console.error("Update training error:", error);

        return errorResponse(
            res,
            "Unable to update training record."
        );
    }
};

// ============================================================
// 6. UPDATE TRAINING VISIBILITY
// PATCH /api/trainings/:id/visibility
// ============================================================
exports.updateTrainingVisibility = async (req, res) => {
    try {
        const { id } = req.params;
        const { is_published } = req.body || {};

        if (!validId(id)) {
            return errorResponse(
                res,
                "Invalid training ID.",
                400
            );
        }

        if (
            is_published !== true &&
            is_published !== false &&
            is_published !== 1 &&
            is_published !== 0 &&
            is_published !== "1" &&
            is_published !== "0"
        ) {
            return errorResponse(
                res,
                "is_published must be true or false.",
                400
            );
        }

        const published = toBoolean(is_published) ? 1 : 0;

        const [result] = await pool.query(
            `UPDATE trainings
             SET is_published = ?
             WHERE id = ?`,
            [published, id]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Training record not found.",
                404
            );
        }

        const [rows] = await pool.query(
            "SELECT * FROM trainings WHERE id = ?",
            [id]
        );

        return successResponse(
            res,
            "Training visibility updated successfully.",
            rows[0]
        );

    } catch (error) {
        console.error("Update training visibility error:", error);

        return errorResponse(
            res,
            "Unable to update training visibility."
        );
    }
};

// ============================================================
// 7. DELETE TRAINING
// DELETE /api/trainings/:id
// ============================================================
exports.deleteTraining = async (req, res) => {
    try {
        const { id } = req.params;

        if (!validId(id)) {
            return errorResponse(
                res,
                "Invalid training ID.",
                400
            );
        }

        const [result] = await pool.query(
            "DELETE FROM trainings WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Training record not found.",
                404
            );
        }

        return successResponse(
            res,
            "Training record deleted successfully.",
            {
                id: Number(id)
            }
        );

    } catch (error) {
        console.error("Delete training error:", error);

        return errorResponse(
            res,
            "Unable to delete training record."
        );
    }
};
