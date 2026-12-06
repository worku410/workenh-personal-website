
const { pool } = require("../config/database");

const {
    successResponse,
    errorResponse,
    cleanText,
    getPagination,
    paginationMetadata
} = require("../utils/helpers");

// ======================================================
// VALIDATION HELPERS
// ======================================================

function isValidDate(value) {
    if (!value) return true;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
        return false;
    }

    const date = new Date(`${value}T00:00:00Z`);

    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

function normalizeBoolean(value) {
    return (
        value === true ||
        value === 1 ||
        value === "1" ||
        value === "true"
    );
}

// ======================================================
// PUBLIC: GET PUBLISHED EDUCATION RECORDS
// GET /api/education
// ======================================================

exports.getPublicEducation = async (req, res) => {
    try {
        const { page, limit, offset } = getPagination(
            req.query.page,
            req.query.limit
        );

        const [countRows] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM education
             WHERE is_published = TRUE`
        );

        const [records] = await pool.query(
            `SELECT
                id,
                institution,
                qualification,
                field_of_study,
                location,
                start_date,
                end_date,
                grade,
                description,
                certificate_file,
                display_order
             FROM education
             WHERE is_published = TRUE
             ORDER BY
                display_order ASC,
                end_date DESC,
                start_date DESC
             LIMIT ? OFFSET ?`,
            [limit, offset]
        );

        return successResponse(
            res,
            "Education records retrieved successfully.",
            {
                education: records,
                pagination: paginationMetadata(
                    countRows[0].total,
                    page,
                    limit
                )
            }
        );

    } catch (error) {
        console.error(
            "Get public education error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to retrieve education records."
        );
    }
};

// ======================================================
// PUBLIC: GET ONE EDUCATION RECORD
// GET /api/education/:id
// ======================================================

exports.getPublicEducationById = async (req, res) => {
    try {
        const educationId = Number(req.params.id);

        if (!Number.isInteger(educationId) || educationId <= 0) {
            return errorResponse(
                res,
                "Invalid education ID.",
                400
            );
        }

        const [records] = await pool.query(
            `SELECT
                id,
                institution,
                qualification,
                field_of_study,
                location,
                start_date,
                end_date,
                grade,
                description,
                certificate_file,
                display_order
             FROM education
             WHERE id = ?
             AND is_published = TRUE
             LIMIT 1`,
            [educationId]
        );

        if (records.length === 0) {
            return errorResponse(
                res,
                "Education record not found.",
                404
            );
        }

        return successResponse(
            res,
            "Education record retrieved successfully.",
            records[0]
        );

    } catch (error) {
        console.error(
            "Get education record error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to retrieve education record."
        );
    }
};

// ======================================================
// ADMIN: GET ALL EDUCATION RECORDS
// GET /api/education/admin/all
// ======================================================

exports.getAdminEducation = async (req, res) => {
    try {
        const { page, limit, offset } = getPagination(
            req.query.page,
            req.query.limit
        );

        const conditions = [];
        const params = [];

        if (req.query.visibility === "published") {
            conditions.push("is_published = TRUE");
        } else if (req.query.visibility === "private") {
            conditions.push("is_published = FALSE");
        }

        if (req.query.search) {
            const search = `%${cleanText(req.query.search)}%`;

            conditions.push(
                `(institution LIKE ?
                OR qualification LIKE ?
                OR field_of_study LIKE ?
                OR location LIKE ?)`
            );

            params.push(search, search, search, search);
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const [countRows] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM education
             ${whereClause}`,
            params
        );

        const [records] = await pool.query(
            `SELECT *
             FROM education
             ${whereClause}
             ORDER BY display_order ASC, created_at DESC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        return successResponse(
            res,
            "Admin education records retrieved successfully.",
            {
                education: records,
                pagination: paginationMetadata(
                    countRows[0].total,
                    page,
                    limit
                )
            }
        );

    } catch (error) {
        console.error(
            "Get admin education error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to retrieve admin education records."
        );
    }
};

// ======================================================
// ADMIN: CREATE EDUCATION RECORD
// POST /api/education
// ======================================================

exports.createEducation = async (req, res) => {
    try {
        const data = req.body;

        const institution = cleanText(data.institution);
        const qualification = cleanText(data.qualification);

        if (!institution || !qualification) {
            return errorResponse(
                res,
                "Institution and qualification are required.",
                400
            );
        }

        if (
            !isValidDate(data.start_date) ||
            !isValidDate(data.end_date)
        ) {
            return errorResponse(
                res,
                "Dates must use the YYYY-MM-DD format.",
                400
            );
        }

        if (
            data.start_date &&
            data.end_date &&
            data.start_date > data.end_date
        ) {
            return errorResponse(
                res,
                "End date cannot be earlier than start date.",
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

        const [result] = await pool.query(
            `INSERT INTO education (
                institution,
                qualification,
                field_of_study,
                location,
                start_date,
                end_date,
                grade,
                description,
                certificate_file,
                display_order,
                is_published
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                institution,
                qualification,
                cleanText(data.field_of_study),
                cleanText(data.location),
                data.start_date || null,
                data.end_date || null,
                cleanText(data.grade),
                cleanText(data.description),
                cleanText(data.certificate_file),
                displayOrder,
                data.is_published === undefined
                    ? true
                    : normalizeBoolean(data.is_published)
            ]
        );

        return successResponse(
            res,
            "Education record created successfully.",
            {
                id: result.insertId
            },
            201
        );

    } catch (error) {
        console.error(
            "Create education error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to create education record."
        );
    }
};

