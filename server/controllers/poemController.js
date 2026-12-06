
const { pool } = require("../config/database");

const {
    successResponse,
    errorResponse,
    cleanText,
    getPagination,
    paginationMetadata,
    isPositiveInteger
} = require("../utils/helpers");

const ALLOWED_FIELDS = [
    "title",
    "language",
    "content",
    "translation",
    "cover_image",
    "status",
    "display_order"
];

const formatPoem = (row) => ({
    ...row,
    display_order: Number(row.display_order || 0)
});

function validatePoem(data, existing = {}) {
    const merged = { ...existing, ...data };

    if (
        !merged.title ||
        typeof merged.title !== "string" ||
        !cleanText(merged.title) ||
        merged.title.length > 200
    ) {
        return "A valid poem title is required (maximum 200 characters)";
    }

    if (
        !merged.content ||
        typeof merged.content !== "string" ||
        !merged.content.trim()
    ) {
        return "Poem content is required";
    }

   if (
    merged.language !== undefined &&
    merged.language !== null &&
    (
        typeof merged.language !== "string" ||
        !merged.language.trim() ||
        merged.language.length > 80
    )
) {
    return "Language must contain 1–80 characters";
}

  if (
    merged.status !== undefined &&
    merged.status !== null &&
    !["draft", "published"].includes(merged.status)
) {
    return "Status must be draft or published";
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
        merged.cover_image &&
        String(merged.cover_image).length > 500
    ) {
        return "Cover image path cannot exceed 500 characters";
    }

    return null;
}

exports.getPublicPoems = async (req, res) => {
    try {
        const { page, limit, offset } = getPagination(
            req.query.page,
            req.query.limit
        );

        const [count] = await pool.query(
            "SELECT COUNT(*) AS total FROM poems WHERE status = 'published'"
        );

        const [rows] = await pool.query(
            `SELECT id, title, language, content, translation,
                    cover_image, display_order, created_at
             FROM poems
             WHERE status = 'published'
             ORDER BY display_order ASC, created_at DESC
             LIMIT ? OFFSET ?`,
            [limit, offset]
        );

        return successResponse(res, "Poems retrieved successfully", {
            poems: rows.map(formatPoem),
            pagination: paginationMetadata(
                Number(count[0].total),
                page,
                limit
            )
        });
    } catch (error) {
        console.error("Public poems error:", error);
        return errorResponse(res, "Unable to retrieve poems");
    }
};

exports.getPublicPoem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInteger(id)) {
            return errorResponse(res, "Invalid poem ID", 400);
        }

        const [rows] = await pool.query(
            `SELECT id, title, language, content, translation,
                    cover_image, display_order, created_at
             FROM poems
             WHERE id = ? AND status = 'published'
             LIMIT 1`,
            [id]
        );

        if (!rows.length) {
            return errorResponse(res, "Poem not found", 404);
        }

        return successResponse(
            res,
            "Poem retrieved successfully",
            formatPoem(rows[0])
        );
    } catch (error) {
        console.error("Get public poem error:", error);
        return errorResponse(res, "Unable to retrieve poem");
    }
};

