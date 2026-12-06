
/**
 * ============================================================
 * WORKENH PERSONAL WEBSITE
 * Profile & Content Controller
 * Version 1.0
 * ============================================================
 */

const { pool } = require("../config/database");

const {
    successResponse,
    errorResponse,
    cleanText
} = require("../utils/helpers");

// ------------------------------------------------------------
// 1. GET PUBLIC PROFILE
// GET /api/content/profile
// ------------------------------------------------------------

async function getProfile(req, res) {
    try {
        const [profiles] = await pool.execute(
            `SELECT
                id,
                full_name,
                professional_title,
                short_bio,
                biography,
                profile_image,
                cover_image,
                location,
                email,
                phone,
                linkedin_url,
                website_url,
                resume_file,
                updated_at
             FROM profile
             WHERE id = 1
             AND is_published = TRUE
             LIMIT 1`
        );

        if (profiles.length === 0) {
            return errorResponse(
                res,
                "Profile information is not available yet.",
                404
            );
        }

        return successResponse(
            res,
            "Profile retrieved successfully.",
            profiles[0]
        );

    } catch (error) {
        console.error("Get profile error:", error);

        return errorResponse(
            res,
            "Unable to retrieve profile information."
        );
    }
}

// ------------------------------------------------------------
// 2. GET ADMIN PROFILE
// GET /api/content/profile/admin
// ------------------------------------------------------------

async function getAdminProfile(req, res) {
    try {
        const [profiles] = await pool.execute(
            `SELECT *
             FROM profile
             WHERE id = 1
             LIMIT 1`
        );

        if (profiles.length === 0) {
            return successResponse(
                res,
                "No profile has been created yet.",
                null
            );
        }

        return successResponse(
            res,
            "Admin profile retrieved successfully.",
            profiles[0]
        );

    } catch (error) {
        console.error("Get admin profile error:", error);

        return errorResponse(
            res,
            "Unable to retrieve administrator profile."
        );
    }
}

// ------------------------------------------------------------
// 3. UPDATE PROFILE
// PUT /api/content/profile
// ------------------------------------------------------------

async function updateProfile(req, res) {
    try {
        const allowedFields = [
            "full_name",
            "professional_title",
            "short_bio",
            "biography",
            "profile_image",
            "cover_image",
            "location",
            "email",
            "phone",
            "linkedin_url",
            "website_url",
            "resume_file"
        ];

        const updates = {};

        // Accept only approved fields
        for (const field of allowedFields) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                const value = req.body[field];

                if (value !== null && typeof value !== "string") {
                    return errorResponse(
                        res,
                        `Invalid value for ${field}.`,
                        400
                    );
                }

                updates[field] =
                    value === null ? null : value.trim();
            }
        }

        // Validate email when supplied
        if (
            updates.email &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)
        ) {
            return errorResponse(
                res,
                "Please provide a valid email address.",
                400
            );
        }

        // Validate LinkedIn URL when supplied
        if (updates.linkedin_url) {
            try {
                const url = new URL(updates.linkedin_url);

                if (
                    url.protocol !== "https:" ||
                    !["linkedin.com", "www.linkedin.com"].includes(
                        url.hostname
                    )
                ) {
                    throw new Error("Invalid LinkedIn URL");
                }
            } catch {
                return errorResponse(
                    res,
                    "Please provide a valid HTTPS LinkedIn URL.",
                    400
                );
            }
        }

        // Validate website URL when supplied
        if (updates.website_url) {
            try {
                const url = new URL(updates.website_url);

                if (!["https:", "http:"].includes(url.protocol)) {
                    throw new Error("Invalid website URL");
                }
            } catch {
                return errorResponse(
                    res,
                    "Please provide a valid website URL.",
                    400
                );
            }
        }

        if (Object.keys(updates).length === 0) {
            return errorResponse(
                res,
                "No valid profile information was provided.",
                400
            );
        }

        const [existingProfiles] = await pool.execute(
            "SELECT id FROM profile WHERE id = 1 LIMIT 1"
        );

        if (existingProfiles.length === 0) {

            if (!updates.full_name) {
                return errorResponse(
                    res,
                    "Full name is required to create the first profile.",
                    400
                );
            }

            const columns = ["id", ...Object.keys(updates)];
            const values = [1, ...Object.values(updates)];

            const placeholders = columns.map(() => "?").join(", ");

            await pool.execute(
                `INSERT INTO profile (${columns.join(", ")})
                 VALUES (${placeholders})`,
                values
            );

        } else {

            const fields = Object.keys(updates);

            const setClause = fields
                .map((field) => `${field} = ?`)
                .join(", ");

            const values = [...Object.values(updates), 1];

            await pool.execute(
                `UPDATE profile
                 SET ${setClause}
                 WHERE id = ?`,
                values
            );
        }

        // Retrieve updated profile
        const [updatedProfiles] = await pool.execute(
            `SELECT *
             FROM profile
             WHERE id = 1
             LIMIT 1`
        );

        return successResponse(
            res,
            "Profile updated successfully.",
            updatedProfiles[0]
        );

    } catch (error) {
        console.error("Update profile error:", error);

        return errorResponse(
            res,
            "Unable to update profile information."
        );
    }
}

// ------------------------------------------------------------
// 4. PUBLISH OR UNPUBLISH PROFILE
// PATCH /api/content/profile/visibility
// ------------------------------------------------------------

async function updateProfileVisibility(req, res) {
    try {
        const { is_published } = req.body;

        if (typeof is_published !== "boolean") {
            return errorResponse(
                res,
                "A valid publication status is required.",
                400
            );
        }

        const [result] = await pool.execute(
            `UPDATE profile
             SET is_published = ?
             WHERE id = 1`,
            [is_published]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Profile not found.",
                404
            );
        }

        return successResponse(
            res,
            is_published
                ? "Profile published successfully."
                : "Profile unpublished successfully.",
            { is_published }
        );

    } catch (error) {
        console.error("Profile visibility error:", error);

        return errorResponse(
            res,
            "Unable to change profile visibility."
        );
    }
}

// ------------------------------------------------------------
// 5. EXPORT CONTROLLER FUNCTIONS
// ------------------------------------------------------------

module.exports = {
    getProfile,
    getAdminProfile,
    updateProfile,
    updateProfileVisibility
};
