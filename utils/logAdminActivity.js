const { pool } = require("../config/database");

async function logAdminActivity(
  adminId,
  action,
  entityType = null,
  entityId = null,
  details = null
) {
  try {
    const safeDetails =
      details === null
        ? null
        : typeof details === "string"
          ? details.slice(0, 5000)
          : JSON.stringify(details).slice(0, 5000);

    await pool.execute(
      `INSERT INTO admin_activity_logs
       (admin_id, action, entity_type, entity_id, details)
       VALUES (?, ?, ?, ?, ?)`,
      [
        adminId || null,
        String(action).slice(0, 180),
        entityType ? String(entityType).slice(0, 100) : null,
        entityId || null,
        safeDetails
      ]
    );
  } catch (error) {
    // Logging failure must not interrupt the main application action.
    console.error("Admin activity logging failed:", error.message);
  }
}

module.exports = logAdminActivity;