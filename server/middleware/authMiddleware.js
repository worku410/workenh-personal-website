
const jwt = require("jsonwebtoken");
const { pool } = require("../config/database");

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required."
      });
    }

    const token = authHeader.split(" ")[1];

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: "workenh-personal-website"
    });

    const [admins] = await pool.execute(
      `SELECT id, full_name, username, email, role, status
       FROM admin_users
       WHERE id = ?
       LIMIT 1`,
      [decoded.id]
    );

    if (!admins.length || admins[0].status !== "active") {
      return res.status(401).json({
        success: false,
        message: "Administrator account is unavailable."
      });
    }

    req.admin = admins[0];
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token."
    });
  }
};

const requireAdmin = (req, res, next) => {
  if (!req.admin || !["admin", "super_admin"].includes(req.admin.role)) {
    return res.status(403).json({
      success: false,
      message: "Administrator permission required."
    });
  }

  next();
};

const requireSuperAdmin = (req, res, next) => {
  if (!req.admin || req.admin.role !== "super_admin") {
    return res.status(403).json({
      success: false,
      message: "Super Admin permission required."
    });
  }

  next();
};

module.exports = {
  authenticateToken,
  requireAdmin,
  requireSuperAdmin
};
