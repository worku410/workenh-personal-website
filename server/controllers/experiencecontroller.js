
const { pool } = require("../config/database");
const {
    successResponse,
    errorResponse
} = require("../utils/helpers");

// ============================================================
// EXPERIENCE CONTROLLER
// Work Experience Management
// WORKENH PERSONAL WEBSITE
// ============================================================

// Allowed fields based on the actual MySQL experience table.
const ALLOWED_FIELDS = [
    "job_title",
    "company_name",
    "location",
    "employment_type",
    "start_date",
    "end_date",
    "is_current",
    "description",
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
// HELPER: Normalize optional text
// ------------------------------------------------------------
function normalizeText(value) {
    if (value === undefined || value === null) {
        return null;
    }

    const result = String(value).trim();
    return result === "" ? null : result;
}

// ------------------------------------------------------------
// HELPER: Validate date in YYYY-MM-DD format
// ------------------------------------------------------------
function isValidDate(value) {
    if (value === null || value === undefined || value === "") {
        return true;
    }

    if (typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
}

// ------------------------------------------------------------
// HELPER: Validate experience dates
// ------------------------------------------------------------
function validateExperienceDates(startDate, endDate, isCurrent) {
    if (startDate && !isValidDate(startDate)) {
        return "Start date must use YYYY-MM-DD format.";
    }

    if (endDate && !isValidDate(endDate)) {
        return "End date must use YYYY-MM-DD format.";
    }

    if (startDate && endDate && startDate > endDate) {
        return "End date cannot be earlier than start date.";
    }

    if (isCurrent && endDate) {
        return "Current employment must not have an end date.";
    }

    return null;
}

// ------------------------------------------------------------
// HELPER: Validate integer fields
// ------------------------------------------------------------
function validInteger(value) {
    return Number.isInteger(Number(value)) &&
        Number(value) >= 0;
}

// ============================================================
// 1. GET PUBLIC EXPERIENCE
// GET /api/experience
// ============================================================
exports.getPublicExperience = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(
            Math.max(parseInt(req.query.limit, 10) || 10, 1),
            50
        );

        const offset = (page - 1) * limit;

        const [experiences] = await pool.query(
            `SELECT
                id,
                job_title,
                company_name,
                location,
                employment_type,
                start_date,
                end_date,
                is_current,
                description,
                display_order
             FROM experience
             WHERE is_published = 1
             ORDER BY
                is_current DESC,
                start_date DESC,
                display_order ASC,
                id DESC
             LIMIT ? OFFSET ?`,
            [limit, offset]
        );

        const [[countResult]] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM experience
             WHERE is_published = 1`
        );

        const total = Number(countResult.total);

        return successResponse(
            res,
            "Work experience retrieved successfully.",
            {
                experiences,
                pagination: {
                    currentPage: page,
                    limit,
                    totalItems: total,
                    totalPages: Math.ceil(total / limit)
                }
            }
        );

    } catch (error) {
        console.error("Get public experience error:", error);

        return errorResponse(
            res,
            "Unable to retrieve work experience."
        );
    }
};

// ============================================================
// 2. GET SINGLE PUBLIC EXPERIENCE
// GET /api/experience/:id
// ============================================================
exports.getPublicExperienceById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!validId(id)) {
            return errorResponse(
                res,
                "Invalid experience ID.",
                400
            );
        }

        const [rows] = await pool.query(
            `SELECT
                id,
                job_title,
                company_name,
                location,
                employment_type,
                start_date,
                end_date,
                is_current,
                description,
                display_order
             FROM experience
             WHERE id = ? AND is_published = 1
             LIMIT 1`,
            [id]
        );

        if (rows.length === 0) {
            return errorResponse(
                res,
                "Experience record not found.",
                404
            );
        }

        return successResponse(
            res,
            "Experience record retrieved successfully.",
            rows[0]
        );

    } catch (error) {
        console.error("Get public experience by ID error:", error);

        return errorResponse(
            res,
            "Unable to retrieve this experience record."
        );
    }
};

// ============================================================
// 3. GET ALL EXPERIENCE FOR ADMIN
// GET /api/experience/admin/all
// ============================================================
exports.getAdminExperience = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(
            Math.max(parseInt(req.query.limit, 10) || 10, 1),
            100
        );

        const offset = (page - 1) * limit;

        const search = normalizeText(req.query.search);
        const publication = req.query.publication;

        let conditions = [];
        let values = [];

        if (search) {
            conditions.push(
                `(job_title LIKE ? OR
                  company_name LIKE ? OR
                  location LIKE ?)`
            );

            const keyword = `%${search}%`;

            values.push(keyword, keyword, keyword);
        }

        if (publication === "published") {
            conditions.push("is_published = 1");
        } else if (publication === "unpublished") {
            conditions.push("is_published = 0");
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const [experiences] = await pool.query(
            `SELECT *
             FROM experience
             ${whereClause}
             ORDER BY
                display_order ASC,
                start_date DESC,
                id DESC
             LIMIT ? OFFSET ?`,
            [...values, limit, offset]
        );

        const [[countResult]] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM experience
             ${whereClause}`,
            values
        );

        const total = Number(countResult.total);

        return successResponse(
            res,
            "Admin experience records retrieved successfully.",
            {
                experiences,
                pagination: {
                    currentPage: page,
                    limit,
                    totalItems: total,
                    totalPages: Math.ceil(total / limit)
                }
            }
        );

    } catch (error) {
        console.error("Get admin experience error:", error);

        return errorResponse(
            res,
            "Unable to retrieve admin experience records."
        );
    }
};

