
const { pool } = require("../config/database");

const {
    successResponse,
    errorResponse,
    cleanText,
    isValidEmail,
    getPagination,
    paginationMetadata
} = require("../utils/helpers");

const {
    sendContactNotification,
    sendContactReply
} = require("../services/emailService");

const ALLOWED_STATUSES = [
    "unread",
    "read",
    "replied",
    "archived"
];

// ======================================================
// PUBLIC: SUBMIT CONTACT MESSAGE
// POST /api/contact
// ======================================================

exports.submitContactMessage = async (req, res) => {
    try {
        const senderName = cleanText(req.body.sender_name);
        const senderEmail = cleanText(req.body.sender_email).toLowerCase();
        const subject = cleanText(req.body.subject);
        const message = cleanText(req.body.message);

        if (!senderName || !senderEmail || !message) {
            return errorResponse(
                res,
                "Name, email address, and message are required.",
                400
            );
        }

        if (senderName.length > 150) {
            return errorResponse(
                res,
                "Name cannot exceed 150 characters.",
                400
            );
        }

        if (!isValidEmail(senderEmail)) {
            return errorResponse(
                res,
                "Please provide a valid email address.",
                400
            );
        }

        if (senderEmail.length > 180) {
            return errorResponse(
                res,
                "Email address is too long.",
                400
            );
        }

        if (subject.length > 255) {
            return errorResponse(
                res,
                "Subject cannot exceed 255 characters.",
                400
            );
        }

        if (message.length < 10) {
            return errorResponse(
                res,
                "Message must contain at least 10 characters.",
                400
            );
        }

        if (message.length > 10000) {
            return errorResponse(
                res,
                "Message cannot exceed 10,000 characters.",
                400
            );
        }

        const ipAddress = req.ip || null;

        const [result] = await pool.query(
            `INSERT INTO contact_messages (
                sender_name,
                sender_email,
                subject,
                message,
                status,
                ip_address
            ) VALUES (?, ?, ?, ?, 'unread', ?)`,
            [
                senderName,
                senderEmail,
                subject || null,
                message,
                ipAddress
            ]
        );

        // Email notification is separate from message storage.
        // A notification failure must not lose the visitor's message.
        try {
            await sendContactNotification({
                senderName,
                senderEmail,
                subject: subject || "New website contact message",
                message
            });
        } catch (emailError) {
            console.error(
                "Contact notification email failed:",
                emailError.message
            );
        }

        return successResponse(
            res,
            "Your message has been received successfully.",
            {
                messageId: result.insertId
            },
            201
        );

    } catch (error) {
        console.error(
            "Submit contact message error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to submit your message. Please try again."
        );
    }
};

// ======================================================
// ADMIN: GET ALL CONTACT MESSAGES
// GET /api/contact/admin/all
// ======================================================