exports.getAdminPoems = async (req, res) => {
    try {
        const { page, limit, offset } = getPagination(
            req.query.page,
            req.query.limit
        );

        const search = cleanText(req.query.search || "");
        const status = req.query.status;

        let where = "WHERE 1 = 1";
        const params = [];

        if (search) {
            where += ` AND (
                title LIKE ?
                OR content LIKE ?
                OR language LIKE ?
                OR translation LIKE ?
            )`;

            params.push(
                `%${search}%`,
                `%${search}%`,
                `%${search}%`,
                `%${search}%`
            );
        }

        if (["draft", "published"].includes(status)) {
            where += " AND status = ?";
            params.push(status);
        }

        const [count] = await pool.query(
            `SELECT COUNT(*) AS total FROM poems ${where}`,
            params
        );

        const [rows] = await pool.query(
            `SELECT * FROM poems
             ${where}
             ORDER BY display_order ASC, created_at DESC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        const [stats] = await pool.query(
            `SELECT
                COUNT(*) AS total,
                SUM(status = 'published') AS published,
                SUM(status = 'draft') AS drafts
             FROM poems`
        );

        return successResponse(res, "Admin poems retrieved successfully", {
            poems: rows.map(formatPoem),
            statistics: {
                total: Number(stats[0].total || 0),
                published: Number(stats[0].published || 0),
                drafts: Number(stats[0].drafts || 0)
            },
            pagination: paginationMetadata(
                Number(count[0].total),
                page,
                limit
            )
        });
    } catch (error) {
        console.error("Admin poems error:", error);
        return errorResponse(res, "Unable to retrieve admin poems");
    }
};

exports.createPoem = async (req, res) => {
    try {
        const data = req.body || {};
        const validationError = validatePoem(data);

        if (validationError) {
            return errorResponse(res, validationError, 400);
        }

        const [result] = await pool.query(
            `INSERT INTO poems (
                title, language, content, translation,
                cover_image, status, display_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                cleanText(data.title),
                data.language ? cleanText(data.language) : "Amharic",
                data.content,
                data.translation || null,
                data.cover_image || null,
                data.status || "draft",
                Number(data.display_order || 0)
            ]
        );

        const [rows] = await pool.query(
            "SELECT * FROM poems WHERE id = ?",
            [result.insertId]
        );

        return successResponse(
            res,
            "Poem created successfully",
            formatPoem(rows[0]),
            201
        );
    } catch (error) {
        console.error("Create poem error:", error);
        return errorResponse(res, "Unable to create poem");
    }
};

exports.updatePoem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInteger(id)) {
            return errorResponse(res, "Invalid poem ID", 400);
        }

        const [existingRows] = await pool.query(
            "SELECT * FROM poems WHERE id = ? LIMIT 1",
            [id]
        );

        if (!existingRows.length) {
            return errorResponse(res, "Poem not found", 404);
        }

        const data = req.body || {};
        const validationError = validatePoem(data, existingRows[0]);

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

if (field === "title" || field === "language") {
    value = cleanText(value);
}

            if (field === "display_order") {
                value = Number(value);
            }

            if (["translation", "cover_image"].includes(field)) {
                value = value || null;
            }

            if (field === "content" && !String(value).trim()) {
                return errorResponse(res, "Poem content cannot be empty", 400);
            }

            updates.push(`${field} = ?`);
            values.push(value);
        }

        if (!updates.length) {
            return errorResponse(res, "No update fields provided", 400);
        }

        await pool.query(
            `UPDATE poems SET ${updates.join(", ")} WHERE id = ?`,
            [...values, id]
        );

        const [updated] = await pool.query(
            "SELECT * FROM poems WHERE id = ?",
            [id]
        );

        return successResponse(
            res,
            "Poem updated successfully",
            formatPoem(updated[0])
        );
    } catch (error) {
        console.error("Update poem error:", error);
        return errorResponse(res, "Unable to update poem");
    }
};

exports.updatePoemStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body || {};

        if (!isPositiveInteger(id)) {
            return errorResponse(res, "Invalid poem ID", 400);
        }

        if (!["draft", "published"].includes(status)) {
            return errorResponse(res, "Invalid poem status", 400);
        }

        const [result] = await pool.query(
            "UPDATE poems SET status = ? WHERE id = ?",
            [status, id]
        );

        if (!result.affectedRows) {
            return errorResponse(res, "Poem not found", 404);
        }

        return successResponse(res, "Poem status updated successfully", {
            id: Number(id),
            status
        });
    } catch (error) {
        console.error("Update poem status error:", error);
        return errorResponse(res, "Unable to update poem status");
    }
};

exports.deletePoem = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isPositiveInteger(id)) {
            return errorResponse(res, "Invalid poem ID", 400);
        }

        const [result] = await pool.query(
            "DELETE FROM poems WHERE id = ?",
            [id]
        );

        if (!result.affectedRows) {
            return errorResponse(res, "Poem not found", 404);
        }

        return successResponse(res, "Poem deleted successfully", {
            id: Number(id)
        });
    } catch (error) {
        console.error("Delete poem error:", error);
        return errorResponse(res, "Unable to delete poem");
    }
};