// ======================================================
// ADMIN: UPDATE EDUCATION RECORD
// PUT /api/education/:id
// ======================================================

exports.updateEducation = async (req, res) => {
    try {
        const educationId = Number(req.params.id);

        if (!Number.isInteger(educationId) || educationId <= 0) {
            return errorResponse(
                res,
                "Invalid education ID.",
                400
            );
        }

        const [existing] = await pool.query(
            "SELECT * FROM education WHERE id = ? LIMIT 1",
            [educationId]
        );

        if (existing.length === 0) {
            return errorResponse(
                res,
                "Education record not found.",
                404
            );
        }

        const allowedFields = [
            "institution",
            "qualification",
            "field_of_study",
            "location",
            "start_date",
            "end_date",
            "grade",
            "description",
            "certificate_file",
            "display_order",
            "is_published"
        ];

        const updates = {};

        for (const field of allowedFields) {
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

        const institution =
            updates.institution !== undefined
                ? cleanText(updates.institution)
                : existing[0].institution;

        const qualification =
            updates.qualification !== undefined
                ? cleanText(updates.qualification)
                : existing[0].qualification;

        if (!institution || !qualification) {
            return errorResponse(
                res,
                "Institution and qualification cannot be empty.",
                400
            );
        }

        const startDate =
            updates.start_date !== undefined
                ? updates.start_date
                : existing[0].start_date;

        const endDate =
            updates.end_date !== undefined
                ? updates.end_date
                : existing[0].end_date;

        if (
            !isValidDate(startDate) ||
            !isValidDate(endDate)
        ) {
            return errorResponse(
                res,
                "Dates must use the YYYY-MM-DD format.",
                400
            );
        }

        if (startDate && endDate && startDate > endDate) {
            return errorResponse(
                res,
                "End date cannot be earlier than start date.",
                400
            );
        }

        if (updates.institution !== undefined) {
            updates.institution = institution;
        }

        if (updates.qualification !== undefined) {
            updates.qualification = qualification;
        }

        for (const field of [
            "field_of_study",
            "location",
            "grade",
            "description",
            "certificate_file"
        ]) {
            if (updates[field] !== undefined) {
                updates[field] = cleanText(updates[field]);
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
                    true, false, 1, 0,
                    "1", "0", "true", "false"
                ].includes(value)
            ) {
                return errorResponse(
                    res,
                    "Invalid publication status.",
                    400
                );
            }

            updates.is_published = normalizeBoolean(value);
        }

        const fields = Object.keys(updates);

        const setClause = fields
            .map(field => `\`${field}\` = ?`)
            .join(", ");

        const values = fields.map(field => updates[field]);

        await pool.query(
            `UPDATE education
             SET ${setClause}
             WHERE id = ?`,
            [...values, educationId]
        );

        return successResponse(
            res,
            "Education record updated successfully."
        );

    } catch (error) {
        console.error(
            "Update education error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to update education record."
        );
    }
};

// ======================================================
// ADMIN: CHANGE EDUCATION VISIBILITY
// PATCH /api/education/:id/visibility
// ======================================================

exports.updateEducationVisibility = async (req, res) => {
    try {
        const educationId = Number(req.params.id);

        if (!Number.isInteger(educationId) || educationId <= 0) {
            return errorResponse(
                res,
                "Invalid education ID.",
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
            `UPDATE education
             SET is_published = ?
             WHERE id = ?`,
            [req.body.is_published, educationId]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Education record not found.",
                404
            );
        }

        return successResponse(
            res,
            req.body.is_published
                ? "Education record published successfully."
                : "Education record made private successfully."
        );

    } catch (error) {
        console.error(
            "Update education visibility error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to update education visibility."
        );
    }
};

// ======================================================
// ADMIN: DELETE EDUCATION RECORD
// DELETE /api/education/:id
// ======================================================

exports.deleteEducation = async (req, res) => {
    try {
        const educationId = Number(req.params.id);

        if (!Number.isInteger(educationId) || educationId <= 0) {
            return errorResponse(
                res,
                "Invalid education ID.",
                400
            );
        }

        const [result] = await pool.query(
            "DELETE FROM education WHERE id = ?",
            [educationId]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Education record not found.",
                404
            );
        }

        return successResponse(
            res,
            "Education record deleted successfully."
        );

    } catch (error) {
        console.error(
            "Delete education error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to delete education record."
        );
    }
};
