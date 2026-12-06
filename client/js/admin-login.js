
"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("loginForm");
    const message = document.getElementById("loginMessage");
    const button = document.getElementById("loginButton");

    const TOKEN_KEY = "workenh_admin_token";
    const ADMIN_KEY = "workenh_admin";

    if (!form || !message || !button) {
        console.error("Login page elements are missing.");
        return;
    }

    if (!window.API) {
        message.textContent = "API connection is unavailable. Refresh the page.";
        message.style.color = "#ff9292";
        return;
    }

    // Check existing authentication
    const existingToken = localStorage.getItem(TOKEN_KEY);

    if (existingToken) {
        window.location.replace("dashboard.html");
        return;
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;

        if (!username || !password) {
            message.textContent = "Please enter your username and password.";
            message.style.color = "#ff9292";
            return;
        }

        message.textContent = "";
        button.disabled = true;
        button.textContent = "Authenticating...";

        try {
            // Use the central API connection
            const result = await API.login({
                username,
                password
            });

            if (!result || !result.success) {
                throw new Error(
                    result?.message || "Login failed. Check your credentials."
                );
            }

            const payload = result.data || result;
            const token = payload.token;
            const admin = payload.admin;

            if (!token || !admin) {
                throw new Error(
                    "The server returned an incomplete login response."
                );
            }

            localStorage.setItem(TOKEN_KEY, token);
            localStorage.setItem(ADMIN_KEY, JSON.stringify(admin));

            message.textContent = "Login successful. Opening dashboard...";
            message.style.color = "#8fe0aa";

            window.location.replace("dashboard.html");

        } catch (error) {
            console.error("Admin login error:", error);

            message.textContent = error.message || "Unable to log in.";
            message.style.color = "#ff9292";

        } finally {
            button.disabled = false;
            button.textContent = "Sign In Securely";
        }
    });
});
