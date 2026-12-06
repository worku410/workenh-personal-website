
const { pool } = require("../config/database");
const {
    successResponse,
    errorResponse
} = require("../utils/helpers");

// ============================================================
// SKILLS CONTROLLER
// WORKENH PERSONAL WEBSITE
// ============================================================

const ALLOWED_LEVELS = [
    "beginner",
    "intermediate",
    "advanced",
    "expert"
];

const ALLOWED_FIELDS = [
    "skill_name",
    "category",
    "proficiency_level",
    "description",
    "display_order",
    "is_published"
];

// ------------------------------------------------------------
// HELPER: Validate ID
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
// 1. GET PUBLIC SKILLS
// GET /api/skills
// ============================================================
exports.getPublicSkills = async (req, res) => {
    try {
        const page = Math.max(
            parseInt(req.query.page, 10) || 1,
            1
        );

        const limit = Math.min(
            Math.max(
                parseInt(req.query.limit, 10) || 50,
                1
            ),
            100
        );

        const offset = (page - 1) * limit;

        const category = normalizeText(req.query.category);

        let conditions = ["is_published = 1"];
        let values = [];

        if (category) {
            conditions.push("category = ?");
            values.push(category);
        }

        const whereClause = `WHERE ${conditions.join(" AND ")}`;

        const [skills] = await pool.query(
            `SELECT
                id,
                skill_name,
                category,
                proficiency_level,
                description,
                display_order
             FROM skills
             ${whereClause}
             ORDER BY display_order ASC, skill_name ASC
             LIMIT ? OFFSET ?`,
            [...values, limit, offset]
        );

        const [[countResult]] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM skills
             ${whereClause}`,
            values
        );

        const [[categoryResult]] = await pool.query(
            `SELECT DISTINCT category
             FROM skills
             WHERE is_published = 1
               AND category IS NOT NULL
               AND category <> ''
             ORDER BY category ASC`
        );

        const total = Number(countResult.total);

        return successResponse(
            res,
            "Skills retrieved successfully.",
            {
                skills,
                categories: categoryResult.map(item => item.category),
                pagination: {
                    currentPage: page,
                    limit,
                    totalItems: total,
                    totalPages: Math.ceil(total / limit)
                }
            }
        );

    } catch (error) {
        console.error("Get public skills error:", error);

        return errorResponse(
            res,
            "Unable to retrieve skills."
        );
    }
};

// ============================================================
// 2. GET SINGLE PUBLIC SKILL
// GET /api/skills/:id
// ============================================================
exports.getPublicSkillById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!validId(id)) {
            return errorResponse(
                res,
                "Invalid skill ID.",
                400
            );
        }

        const [rows] = await pool.query(
            `SELECT
                id,
                skill_name,
                category,
                proficiency_level,
                description,
                display_order
             FROM skills
             WHERE id = ?
               AND is_published = 1
             LIMIT 1`,
            [id]
        );

        if (rows.length === 0) {
            return errorResponse(
                res,
                "Skill not found.",
                404
            );
        }

        return successResponse(
            res,
            "Skill retrieved successfully.",
            rows[0]
        );

    } catch (error) {
        console.error("Get public skill error:", error);

        return errorResponse(
            res,
            "Unable to retrieve this skill."
        );
    }
};

// ============================================================
// 3. GET ALL SKILLS FOR ADMIN
// GET /api/skills/admin/all
// ============================================================
exports.getAdminSkills = async (req, res) => {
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
                "(skill_name LIKE ? OR category LIKE ?)"
            );

            const keyword = `%${search}%`;

            values.push(keyword, keyword);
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

        const [skills] = await pool.query(
            `SELECT *
             FROM skills
             ${whereClause}
             ORDER BY display_order ASC, id DESC
             LIMIT ? OFFSET ?`,
            [...values, limit, offset]
        );

        const [[countResult]] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM skills
             ${whereClause}`,
            values
        );

        const [[statistics]] = await pool.query(
            `SELECT
                COUNT(*) AS total_skills,
                SUM(is_published = 1) AS published_skills,
                SUM(is_published = 0) AS unpublished_skills
             FROM skills`
        );

        const total = Number(countResult.total);

        return successResponse(
            res,
            "Admin skills retrieved successfully.",
            {
                skills,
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
        console.error("Get admin skills error:", error);

        return errorResponse(
            res,
            "Unable to retrieve admin skills."
        );
    }
};

// ============================================================
// 4. CREATE SKILL
// POST /api/skills
// ============================================================
exports.createSkill = async (req, res) => {
    try {
        const data = req.body || {};

        const skillName = normalizeText(data.skill_name);

        if (!skillName) {
            return errorResponse(
                res,
                "Skill name is required.",
                400
            );
        }

        if (skillName.length > 150) {
            return errorResponse(
                res,
                "Skill name cannot exceed 150 characters.",
                400
            );
        }

        const category = normalizeText(data.category);

        if (category && category.length > 120) {
            return errorResponse(
                res,
                "Category cannot exceed 120 characters.",
                400
            );
        }

        const proficiencyLevel = data.proficiency_level === undefined
            ? "intermediate"
            : String(data.proficiency_level).trim().toLowerCase();

        if (!ALLOWED_LEVELS.includes(proficiencyLevel)) {
            return errorResponse(
                res,
                "Invalid proficiency level. Choose beginner, intermediate, advanced, or expert.",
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

        const description = normalizeText(data.description);

        const [result] = await pool.query(
            `INSERT INTO skills (
                skill_name,
                category,
                proficiency_level,
                description,
                display_order,
                is_published
            ) VALUES (?, ?, ?, ?, ?, ?)`,
            [
                skillName,
                category,
                proficiencyLevel,
                description,
                displayOrder,
                isPublished
            ]
        );

        const [rows] = await pool.query(
            "SELECT * FROM skills WHERE id = ?",
            [result.insertId]
        );

        return successResponse(
            res,
            "Skill created successfully.",
            rows[0],
            201
        );

    } catch (error) {
        console.error("Create skill error:", error);

        return errorResponse(
            res,
            "Unable to create skill."
        );
    }
};

// ============================================================
// 5. UPDATE SKILL
// PUT /api/skills/:id
// ============================================================
exports.updateSkill = async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body || {};

        if (!validId(id)) {
            return errorResponse(
                res,
                "Invalid skill ID.",
                400
            );
        }

        const [existingRows] = await pool.query(
            "SELECT * FROM skills WHERE id = ? LIMIT 1",
            [id]
        );

        if (existingRows.length === 0) {
            return errorResponse(
                res,
                "Skill not found.",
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

        const skillName = normalizeText(
            updates.skill_name !== undefined
                ? updates.skill_name
                : existing.skill_name
        );

        if (!skillName || skillName.length > 150) {
            return errorResponse(
                res,
                "A valid skill name of up to 150 characters is required.",
                400
            );
        }

        const category = normalizeText(
            updates.category !== undefined
                ? updates.category
                : existing.category
        );

        if (category && category.length > 120) {
            return errorResponse(
                res,
                "Category cannot exceed 120 characters.",
                400
            );
        }

        const proficiencyLevel = updates.proficiency_level !== undefined
            ? String(updates.proficiency_level).trim().toLowerCase()
            : existing.proficiency_level;

        if (!ALLOWED_LEVELS.includes(proficiencyLevel)) {
            return errorResponse(
                res,
                "Invalid proficiency level.",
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

        const isPublished = updates.is_published !== undefined
            ? toBoolean(updates.is_published) ? 1 : 0
            : Number(existing.is_published) ? 1 : 0;

        const description = normalizeText(
            updates.description !== undefined
                ? updates.description
                : existing.description
        );

        await pool.query(
            `UPDATE skills SET
                skill_name = ?,
                category = ?,
                proficiency_level = ?,
                description = ?,
                display_order = ?,
                is_published = ?
             WHERE id = ?`,
            [
                skillName,
                category,
                proficiencyLevel,
                description,
                displayOrder,
                isPublished,
                id
            ]
        );

        const [updatedRows] = await pool.query(
            "SELECT * FROM skills WHERE id = ?",
            [id]
        );

        return successResponse(
            res,
            "Skill updated successfully.",
            updatedRows[0]
        );

    } catch (error) {
        console.error("Update skill error:", error);

        return errorResponse(
            res,
            "Unable to update skill."
        );
    }
};

// ============================================================
// 6. UPDATE SKILL VISIBILITY
// PATCH /api/skills/:id/visibility
// ============================================================
exports.updateSkillVisibility = async (req, res) => {
    try {
        const { id } = req.params;
        const { is_published } = req.body || {};

        if (!validId(id)) {
            return errorResponse(
                res,
                "Invalid skill ID.",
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
            `UPDATE skills
             SET is_published = ?
             WHERE id = ?`,
            [published, id]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Skill not found.",
                404
            );
        }

        const [rows] = await pool.query(
            "SELECT * FROM skills WHERE id = ?",
            [id]
        );

        return successResponse(
            res,
            "Skill visibility updated successfully.",
            rows[0]
        );

    } catch (error) {
        console.error("Update skill visibility error:", error);

        return errorResponse(
            res,
            "Unable to update skill visibility."
        );
    }
};

// ============================================================
// 7. DELETE SKILL
// DELETE /api/skills/:id
// ============================================================
exports.deleteSkill = async (req, res) => {
    try {
        const { id } = req.params;

        if (!validId(id)) {
            return errorResponse(
                res,
                "Invalid skill ID.",
                400
            );
        }

        const [result] = await pool.query(
            "DELETE FROM skills WHERE id = ?",
            [id]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Skill not found.",
                404
            );
        }

        return successResponse(
            res,
            "Skill deleted successfully.",
            {
                id: Number(id)
            }
        );

    } catch (error) {
        console.error("Delete skill error:", error);

        return errorResponse(
            res,
            "Unable to delete skill."
        );
    }
};
