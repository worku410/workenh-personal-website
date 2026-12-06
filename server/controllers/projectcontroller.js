
const { pool } = require("../config/database");
const {
    successResponse,
    errorResponse,
    cleanText,
    getPagination,
    paginationMetadata
} = require("../utils/helpers");

const ALLOWED_STATUSES = ["draft", "published", "archived"];

const ALLOWED_FIELDS = [
    "project_title",
    "category",
    "short_description",
    "full_description",
    "technologies",
    "project_image",
    "project_url",
    "github_url",
    "completion_date",
    "featured",
    "status",
    "display_order"
];

function normalizeTechnologies(value) {
    if (Array.isArray(value)) {
        return value.map(item => cleanText(item)).filter(Boolean).join(", ");
    }

    return typeof value === "string" ? cleanText(value) : "";
}

function normalizeBoolean(value) {
    return value === true || value === 1 || value === "1" || value === "true";
}

function validateProjectData(data, creating = false) {
    const errors = [];

    if (creating && !cleanText(data.project_title)) {
        errors.push("Project title is required.");
    }

    if (
        data.status !== undefined &&
        !ALLOWED_STATUSES.includes(data.status)
    ) {
        errors.push("Invalid project status.");
    }

    if (
        data.completion_date &&
        !/^\d{4}-\d{2}-\d{2}$/.test(String(data.completion_date))
    ) {
        errors.push("Completion date must use YYYY-MM-DD format.");
    }

    if (
        data.project_url &&
        !/^https?:\/\//i.test(String(data.project_url))
    ) {
        errors.push("Project URL must begin with http:// or https://.");
    }

    if (
        data.github_url &&
        !/^https?:\/\//i.test(String(data.github_url))
    ) {
        errors.push("GitHub URL must begin with http:// or https://.");
    }

    return errors;
}

// PUBLIC: Get published projects
exports.getPublicProjects = async (req, res) => {
    try {
        const { page, limit, offset } = getPagination(
            req.query.page,
            req.query.limit
        );

        const conditions = ["status = 'published'"];
        const params = [];

        if (req.query.category) {
            conditions.push("category = ?");
            params.push(cleanText(req.query.category));
        }

        if (req.query.featured === "true") {
            conditions.push("featured = TRUE");
        }

        const whereClause = conditions.join(" AND ");

        const [countRows] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM projects
             WHERE ${whereClause}`,
            params
        );

        const [projects] = await pool.query(
            `SELECT
                id,
                project_title,
                category,
                short_description,
                full_description,
                technologies,
                project_image,
                project_url,
                github_url,
                completion_date,
                featured,
                created_at
             FROM projects
             WHERE ${whereClause}
             ORDER BY featured DESC, display_order ASC, created_at DESC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        return successResponse(res, "Projects retrieved successfully.", {
            projects,
            pagination: paginationMetadata(
                countRows[0].total,
                page,
                limit
            )
        });
    } catch (error) {
        console.error("Get public projects error:", error.message);
        return errorResponse(res, "Unable to retrieve projects.");
    }
};

// PUBLIC: Get one published project
exports.getPublicProjectById = async (req, res) => {
    try {
        const projectId = Number(req.params.id);

        if (!Number.isInteger(projectId) || projectId <= 0) {
            return errorResponse(res, "Invalid project ID.", 400);
        }

        const [projects] = await pool.query(
            `SELECT
                id,
                project_title,
                category,
                short_description,
                full_description,
                technologies,
                project_image,
                project_url,
                github_url,
                completion_date,
                featured,
                created_at
             FROM projects
             WHERE id = ? AND status = 'published'
             LIMIT 1`,
            [projectId]
        );

        if (projects.length === 0) {
            return errorResponse(res, "Project not found.", 404);
        }

        return successResponse(
            res,
            "Project retrieved successfully.",
            projects[0]
        );
    } catch (error) {
        console.error("Get public project error:", error.message);
        return errorResponse(res, "Unable to retrieve project.");
    }
};

