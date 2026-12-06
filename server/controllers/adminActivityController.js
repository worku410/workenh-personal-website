const { pool } = require("../config/database");
const {
  successResponse,
  errorResponse,
  getPagination,
  paginationMetadata
} = require("../utils/helpers");

exports.getActivityLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20, action, entity_type, admin_id } = req.query;

    const pagination = getPagination(page, limit);
    const conditions = [];
    const values = [];

    if (action) {
      conditions.push("l.action LIKE ?");
      values.push(`%${String(action).slice(0, 180)}%`);
    }

    if (entity_type) {
      conditions.push("l.entity_type = ?");
      values.push(String(entity_type).slice(0, 100));
    }

    if (admin_id && /^\d+$/.test(String(admin_id))) {
      conditions.push("l.admin_id = ?");
      values.push(Number(admin_id));
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM admin_activity_logs l
       ${whereClause}`,
      values
    );

    const total = Number(countRows[0].total);

    const [logs] = await pool.execute(
      `SELECT
         l.id,
         l.admin_id,
         au.full_name AS admin_name,
         au.username,
         l.action,
         l.entity_type,
         l.entity_id,
         l.details,
         l.created_at
       FROM admin_activity_logs l
       LEFT JOIN admin_users au ON au.id = l.admin_id
       ${whereClause}
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT ? OFFSET ?`,
      [...values, pagination.limit, pagination.offset]
    );

    return successResponse(res, "Activity logs retrieved successfully.", {
      logs,
      pagination: paginationMetadata(
        total,
        pagination.page,
        pagination.limit
      )
    });
  } catch (error) {
    console.error("Get activity logs error:", error);
    return errorResponse(res, "Unable to retrieve activity logs.");
  }
};