
/**
 * ============================================================
 * WORKENH PERSONAL DIGITAL IDENTITY WEBSITE
 * Main Express Server
 * ============================================================
 */

"use strict";

// ============================================================
// 1. IMPORTS
// ============================================================

const express = require("express");
const dotenv = require("dotenv");
const helmet = require("helmet");
const cors = require("cors");
const path = require("path");

dotenv.config();

// Database
const { connectDatabase, pool } = require("./config/database");

// Routes
const authRoutes = require("./routes/authRoutes");
const contentRoutes = require("./routes/contentroutes");
const projectRoutes = require("./routes/projectRoutes");
const galleryRoutes = require("./routes/galleryRoutes");
const contactRoutes = require("./routes/contactRoutes");
const experienceRoutes = require("./routes/experienceRoutes");
const educationRoutes = require("./routes/educationRoutes");
const skillsRoutes = require("./routes/skillsRoutes");
const trainingRoutes = require("./routes/trainingRoutes");
const achievementRoutes = require("./routes/achievementRoutes");
const communityActivityRoutes = require("./routes/communityActivityRoutes");
const certificateRoutes = require("./routes/certificateRoutes");
const poemRoutes = require("./routes/poemRoutes");
const socialLinkRoutes = require("./routes/socialLinkRoutes");
const siteSettingRoutes = require("./routes/siteSettingRoutes");
const adminActivityRoutes = require("./routes/adminActivityRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

// Middleware
const activityLogger = require("./middleware/activityLogger");

// ============================================================
// 2. APPLICATION CONFIGURATION
// ============================================================

const app = express();

const PORT = process.env.PORT || 5000;

const clientPath = path.join(__dirname, "../client");
const uploadPath = path.join(__dirname, "uploads");

// ============================================================
// 3. CORS CONFIGURATION
// ============================================================

const allowedOrigins = [
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:5501",
    "http://127.0.0.1:5501",
    "https://workenh-personal-website.onrender.com"
];

const corsOptions = {
    origin: function (origin, callback) {

        // Allow requests without an Origin header
        // such as local health checks and command-line requests.
        if (!origin) {
            return callback(null, true);
        }

        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        console.warn("Blocked CORS origin:", origin);

        return callback(new Error("Origin not allowed by CORS"));
    },

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ],

    credentials: false,

    optionsSuccessStatus: 204
};

// IMPORTANT: CORS must be registered before Helmet and API routes.
app.use(cors(corsOptions));

// Explicitly handle preflight requests.
app.options(/.*/, cors(corsOptions));

// ============================================================
// 4. SECURITY CONFIGURATION
// ============================================================

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],

                scriptSrc: [
                    "'self'"
                ],

                styleSrc: [
                    "'self'",
                    "'unsafe-inline'",
                    "https://fonts.googleapis.com"
                ],

                fontSrc: [
                    "'self'",
                    "https://fonts.gstatic.com",
                    "data:"
                ],

                imgSrc: [
                    "'self'",
                    "data:",
                    "https://images.unsplash.com"
                ],

                connectSrc: [
                    "'self'",
                    "http://localhost:5000",
                    "http://127.0.0.1:5000"
                ],

                objectSrc: [
                    "'none'"
                ],

                upgradeInsecureRequests: null
            }
        },

        crossOriginResourcePolicy: {
            policy: "cross-origin"
        }
    })
);

// ============================================================
// 5. REQUEST PARSING
// ============================================================

app.use(
    express.json({
        limit: "5mb"
    })
);

app.use(
    express.urlencoded({
        extended: true,
        limit: "5mb"
    })
);

// ============================================================
// 6. STATIC FILES
// ============================================================

app.use(express.static(clientPath));

app.use(
    "/uploads",
    express.static(uploadPath)
);

// ============================================================
// 7. ACTIVITY LOGGER
// ============================================================

app.use(activityLogger);

// ============================================================
// 8. AUTHENTICATION ROUTES
// ============================================================

app.use("/api/auth", authRoutes);