// ============================================================
// 4. CREATE EXPERIENCE
// POST /api/experience
// ============================================================
exports.createExperience = async (req, res) => {
    try {
        const data = req.body || {};

        const jobTitle = normalizeText(data.job_title);
        const companyName = normalizeText(data.company_name);

        if (!jobTitle || !companyName) {
            return errorResponse(
                res,
                "Job title and company name are required.",
                400
            );
        }

        if (jobTitle.length > 180) {
            return errorResponse(
                res,
                "Job title cannot exceed 180 characters.",
                400
            );
        }

        if (companyName.length > 200) {
            return errorResponse(
                res,
                "Company name cannot exceed 200 characters.",
                400
            );
        }

        const location = normalizeText(data.location);
        const employmentType = normalizeText(data.employment_type);
        const startDate = normalizeText(data.start_date);
        const endDate = normalizeText(data.end_date);

        const isCurrent = data.is_current === true ||
            data.is_current === 1 ||
            data.is_current === "1" ||
            data.is_current === "true";

        const isPublished = data.is_published === undefined
            ? 1
            : (
                data.is_published === true ||
                data.is_published === 1 ||
                data.is_published === "1" ||
                data.is_published === "true"
            ) ? 1 : 0;

        const dateError = validateExperienceDates(
            startDate,
            endDate,
            isCurrent
        );

        if (dateError) {
            return errorResponse(res, dateError, 400);
        }

        if (
            location &&
            location.length > 180
        ) {
            return errorResponse(
                res,
                "Location cannot exceed 180 characters.",
                400
            );
        }

        if (
            employmentType &&
            employmentType.length > 100
        ) {
            return errorResponse(
                res,
                "Employment type cannot exceed 100 characters.",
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

        const description = normalizeText(data.description);

        const [result] = await pool.query(
            `INSERT INTO experience (
                job_title,
                company_name,
                location,
                employment_type,
                start_date,
                end_date,
                is_current,
                description,
                display_order,
                is_published
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                jobTitle,
                companyName,
                location,
                employmentType,
                startDate || null,
                isCurrent ? null : (endDate || null),
                isCurrent ? 1 : 0,
                description,
                displayOrder,
                isPublished
            ]
        );

        const [newExperience] = await pool.query(
            "SELECT * FROM experience WHERE id = ?",
            [result.insertId]
        );

        return successResponse(
            res,
            "Work experience created successfully.",
            newExperience[0],
            201
        );

    } catch (error) {
        console.error("Create experience error:", error);

        return errorResponse(
            res,
            "Unable to create work experience."
        );
    }
};

// ============================================================
// 5. UPDATE EXPERIENCE
// PUT /api/experience/:id
// ============================================================
exports.updateExperience = async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body || {};

        if (!validId(id)) {
            return errorResponse(
                res,
                "Invalid experience ID.",
                400
            );
        }

        const [existingRows] = await pool.query(
            "SELECT * FROM experience WHERE id = ? LIMIT 1",
            [id]
        );

        if (existingRows.length === 0) {
            return errorResponse(
                res,
                "Experience record not found.",
                404
            );
        }

        const existing = existingRows[0];
        const updates = {};

        for (const field of ALLOWED_FIELDS) {
            if (Object.prototype.hasOwnProperty.call(data, field)) {
                updates[field] = data[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return errorResponse(
                res,
                "No valid fields were provided for updating.",
                400
            );
        }

        const jobTitle = normalizeText(
            updates.job_title !== undefined
                ? updates.job_title
                : existing.job_title
        );

        const companyName = normalizeText(
            updates.company_name !== undefined
                ? updates.company_name
                : existing.company_name
        );

        if (!jobTitle || !companyName) {
            return errorResponse(
                res,
                "Job title and company name are required.",
                400
            );
        }

        if (jobTitle.length > 180 || companyName.length > 200) {
            return errorResponse(
                res,
                "Job title or company name exceeds its allowed length.",
                400
            );
        }

        const location = normalizeText(
            updates.location !== undefined
                ? updates.location
                : existing.location
        );

        const employmentType = normalizeText(
            updates.employment_type !== undefined
                ? updates.employment_type
                : existing.employment_type
        );

        const startDate = normalizeText(
            updates.start_date !== undefined
                ? updates.start_date
                : existing.start_date
                    ? String(existing.start_date).slice(0, 10)
                    : null
        );

        const endDate = normalizeText(
            updates.end_date !== undefined
                ? updates.end_date
                : existing.end_date
                    ? String(existing.end_date).slice(0, 10)
                    : null
        );

        const currentValue = updates.is_current !== undefined
            ? updates.is_current
            : existing.is_current;

        const isCurrent = currentValue === true ||
            currentValue === 1 ||
            currentValue === "1" ||
            currentValue === "true";

        const dateError = validateExperienceDates(
            startDate,
            endDate,
            isCurrent
        );

        if (dateError) {
            return errorResponse(res, dateError, 400);
        }

        if (location && location.length > 180) {
            return errorResponse(
                res,
                "Location cannot exceed 180 characters.",
                400
            );
        }

        if (employmentType && employmentType.length > 100) {
            return errorResponse(
                res,
                "Employment type cannot exceed 100 characters.",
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

        const isPublished = (
            publicationValue === true ||
            publicationValue === 1 ||
            publicationValue === "1" ||
            publicationValue === "true"
        ) ? 1 : 0;

        const description = normalizeText(
            updates.description !== undefined
                ? updates.description
                : existing.description
        );

        await pool.query(
            `UPDATE experience SET
                job_title = ?,
                company_name = ?,
                location = ?,
                employment_type = ?,
                start_date = ?,
                end_date = ?,
                is_current = ?,
                description = ?,
                display_order = ?,
                is_published = ?
             WHERE id = ?`,
            [
                jobTitle,
                companyName,
                location,
                employmentType,
                startDate || null,
                isCurrent ? null : (endDate || null),
                isCurrent ? 1 : 0,
                description,
                displayOrder,
                isPublished,
                id
            ]
        );

        const [updatedRows] = await pool.query(
            "SELECT * FROM experience WHERE id = ?",
            [id]
        );

        return successResponse(
            res,
            "Work experience updated successfully.",
            updatedRows[0]
        );

    } catch (error) {
        console.error("Update experience error:", error);

        return errorResponse(
            res,
            "Unable to update work experience."
        );
    }
};

// ============================================================
// 6. UPDATE EXPERIENCE VISIBILITY
// PATCH /api/experience/:id/visibility
// ============================================================
exports.updateExperienceVisibility = async (req, res) => {
    try {
        const { id } = req.params;
        const { is_published } = req.body || {};

        if (!validId(id)) {
            return errorResponse(
                res,
                "Invalid experience ID.",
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

        const [result] = await pool.query(
            `UPDATE experience
             SET is_published = ?
             WHERE id = ?`,
            [
                (
                    is_published === true ||
                    is_published === 1 ||
                    is_published === "1"
                ) ? 1 : 0,
                id
            ]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Experience record not found.",
                404
            );
        }

        const [rows] = await pool.query(
            "SELECT * FROM experience WHERE id = ?",
            [id]
        );

        return successResponse(
            res,
            "Experience visibility updated successfully.",
            rows[0]
        );

    } catch (error) {
        console.error("Update experience visibility error:", error);

        return errorResponse(
            res,
            "Unable to update experience visibility."
        );
    }
};

// ============================================================
// 7. DELETE EXPERIENCE
// DELETE /api/experience/:id
// ============================================================
exports.deleteExperience = async (req, res) => {
    try {
        const { id } = req.params;

        if (!validId(id)) {
            return errorResponse(
                res,
                "Invalid experience ID.",
                400
            );
        }

        const [result] = await pool.query(
            "DELETE FROM experience WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Experience record not found.",
                404
            );
        }

        return successResponse(
            res,
            "Work experience deleted successfully.",
            { id: Number(id) }
        );

    } catch (error) {
        console.error("Delete experience error:", error);

        return errorResponse(
            res,
            "Unable to delete work experience."
        );
    }
};
