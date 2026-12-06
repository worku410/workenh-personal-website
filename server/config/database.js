
const mysql = require("mysql2/promise");
require("dotenv").config();

const isProduction = process.env.NODE_ENV === "production";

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

    ...(isProduction && process.env.DB_SSL === "true"
        ? {
            ssl: {
                ca: process.env.DB_SSL_CA
                    ? require("fs").readFileSync(process.env.DB_SSL_CA, "utf8")
                    : undefined,
                rejectUnauthorized: true
            }
        }
        : {})
});

// Test database connection
async function connectDatabase() {
    try {
        const connection = await pool.getConnection();

        console.log("------------------------------------");
        console.log("MYSQL DATABASE CONNECTED");
        console.log(`Database: ${process.env.DB_NAME}`);
        console.log(`Host: ${process.env.DB_HOST}`);
        console.log("SSL:", isProduction && process.env.DB_SSL === "true");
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