exports.getAdminMessages = async (req, res) => {
    try {
        const { page, limit, offset } = getPagination(
            req.query.page,
            req.query.limit
        );

        const conditions = [];
        const params = [];

        if (req.query.status) {
            if (!ALLOWED_STATUSES.includes(req.query.status)) {
                return errorResponse(
                    res,
                    "Invalid message status.",
                    400
                );
            }

            conditions.push("status = ?");
            params.push(req.query.status);
        }

        if (req.query.search) {
            const search = `%${cleanText(req.query.search)}%`;

            conditions.push(
                `(sender_name LIKE ?
                OR sender_email LIKE ?
                OR subject LIKE ?
                OR message LIKE ?)`
            );

            params.push(search, search, search, search);
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const [countRows] = await pool.query(
            `SELECT COUNT(*) AS total
             FROM contact_messages
             ${whereClause}`,
            params
        );

        const [messages] = await pool.query(
            `SELECT
                id,
                sender_name,
                sender_email,
                subject,
                message,
                status,
                created_at,
                updated_at
             FROM contact_messages
             ${whereClause}
             ORDER BY
                CASE status
                    WHEN 'unread' THEN 1
                    WHEN 'read' THEN 2
                    WHEN 'replied' THEN 3
                    WHEN 'archived' THEN 4
                END,
                created_at DESC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        return successResponse(
            res,
            "Contact messages retrieved successfully.",
            {
                messages,
                pagination: paginationMetadata(
                    countRows[0].total,
                    page,
                    limit
                )
            }
        );

    } catch (error) {
        console.error(
            "Get admin messages error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to retrieve contact messages."
        );
    }
};

// ======================================================
// ADMIN: GET MESSAGE DETAILS
// GET /api/contact/admin/:id
// Automatically marks unread messages as read.
// ======================================================

exports.getAdminMessageById = async (req, res) => {
    try {
        const messageId = Number(req.params.id);

        if (!Number.isInteger(messageId) || messageId <= 0) {
            return errorResponse(
                res,
                "Invalid message ID.",
                400
            );
        }

        const [messages] = await pool.query(
            `SELECT *
             FROM contact_messages
             WHERE id = ?
             LIMIT 1`,
            [messageId]
        );

        if (messages.length === 0) {
            return errorResponse(
                res,
                "Contact message not found.",
                404
            );
        }

        const message = messages[0];

        if (message.status === "unread") {
            await pool.query(
                `UPDATE contact_messages
                 SET status = 'read'
                 WHERE id = ?`,
                [messageId]
            );

            message.status = "read";
        }

        return successResponse(
            res,
            "Contact message retrieved successfully.",
            message
        );

    } catch (error) {
        console.error(
            "Get contact message error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to retrieve contact message."
        );
    }
};

// ======================================================
// ADMIN: UPDATE MESSAGE STATUS
// PATCH /api/contact/admin/:id/status
// ======================================================

exports.updateMessageStatus = async (req, res) => {
    try {
        const messageId = Number(req.params.id);
        const status = cleanText(req.body.status);

        if (!Number.isInteger(messageId) || messageId <= 0) {
            return errorResponse(
                res,
                "Invalid message ID.",
                400
            );
        }

        if (!["unread", "read", "archived"].includes(status)) {
            return errorResponse(
                res,
                "Invalid status. Use unread, read, or archived.",
                400
            );
        }

        const [result] = await pool.query(
            `UPDATE contact_messages
             SET status = ?
             WHERE id = ?`,
            [status, messageId]
        );

        if (result.affectedRows === 0) {
            return errorResponse(
                res,
                "Contact message not found.",
                404
            );
        }

        return successResponse(
            res,
            `Message status changed to ${status}.`
        );

    } catch (error) {
        console.error(
            "Update message status error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to update message status."
        );
    }
};

// ======================================================
// ADMIN: REPLY TO A CONTACT MESSAGE
// POST /api/contact/admin/:id/reply
// ======================================================

exports.replyToMessage = async (req, res) => {
    try {
        const messageId = Number(req.params.id);
        const replyMessage = cleanText(req.body.reply);

        if (!Number.isInteger(messageId) || messageId <= 0) {
            return errorResponse(
                res,
                "Invalid message ID.",
                400
            );
        }

        if (!replyMessage || replyMessage.length < 2) {
            return errorResponse(
                res,
                "Please enter a reply message.",
                400
            );
        }

        if (replyMessage.length > 10000) {
            return errorResponse(
                res,
                "Reply cannot exceed 10,000 characters.",
                400
            );
        }

        const [messages] = await pool.query(
            `SELECT
                id,
                sender_name,
                sender_email,
                subject
             FROM contact_messages
             WHERE id = ?
             LIMIT 1`,
            [messageId]
        );

        if (messages.length === 0) {
            return errorResponse(
                res,
                "Contact message not found.",
                404
            );
        }

        const original = messages[0];

        try {
            await sendContactReply({
                recipientEmail: original.sender_email,
                recipientName: original.sender_name,
                subject: original.subject
                    ? `Re: ${original.subject}`
                    : "Response to your website message",
                message: replyMessage
            });
        } catch (emailError) {
            console.error(
                "Send contact reply error:",
                emailError.message
            );

            return errorResponse(
                res,
                "Email could not be sent. The message remains unchanged.",
                502
            );
        }

        await pool.query(
            `UPDATE contact_messages
             SET status = 'replied'
             WHERE id = ?`,
            [messageId]
        );

        return successResponse(
            res,
            "Reply sent successfully.",
            {
                messageId,
                recipient: original.sender_email
            }
        );

    } catch (error) {
        console.error(
            "Reply to contact message error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to process your reply."
        );
    }
};

// ======================================================
// ADMIN: GET CONTACT MESSAGE STATISTICS
// GET /api/contact/admin/statistics
// ======================================================

exports.getMessageStatistics = async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT
                COUNT(*) AS total,
                SUM(status = 'unread') AS unread,
                SUM(status = 'read') AS read_count,
                SUM(status = 'replied') AS replied,
                SUM(status = 'archived') AS archived
             FROM contact_messages`
        );

        const statistics = rows[0];

        return successResponse(
            res,
            "Contact message statistics retrieved.",
            {
                total: Number(statistics.total || 0),
                unread: Number(statistics.unread || 0),
                read: Number(statistics.read_count || 0),
                replied: Number(statistics.replied || 0),
                archived: Number(statistics.archived || 0)
            }
        );

    } catch (error) {
        console.error(
            "Contact statistics error:",
            error.message
        );

        return errorResponse(
            res,
            "Unable to retrieve message statistics."
        );
    }
};
