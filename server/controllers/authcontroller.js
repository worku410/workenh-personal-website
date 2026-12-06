
/**
 * ============================================================
 * WORKENH PERSONAL WEBSITE
 * Authentication Controller
 * Version 1.0
 * ============================================================
 */

const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const { pool } = require("../config/database");

const {
    successResponse,
    errorResponse,
    cleanText,
    isValidEmail
} = require("../utils/helpers");

// ------------------------------------------------------------
// 1. ADMINISTRATOR LOGIN
// ------------------------------------------------------------

async function login(req, res) {
    try {
        const { username, password } = req.body;

        // Validate required fields
        const loginIdentifier = cleanText(username);

        if (!loginIdentifier || !password) {
            return errorResponse(
                res,
                "Username/email and password are required.",
                400
            );
        }

        // Check JWT configuration
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is missing.");

            return errorResponse(
                res,
                "Authentication service is not configured.",
                500
            );
        }

        // Find administrator by username or email
        const [admins] = await pool.execute(
            `SELECT
                id,
                full_name,
                username,
                email,
                password_hash,
                role,
                status
             FROM admin_users
             WHERE username = ? OR email = ?
             LIMIT 1`,
            [loginIdentifier, loginIdentifier]
        );

        if (admins.length === 0) {
            return errorResponse(
                res,
                "Invalid username/email or password.",
                401
            );
        }

        const admin = admins[0];

        // Check account status
        if (admin.status !== "active") {
            return errorResponse(
                res,
                "This administrator account is not active.",
                403
            );
        }

        // Verify password
        const passwordMatches = await bcrypt.compare(
            password,
            admin.password_hash
        );

        if (!passwordMatches) {
            return errorResponse(
                res,
                "Invalid username/email or password.",
                401
            );
        }

        // Generate authentication token
        const token = jwt.sign(
            {
                id: admin.id
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "2h",
                issuer: "workenh-personal-website"
            }
        );

        // Update last login
        await pool.execute(
            `UPDATE admin_users
             SET last_login = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [admin.id]
        );

        // Remove password information from response
        const adminData = {
            id: admin.id,
            fullName: admin.full_name,
            username: admin.username,
            email: admin.email,
            role: admin.role
        };

        return successResponse(
            res,
            "Administrator login successful.",
            {
                admin: adminData,
                token,
                expiresIn: "2h"
            }
        );

    } catch (error) {
        console.error("Administrator login error:", error);

        return errorResponse(
            res,
            "Unable to complete login. Please try again.",
            500
        );
    }
}

// ------------------------------------------------------------
// 2. GET CURRENT ADMINISTRATOR
// ------------------------------------------------------------

async function getCurrentAdmin(req, res) {
    try {
        if (!req.admin) {
            return errorResponse(
                res,
                "Authentication required.",
                401
            );
        }

        return successResponse(
            res,
            "Administrator information retrieved successfully.",
            {
                admin: {
                    id: req.admin.id,
                    fullName: req.admin.full_name,
                    username: req.admin.username,
                    email: req.admin.email,
                    role: req.admin.role,
                    status: req.admin.status
                }
            }
        );

    } catch (error) {
        console.error("Get administrator error:", error);

        return errorResponse(
            res,
            "Unable to retrieve administrator information.",
            500
        );
    }
}

// ------------------------------------------------------------
// 3. CHANGE ADMINISTRATOR PASSWORD
// ------------------------------------------------------------

async function changePassword(req, res) {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return errorResponse(
                res,
                "Current password and new password are required.",
                400
            );
        }

        if (typeof newPassword !== "string" || newPassword.length < 12) {
            return errorResponse(
                res,
                "Your new password must contain at least 12 characters.",
                400
            );
        }

        const [admins] = await pool.execute(
            `SELECT id, password_hash
             FROM admin_users
             WHERE id = ?
             LIMIT 1`,
            [req.admin.id]
        );

        if (admins.length === 0) {
            return errorResponse(
                res,
                "Administrator account not found.",
                404
            );
        }

        const passwordMatches = await bcrypt.compare(
            currentPassword,
            admins[0].password_hash
        );

        if (!passwordMatches) {
            return errorResponse(
                res,
                "Your current password is incorrect.",
                401
            );
        }

        const newPasswordHash = await bcrypt.hash(newPassword, 12);

        await pool.execute(
            `UPDATE admin_users
             SET password_hash = ?
             WHERE id = ?`,
            [newPasswordHash, req.admin.id]
        );

        return successResponse(
            res,
            "Password updated successfully. Please log in again."
        );

    } catch (error) {
        console.error("Password change error:", error);

        return errorResponse(
            res,
            "Unable to update your password.",
            500
        );
    }
}

// ------------------------------------------------------------
// 4. EXPORT CONTROLLER FUNCTIONS
// ------------------------------------------------------------

module.exports = {
    login,
    getCurrentAdmin,
    changePassword
};
