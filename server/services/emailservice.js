
/**
 * ============================================================
 * WORKENH PERSONAL WEBSITE
 * Professional Email Service
 * Version 1.0
 * ============================================================
 */

const nodemailer = require("nodemailer");

// ------------------------------------------------------------
// 1. EMAIL CONFIGURATION
// ------------------------------------------------------------

function createTransporter() {

    if (
        !process.env.SMTP_HOST ||
        !process.env.SMTP_PORT ||
        !process.env.SMTP_USER ||
        !process.env.SMTP_PASSWORD
    ) {
        throw new Error("Email service is not configured.");
    }

    return nodemailer.createTransport({

        host: process.env.SMTP_HOST,

        port: Number(process.env.SMTP_PORT),

        secure: Number(process.env.SMTP_PORT) === 465,

        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD
        },

        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000

    });
}

// ------------------------------------------------------------
// 2. SEND EMAIL
// ------------------------------------------------------------

async function sendEmail({
    to,
    subject,
    html,
    text
}) {

    if (!to || !subject || (!html && !text)) {
        throw new Error("Recipient, subject and email content are required.");
    }

    const transporter = createTransporter();

    const result = await transporter.sendMail({

        from: {
            name: process.env.EMAIL_FROM_NAME || "Workenh Personal Website",
            address: process.env.EMAIL_FROM_ADDRESS || process.env.SMTP_USER
        },

        to,

        subject,

        html,

        text

    });

    return {
        messageId: result.messageId,
        accepted: result.accepted
    };
}

// ------------------------------------------------------------
// 3. CONTACT MESSAGE NOTIFICATION
// ------------------------------------------------------------

async function sendContactNotification({
    senderName,
    senderEmail,
    subject,
    message
}) {

    const safeName = escapeHtml(senderName);
    const safeEmail = escapeHtml(senderEmail);
    const safeSubject = escapeHtml(subject || "New website inquiry");
    const safeMessage = escapeHtml(message);

    const html = `
        <div style="
            font-family: Arial, sans-serif;
            max-width: 650px;
            margin: auto;
            padding: 30px;
            background: #f5f6fa;
            color: #172033;
        ">

            <div style="
                background: #101a2b;
                padding: 25px;
                color: white;
                border-radius: 12px 12px 0 0;
            ">
                <h2 style="margin: 0; color: #d6b46a;">
                    New Website Message
                </h2>

                <p style="margin-bottom: 0;">
                    Workenh Personal Website
                </p>
            </div>

            <div style="
                background: white;
                padding: 25px;
                border-radius: 0 0 12px 12px;
            ">

                <p><strong>Sender:</strong> ${safeName}</p>

                <p><strong>Email:</strong> ${safeEmail}</p>

                <p><strong>Subject:</strong> ${safeSubject}</p>

                <hr>

                <h3>Message</h3>

                <p style="line-height: 1.7; white-space: pre-wrap;">
                    ${safeMessage}
                </p>

            </div>

        </div>
    `;

    const text = `
New Website Message

Sender: ${senderName}
Email: ${senderEmail}
Subject: ${subject || "New website inquiry"}

Message:
${message}
`;

    return sendEmail({

        to: process.env.ADMIN_NOTIFICATION_EMAIL,

        subject: "New Contact Message - Workenh Website",

        html,

        text

    });
}

// ------------------------------------------------------------
// 4. SEND PROFESSIONAL REPLY
// ------------------------------------------------------------

async function sendContactReply({
    recipientEmail,
    recipientName,
    subject,
    message
}) {

    const safeName = escapeHtml(recipientName);
    const safeMessage = escapeHtml(message);

    const html = `
        <div style="
            font-family: Arial, sans-serif;
            max-width: 650px;
            margin: auto;
            padding: 30px;
            background: #f5f6fa;
            color: #172033;
        ">

            <div style="
                background: #101a2b;
                padding: 25px;
                color: white;
                border-radius: 12px 12px 0 0;
            ">

                <h2 style="color: #d6b46a;">
                    Workenh Tadesse Byable
                </h2>

                <p>Professional Correspondence</p>

            </div>

            <div style="
                background: white;
                padding: 25px;
                border-radius: 0 0 12px 12px;
            ">

                <p>Dear ${safeName},</p>

                <p style="line-height: 1.7; white-space: pre-wrap;">
                    ${safeMessage}
                </p>

                <p>Best regards,</p>

                <strong>Workenh Tadesse Byable</strong>

            </div>

        </div>
    `;

    return sendEmail({

        to: recipientEmail,

        subject,

        html,

        text: `Dear ${recipientName},\n\n${message}\n\nBest regards,\nWorkenh Tadesse Byable`

    });
}

// ------------------------------------------------------------
// 5. ESCAPE HTML
// ------------------------------------------------------------

function escapeHtml(value) {

    return String(value ?? "").replace(/[&<>"']/g, (character) => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];

    });
}

// ------------------------------------------------------------
// 6. VERIFY EMAIL CONNECTION
// ------------------------------------------------------------

async function verifyEmailConnection() {

    const transporter = createTransporter();

    await transporter.verify();

    return true;
}

// ------------------------------------------------------------
// 7. EXPORT FUNCTIONS
// ------------------------------------------------------------

module.exports = {

    sendEmail,

    sendContactNotification,

    sendContactReply,

    verifyEmailConnection

};