// ADMIN: Get all projects
exports.getAdminProjects = async (req, res) => {
    try {
        const { page, limit, offset } = getPagination(
            req.query.page,
            req.query.limit
        );

        const conditions = [];
        const params = [];

        if (req.query.status) {
            if (!ALLOWED_STATUSES.includes(req.query.status)) {
                return errorResponse(res, "Invalid status filter.", 400);
            }

            conditions.push("status = ?");
            params.push(req.query.status);
        }

        if (req.query.search) {
            conditions.push(
                "(project_title LIKE ? OR category LIKE ? OR technologies LIKE ?)"
            );

            const searchTerm = `%${cleanText(req.query.search)}%`;

            params.push(searchTerm, searchTerm, searchTerm);
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const [countRows] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM projects
             ${whereClause}`,
            params
        );

        const [projects] = await pool.query(
            `SELECT *
             FROM projects
             ${whereClause}
             ORDER BY display_order ASC, created_at DESC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        return successResponse(res, "Admin projects retrieved.", {
            projects,
            pagination: paginationMetadata(
                countRows[0].total,
                page,
                limit
            )
        });
    } catch (error) {
        console.error("Get admin projects error:", error.message);
        return errorResponse(res, "Unable to retrieve admin projects.");
    }
};

// ADMIN: Create a project
exports.createProject = async (req, res) => {
    try {
        const data = req.body;

        const errors = validateProjectData(data, true);

        if (errors.length > 0) {
            return errorResponse(
                res,
                "Please correct the project information.",
                400,
                errors
            );
        }

        const project = {
            project_title: cleanText(data.project_title),
            category: cleanText(data.category),
            short_description: cleanText(data.short_description),
            full_description: cleanText(data.full_description),
            technologies: normalizeTechnologies(data.technologies),
            project_image: cleanText(data.project_image),
            project_url: cleanText(data.project_url),
            github_url: cleanText(data.github_url),
            completion_date: data.completion_date || null,
            featured: normalizeBoolean(data.featured),
            status: data.status || "draft",
            display_order: Number.isInteger(Number(data.display_order))
                ? Number(data.display_order)
                : 0
        };

        const [result] = await pool.query(
            `INSERT INTO projects (
                project_title,
                category,
                short_description,
                full_description,
                technologies,
                project_image,
                project_url,
                github_url,
                completion_date,
                featured,
                status,
                display_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                project.project_title,
                project.category,
                project.short_description,
                project.full_description,
                project.technologies,
                project.project_image,
                project.project_url,
                project.github_url,
                project.completion_date,
                project.featured,
                project.status,
                project.display_order
            ]
        );

        return successResponse(
            res,
            "Project created successfully.",
            { id: result.insertId },
            201
        );
    } catch (error) {
        console.error("Create project error:", error.message);
        return errorResponse(res, "Unable to create project.");
    }
};

// ADMIN: Update a project
exports.updateProject = async (req, res) => {
    try {
        const projectId = Number(req.params.id);

        if (!Number.isInteger(projectId) || projectId <= 0) {
            return errorResponse(res, "Invalid project ID.", 400);
        }

        const [existing] = await pool.query(
            "SELECT id FROM projects WHERE id = ? LIMIT 1",
            [projectId]
        );

        if (existing.length === 0) {
            return errorResponse(res, "Project not found.", 404);
        }

        const updates = {};

        for (const field of ALLOWED_FIELDS) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return errorResponse(res, "No valid fields provided.", 400);
        }

        const errors = validateProjectData(updates);

        if (errors.length > 0) {
            return errorResponse(
                res,
                "Please correct the project information.",
                400,
                errors
            );
        }

        if (updates.project_title !== undefined) {
            updates.project_title = cleanText(updates.project_title);

            if (!updates.project_title) {
                return errorResponse(
                    res,
                    "Project title cannot be empty.",
                    400
                );
            }
        }

        if (updates.technologies !== undefined) {
            updates.technologies = normalizeTechnologies(
                updates.technologies
            );
        }

        if (updates.featured !== undefined) {
            updates.featured = normalizeBoolean(updates.featured);
        }

        if (updates.display_order !== undefined) {
            const order = Number(updates.display_order);

            if (!Number.isInteger(order) || order < 0) {
                return errorResponse(
                    res,
                    "Display order must be a non-negative integer.",
                    400
                );
            }

            updates.display_order = order;
        }

        for (const field of [
            "category",
            "short_description",
            "full_description",
            "project_image",
            "project_url",
            "github_url"
        ]) {
            if (updates[field] !== undefined) {
                updates[field] = cleanText(updates[field]);
            }
        }

        if (updates.completion_date === "") {
            updates.completion_date = null;
        }

        const fields = Object.keys(updates);

        const setClause = fields
            .map(field => `\`${field}\` = ?`)
            .join(", ");

        const values = fields.map(field => updates[field]);

        await pool.query(
            `UPDATE projects
             SET ${setClause}
             WHERE id = ?`,
            [...values, projectId]
        );

        return successResponse(res, "Project updated successfully.");
    } catch (error) {
        console.error("Update project error:", error.message);
        return errorResponse(res, "Unable to update project.");
    }
};

// ADMIN: Archive a project instead of permanently deleting it
exports.archiveProject = async (req, res) => {
    try {
        const projectId = Number(req.params.id);

        if (!Number.isInteger(projectId) || projectId <= 0) {
            return errorResponse(res, "Invalid project ID.", 400);
        }

        const [result] = await pool.query(
            `UPDATE projects
             SET status = 'archived', featured = FALSE
             WHERE id = ?`,
            [projectId]
        );

        if (result.affectedRows === 0) {
            return errorResponse(res, "Project not found.", 404);
        }

        return successResponse(res, "Project archived successfully.");
    } catch (error) {
        console.error("Archive project error:", error.message);
        return errorResponse(res, "Unable to archive project.");
    }
};

// ADMIN: Toggle featured status
exports.toggleFeaturedProject = async (req, res) => {
    try {
        const projectId = Number(req.params.id);

        if (!Number.isInteger(projectId) || projectId <= 0) {
            return errorResponse(res, "Invalid project ID.", 400);
        }

        if (typeof req.body.featured !== "boolean") {
            return errorResponse(
                res,
                "Featured must be true or false.",
                400
            );
        }

        const [result] = await pool.query(
            `UPDATE projects
             SET featured = ?
             WHERE id = ?`,
            [req.body.featured, projectId]
        );

        if (result.affectedRows === 0) {
            return errorResponse(res, "Project not found.", 404);
        }

        return successResponse(
            res,
            req.body.featured
                ? "Project marked as featured."
                : "Project removed from featured projects."
        );
    } catch (error) {
        console.error("Toggle featured project error:", error.message);
        return errorResponse(res, "Unable to update featured status.");
    }
};
