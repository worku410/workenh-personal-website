
const mysql = require("mysql2/promise");
const fs = require("fs");
require("dotenv").config();

const isProduction = process.env.NODE_ENV === "production";
const sslEnabled = process.env.DB_SSL === "true";

let ssl;

if (sslEnabled) {
    let ca;

    // Option 1: Read a Base64-encoded certificate (recommended for Render)
    if (process.env.DB_SSL_CA_BASE64) {
        ca = Buffer.from(
            process.env.DB_SSL_CA_BASE64,
            "base64"
        ).toString("utf8");
    }

    // Option 2: Read certificate contents or a local certificate path
    else if (process.env.DB_SSL_CA) {
        const value = process.env.DB_SSL_CA.replace(/\\n/g, "\n");

        if (value.includes("-----BEGIN CERTIFICATE-----")) {
            ca = value;
        } else if (fs.existsSync(value)) {
            ca = fs.readFileSync(value, "utf8");
        }
    }

    if (!ca) {
        throw new Error(
            "Database SSL is enabled, but the Aiven CA certificate is missing."
        );
    }

    ssl = {
        ca,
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

        console.log("------------------------------------");
        console.log("MYSQL DATABASE CONNECTED");
        console.log(`Database: ${process.env.DB_NAME}`);
        console.log("Connection successful!");
        console.log("------------------------------------");

        connection.release();
        return true;

    } catch (error) {
        console.error("------------------------------------");
        console.error("MYSQL DATABASE CONNECTION FAILED");
        console.error(error.message);
        console.error("------------------------------------");

        return false;
    }
}

module.exports = {
    pool,
    connectDatabase
};
