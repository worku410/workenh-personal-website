
const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const sslEnabled = process.env.DB_SSL === "true";

let ssl;

if (sslEnabled) {
    const caPath = path.resolve(
        __dirname,
        "..",
        process.env.DB_SSL_CA || "config/ca.pem"
    );

    if (!fs.existsSync(caPath)) {
        throw new Error(`Aiven CA certificate not found: ${caPath}`);
    }

    ssl = {
        ca: fs.readFileSync(caPath, "utf8"),
        rejectUnauthorized: true
    };
}

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    charset: "utf8mb4",
    ...(sslEnabled ? { ssl } : {})
});

async function connectDatabase() {
    try {
        const connection = await pool.getConnection();
        console.log("MySQL database connected successfully!");
        connection.release();
        return true;
    } catch (error) {
        console.error("Database connection failed:", error.message);
        throw error;
    }
}

module.exports = {
    pool,
    connectDatabase
};