// ============================================================
// 9. CONTENT MANAGEMENT ROUTES
// ============================================================

app.use("/api/content", contentRoutes);

app.use("/api/projects", projectRoutes);

app.use("/api/gallery", galleryRoutes);

app.use("/api/contact", contactRoutes);

app.use("/api/education", educationRoutes);

app.use("/api/experience", experienceRoutes);

app.use("/api/skills", skillsRoutes);

app.use("/api/trainings", trainingRoutes);

app.use("/api/achievements", achievementRoutes);

app.use("/api/community-activities", communityActivityRoutes);

app.use("/api/certificates", certificateRoutes);

app.use("/api/poems", poemRoutes);

app.use("/api/social-links", socialLinkRoutes);

app.use("/api/settings", siteSettingRoutes);

app.use("/api/uploads", uploadRoutes);

// ============================================================
// 10. ADMIN ACTIVITY ROUTES
// ============================================================

app.use("/api/admin-activity", adminActivityRoutes);

// ============================================================
// 11. HEALTH CHECK
// ============================================================

app.get("/api/health", (req, res) => {

    res.status(200).json({
        success: true,
        message: "Workenh Personal Website API is running",
        version: "1.0.0",
        database: "Connected"
    });

});

// ============================================================
// 12. DATABASE STATUS
// ============================================================

app.get("/api/database-status", async (req, res) => {

    try {

        const [rows] = await pool.query(
            "SELECT DATABASE() AS database_name, NOW() AS server_time"
        );

        res.status(200).json({
            success: true,
            message: "MySQL connection is working",
            database: rows[0].database_name,
            serverTime: rows[0].server_time
        });

    } catch (error) {

        console.error(
            "Database test error:",
            error.message
        );

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });

    }

});

// ============================================================
// 13. HOMEPAGE
// ============================================================

app.get("/", (req, res) => {

    res.sendFile(
        path.join(clientPath, "index.html")
    );

});

// ============================================================
// 14. 404 HANDLER
// ============================================================

app.use((req, res) => {

    res.status(404).json({
        success: false,
        message: "Requested resource not found"
    });

});

// ============================================================
// 15. GLOBAL ERROR HANDLER
// ============================================================

app.use((err, req, res, next) => {

    console.error("Server error:", err);

    if (res.headersSent) {
        return next(err);
    }

    res.status(err.status || 500).json({
        success: false,
        message: err.message === "Origin not allowed by CORS"
            ? "This website origin is not allowed."
            : "Internal server error"
    });

});

// ============================================================
// 16. START SERVER
// ============================================================

async function startServer() {

    try {

        console.log("------------------------------------");
        console.log("Connecting to MySQL database...");
        console.log("------------------------------------");

        const databaseConnected = await connectDatabase();

        if (!databaseConnected) {

            console.error(
                "Server startup cancelled because MySQL is unavailable."
            );

            process.exit(1);

        }

        const server = app.listen(PORT, () => {

            console.log("------------------------------------");
            console.log("MYSQL DATABASE CONNECTED");
            console.log("Connection successful!");
            console.log("------------------------------------");

            console.log("====================================");
            console.log("WORKENH PERSONAL WEBSITE");
            console.log("Professional Website Backend");
            console.log("====================================");

            console.log(`Website: http://localhost:${PORT}`);
            console.log(`Health: http://localhost:${PORT}/api/health`);

            console.log(
                `Database: http://localhost:${PORT}/api/database-status`
            );

            console.log("CORS enabled for:");

            allowedOrigins.forEach(origin => {
                console.log(" - " + origin);
            });

            console.log("====================================");

        });

        server.on("error", (error) => {

            console.error("HTTP server error:", error);

            if (error.code === "EADDRINUSE") {
                console.error(
                    `Port ${PORT} is already being used by another process.`
                );
            }

            process.exit(1);

        });

    } catch (error) {

        console.error("Server startup error:", error);

        process.exit(1);

    }

}

// ============================================================
// 17. START APPLICATION
// ============================================================

startServer();
