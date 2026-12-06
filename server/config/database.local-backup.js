
const mysql = require("mysql2/promise");
require("dotenv").config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,

    enableKeepAlive: true,
    keepAliveInitialDelay: 0,

    charset: "utf8mb4"
});

// Test database connection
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
