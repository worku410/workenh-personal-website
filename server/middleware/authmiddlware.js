
/**
 * ============================================================
 * WORKENH PERSONAL WEBSITE
 * Authentication & Authorization Middleware
 * Version 1.0
 * ============================================================
 */

const jwt = require("jsonwebtoken");
const { pool } = require("../config/database");

// ------------------------------------------------------------
// 1. VERIFY AUTHENTICATION TOKEN
// ------------------------------------------------------------

async function authenticateToken(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is missing from environment variables.");

            return res.status(500).json({
                success: false,
                message: "Authentication service is not configured."
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const [admins] = await pool.execute(
            `SELECT id, full_name, username, email, role, status
             FROM admin_users
             WHERE id = ?
             LIMIT 1`,
            [decoded.id]
        );

        if (admins.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Administrator account not found."
            });
        }

        const admin = admins[0];

        if (admin.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your administrator account is not active."
            });
        }

        req.admin = admin;

        next();

    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Your session is invalid or expired. Please log in again."
            });
        }

        console.error("Authentication error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Authentication verification failed."
        });
    }
}

// ------------------------------------------------------------
// 2. REQUIRE ADMIN ROLE
// ------------------------------------------------------------

function requireAdmin(req, res, next) {
    if (!req.admin) {
        return res.status(401).json({
            success: false,
            message: "Administrator authentication required."
        });
    }

    if (!["admin", "super_admin"].includes(req.admin.role)) {
        return res.status(403).json({
            success: false,
            message: "You do not have permission to access this resource."
        });
    }

    next();
}

// ------------------------------------------------------------
// 3. REQUIRE SUPER ADMIN ROLE
// ------------------------------------------------------------

function requireSuperAdmin(req, res, next) {
    if (!req.admin) {
        return res.status(401).json({
            success: false,
            message: "Administrator authentication required."
        });
    }

    if (req.admin.role !== "super_admin") {
        return res.status(403).json({
            success: false,
            message: "Super administrator permission required."
        });
    }

    next();
}

// ------------------------------------------------------------
// 4. EXPORT MIDDLEWARE
// ------------------------------------------------------------

module.exports = {
    authenticateToken,
    requireAdmin,
    requireSuperAdmin
};
