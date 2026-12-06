
const { pool } = require("../config/database");

const {
    successResponse,
    errorResponse,
    cleanText,
    getPagination,
    paginationMetadata,
    isPositiveInteger
} = require("../utils/helpers");

function validDate(value) {
    if (!value) return true;

    if (value instanceof Date) {
        value = normalizeDate(value);
    }

    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
}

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

function toBoolean(value) {
    return value === true || value === 1 || value === "1";
}

function createRecordController(config) {
    const {
        table,
        titleField,
        fields,
        dateFields = [],
        searchFields = [],
        sortField,
        validateRecord = () => null
    } = config;

    function formatRecord(record) {
        const formatted = { ...record };

        for (const field of dateFields) {
            formatted[field] = normalizeDate(formatted[field]);
        }

        if (Object.prototype.hasOwnProperty.call(formatted, "is_published")) {
            formatted.is_published = toBoolean(formatted.is_published);
        }

        return formatted;
    }

    async function validateInput(data, existing = {}) {
       const merged = { ...existing, ...data };

for (const field of dateFields) {
    merged[field] = normalizeDate(merged[field]);
}

        if (!merged[titleField] || !cleanText(merged[titleField])) {
            return `${titleField} is required`;
        }

        for (const field of dateFields) {
            if (merged[field] && !validDate(merged[field])) {
                return `${field} must use a valid YYYY-MM-DD date`;
            }
        }

        if (
            merged.display_order !== undefined &&
            merged.display_order !== null &&
            (!Number.isInteger(Number(merged.display_order)) ||
                Number(merged.display_order) < 0)
        ) {
            return "Display order must be a non-negative integer";
        }

        for (const field of ["image", "certificate_image", "certificate_file"]) {
            if (merged[field] && String(merged[field]).length > 500) {
                return `${field} cannot exceed 500 characters`;
            }
        }

        return validateRecord(merged);
    }

    return {
        async getPublic(req, res) {
            try {
                const { page, limit, offset } = getPagination(
                    req.query.page,
                    req.query.limit
                );

                const [countRows] = await pool.query(
                    `SELECT COUNT(*) AS total FROM ${table} WHERE is_published = 1`
                );

                const [rows] = await pool.query(
                    `SELECT * FROM ${table}
                     WHERE is_published = 1
                     ORDER BY ${sortField} DESC, display_order ASC, id DESC
                     LIMIT ? OFFSET ?`,
                    [limit, offset]
                );

                return successResponse(res, "Records retrieved successfully", {
                    records: rows.map(formatRecord),
                    pagination: paginationMetadata(
                        Number(countRows[0].total),
                        page,
                        limit
                    )
                });
            } catch (error) {
                console.error(`Public ${table} error:`, error);
                return errorResponse(res, "Unable to retrieve records");
            }
        },

        async getPublicById(req, res) {
            try {
                const { id } = req.params;

                if (!isPositiveInteger(id)) {
                    return errorResponse(res, "Invalid record ID", 400);
                }

                const [rows] = await pool.query(
                    `SELECT * FROM ${table}
                     WHERE id = ? AND is_published = 1 LIMIT 1`,
                    [id]
                );

                if (!rows.length) {
                    return errorResponse(res, "Record not found", 404);
                }

                return successResponse(
                    res,
                    "Record retrieved successfully",
                    formatRecord(rows[0])
                );
            } catch (error) {
                console.error(`Get ${table} record error:`, error);
                return errorResponse(res, "Unable to retrieve record");
            }
        },

        async getAdmin(req, res) {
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
                    where += " AND (" +
                        searchFields.map(field => `${field} LIKE ?`).join(" OR ") +
                        ")";
                    searchFields.forEach(() => params.push(`%${search}%`));
                }

                if (status === "published") where += " AND is_published = 1";
                if (status === "unpublished") where += " AND is_published = 0";

                const [countRows] = await pool.query(
                    `SELECT COUNT(*) AS total FROM ${table} ${where}`,
                    params
                );

                const [rows] = await pool.query(
                    `SELECT * FROM ${table} ${where}
                     ORDER BY ${sortField} DESC, display_order ASC, id DESC
                     LIMIT ? OFFSET ?`,
                    [...params, limit, offset]
                );

                const [stats] = await pool.query(
                    `SELECT
                        COUNT(*) AS total,
                        SUM(is_published = 1) AS published,
                        SUM(is_published = 0) AS unpublished
                     FROM ${table}`
                );

                return successResponse(res, "Admin records retrieved successfully", {
                    records: rows.map(formatRecord),
                    statistics: {
                        total: Number(stats[0].total || 0),
                        published: Number(stats[0].published || 0),
                        unpublished: Number(stats[0].unpublished || 0)
                    },
                    pagination: paginationMetadata(
                        Number(countRows[0].total),
                        page,
                        limit
                    )
                });
            } catch (error) {
                console.error(`Admin ${table} error:`, error);
                return errorResponse(res, "Unable to retrieve admin records");
            }
        },

        async create(req, res) {
            try {
                const data = req.body || {};
                const validationError = await validateInput(data);

                if (validationError) {
                    return errorResponse(res, validationError, 400);
                }

                const values = fields.map(field => {
                    if (field === "display_order") {
                        return data[field] === undefined ? 0 : Number(data[field]);
                    }

                    if (field === "is_published") {
                        return data[field] === undefined
                            ? 1
                            : Number(toBoolean(data[field]));
                    }

                    if (dateFields.includes(field)) {
                        return data[field] || null;
                    }

                    return data[field] === undefined || data[field] === ""
                        ? null
                        : typeof data[field] === "string"
                            ? cleanText(data[field])
                            : data[field];
                });

                const placeholders = fields.map(() => "?").join(", ");

                const [result] = await pool.query(
                    `INSERT INTO ${table} (${fields.join(", ")})
                     VALUES (${placeholders})`,
                    values
                );

                const [rows] = await pool.query(
                    `SELECT * FROM ${table} WHERE id = ?`,
                    [result.insertId]
                );

                return successResponse(
                    res,
                    "Record created successfully",
                    formatRecord(rows[0]),
                    201
                );
            } catch (error) {
                console.error(`Create ${table} error:`, error);
                return errorResponse(res, "Unable to create record");
            }
        },

        async update(req, res) {
            try {
                const { id } = req.params;

                if (!isPositiveInteger(id)) {
                    return errorResponse(res, "Invalid record ID", 400);
                }

                const [rows] = await pool.query(
                    `SELECT * FROM ${table} WHERE id = ? LIMIT 1`,
                    [id]
                );

                if (!rows.length) {
                    return errorResponse(res, "Record not found", 404);
                }

                const existing = rows[0];
                const data = req.body || {};
                const validationError = await validateInput(data, existing);

                if (validationError) {
                    return errorResponse(res, validationError, 400);
                }

                const updates = [];
                const values = [];

                for (const field of fields) {
                    if (!Object.prototype.hasOwnProperty.call(data, field)) {
                        continue;
                    }

                    let value = data[field];

                    if (field === "display_order") {
                        value = Number(value);
                    } else if (field === "is_published") {
                        if (![true, false, 0, 1, "0", "1"].includes(value)) {
                            return errorResponse(res, "Invalid publication status", 400);
                        }
                        value = Number(toBoolean(value));
                    } else if (dateFields.includes(field)) {
                        value = value || null;
                    } else if (typeof value === "string") {
                        value = cleanText(value) || null;
                    }

                    updates.push(`${field} = ?`);
                    values.push(value);
                }

                if (!updates.length) {
                    return errorResponse(res, "No fields provided for update", 400);
                }

                await pool.query(
                    `UPDATE ${table} SET ${updates.join(", ")} WHERE id = ?`,
                    [...values, id]
                );

                const [updated] = await pool.query(
                    `SELECT * FROM ${table} WHERE id = ?`,
                    [id]
                );

                return successResponse(
                    res,
                    "Record updated successfully",
                    formatRecord(updated[0])
                );
            } catch (error) {
                console.error(`Update ${table} error:`, error);
                return errorResponse(res, "Unable to update record");
            }
        },

        async updateVisibility(req, res) {
            try {
                const { id } = req.params;
                const { is_published } = req.body || {};

                if (!isPositiveInteger(id)) {
                    return errorResponse(res, "Invalid record ID", 400);
                }

                if (![true, false, 0, 1, "0", "1"].includes(is_published)) {
                    return errorResponse(res, "Invalid publication status", 400);
                }

                const [rows] = await pool.query(
                    `SELECT id FROM ${table} WHERE id = ?`,
                    [id]
                );

                if (!rows.length) {
                    return errorResponse(res, "Record not found", 404);
                }

                const published = Number(toBoolean(is_published));

                await pool.query(
                    `UPDATE ${table} SET is_published = ? WHERE id = ?`,
                    [published, id]
                );

                return successResponse(res, "Publication status updated", {
                    id: Number(id),
                    is_published: Boolean(published)
                });
            } catch (error) {
                console.error(`Visibility ${table} error:`, error);
                return errorResponse(res, "Unable to update publication status");
            }
        },

        async remove(req, res) {
            try {
                const { id } = req.params;

                if (!isPositiveInteger(id)) {
                    return errorResponse(res, "Invalid record ID", 400);
                }

                const [result] = await pool.query(
                    `DELETE FROM ${table} WHERE id = ?`,
                    [id]
                );

                if (!result.affectedRows) {
                    return errorResponse(res, "Record not found", 404);
                }

                return successResponse(res, "Record deleted successfully", {
                    id: Number(id)
                });
            } catch (error) {
                console.error(`Delete ${table} error:`, error);
                return errorResponse(res, "Unable to delete record");
            }
        }
    };
}

module.exports = createRecordController;
