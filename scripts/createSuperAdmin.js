require("dotenv").config();

const readline = require("readline");
const bcrypt = require("bcrypt");
const { pool } = require("../config/database");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer.trim()));
  });
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error("Run this script directly in a terminal."));
      return;
    }

    process.stdout.write(question);

    let password = "";

    const onData = (data) => {
      const character = data.toString();

      if (character === "\u0003") {
        process.stdin.setRawMode(false);
        process.stdin.pause();
        reject(new Error("Operation cancelled."));
        return;
      }

      if (character === "\r" || character === "\n") {
        process.stdin.setRawMode(false);
        process.stdin.pause();
        process.stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(password);
        return;
      }

      if (character === "\u007f" || character === "\b") {
        password = password.slice(0, -1);
        return;
      }

      if (character >= " ") {
        password += character;
      }
    };

    process.stdin.resume();
    process.stdin.setRawMode(true);
    process.stdin.on("data", onData);
  });
}

async function createSuperAdmin() {
  try {
    if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_NAME) {
      throw new Error("Database configuration is missing from .env.");
    }

    const [existing] = await pool.execute(
      "SELECT id FROM admin_users WHERE role = 'super_admin' LIMIT 1"
    );

    if (existing.length > 0) {
      console.log("A Super Admin already exists. No account was created.");
      return;
    }

    console.log("\n=== CREATE FIRST SUPER ADMIN ===\n");

    const fullName = await ask("Full name: ");
    const username = await ask("Username: ");
    const email = (await ask("Email: ")).toLowerCase();

    const password = await askHidden("Password (input hidden): ");
    const confirmation = await askHidden("Confirm password: ");

    if (!fullName || !username || !email) {
      throw new Error("All account details are required.");
    }

    if (!/^[a-zA-Z0-9_.-]{3,80}$/.test(username)) {
      throw new Error(
        "Username must be 3–80 characters and use letters, numbers, _, . or -."
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Enter a valid email address.");
    }

    if (password !== confirmation) {
      throw new Error("Passwords do not match.");
    }

    if (
      password.length < 12 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    ) {
      throw new Error(
        "Password must be at least 12 characters and include uppercase, lowercase, number, and symbol."
      );
    }

    const [duplicates] = await pool.execute(
      "SELECT id FROM admin_users WHERE username = ? OR email = ? LIMIT 1",
      [username, email]
    );

    if (duplicates.length > 0) {
      throw new Error("That username or email is already registered.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await pool.execute(
      `INSERT INTO admin_users
       (full_name, username, email, password_hash, role, status)
       VALUES (?, ?, ?, ?, 'super_admin', 'active')`,
      [fullName, username, email, passwordHash]
    );

    console.log("\nSuper Admin created successfully.");
    console.log("You can now sign in through the private admin login page.");
    console.log("Keep your password private.");
  } finally {
    rl.close();
    await pool.end();
  }
}

createSuperAdmin().catch((error) => {
  console.error("\nSetup failed:", error.message);
  process.exitCode = 1;
});