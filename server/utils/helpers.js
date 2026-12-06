
/**
 * ============================================================
 * WORKENH PERSONAL WEBSITE
 * Backend Utility Functions
 * Version 1.0
 * ============================================================
 */

// ------------------------------------------------------------
// 1. SUCCESS RESPONSE
// ------------------------------------------------------------

function successResponse(res, message, data = null, statusCode = 200) {
    return res.status(statusCode).json({
        success: true,
        message,
        data
    });
}

// ------------------------------------------------------------
// 2. ERROR RESPONSE
// ------------------------------------------------------------

function errorResponse(res, message, statusCode = 500, errors = null) {
    return res.status(statusCode).json({
        success: false,
        message,
        errors
    });
}

// ------------------------------------------------------------
// 3. CLEAN INPUT TEXT
// ------------------------------------------------------------

function cleanText(value) {
    if (typeof value !== "string") {
        return "";
    }

    return value.trim().replace(/\s+/g, " ");
}

// ------------------------------------------------------------
// 4. VALIDATE EMAIL
// ------------------------------------------------------------

function isValidEmail(email) {
    if (typeof email !== "string") {
        return false;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return emailPattern.test(email.trim());
}

// ------------------------------------------------------------
// 5. VALIDATE REQUIRED FIELDS
// ------------------------------------------------------------

function validateRequiredFields(data, fields = []) {
    const missingFields = [];

    for (const field of fields) {
        const value = data?.[field];

        if (
            value === undefined ||
            value === null ||
            String(value).trim() === ""
        ) {
            missingFields.push(field);
        }
    }

    return {
        valid: missingFields.length === 0,
        missingFields
    };
}

// ------------------------------------------------------------
// 6. GENERATE URL-FRIENDLY SLUG
// ------------------------------------------------------------

function generateSlug(value) {
    if (typeof value !== "string") {
        return "";
    }

    return value
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

// ------------------------------------------------------------
// 7. FORMAT DATE
// ------------------------------------------------------------

function formatDate(date) {
    if (!date) {
        return null;
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return null;
    }

    return parsedDate.toISOString().split("T")[0];
}

// ------------------------------------------------------------
// 8. PAGINATION
// ------------------------------------------------------------

function getPagination(page = 1, limit = 10) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);

    const safeLimit = Math.min(
        100,
        Math.max(1, parseInt(limit, 10) || 10)
    );

    return {
        page: safePage,
        limit: safeLimit,
        offset: (safePage - 1) * safeLimit
    };
}

// ------------------------------------------------------------
// 9. PAGINATION METADATA
// ------------------------------------------------------------

function paginationMetadata(totalItems, page, limit) {
    const totalPages = Math.ceil(totalItems / limit);

    return {
        totalItems,
        currentPage: page,
        itemsPerPage: limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
    };
}

// ------------------------------------------------------------
// 10. SAFE ERROR MESSAGE
// ------------------------------------------------------------

function getSafeErrorMessage(error, fallback = "Something went wrong") {
    if (process.env.NODE_ENV === "development" && error?.message) {
        return error.message;
    }

    return fallback;
}

// ------------------------------------------------------------
// 11. CHECK POSITIVE INTEGER
// ------------------------------------------------------------

function isPositiveInteger(value) {
    const number = Number(value);

    return Number.isInteger(number) && number > 0;
}

// ------------------------------------------------------------
// 12. EXPORT FUNCTIONS
// ------------------------------------------------------------

module.exports = {
    successResponse,
    errorResponse,
    cleanText,
    isValidEmail,
    validateRequiredFields,
    generateSlug,
    formatDate,
    getPagination,
    paginationMetadata,
    getSafeErrorMessage,
    isPositiveInteger
};
