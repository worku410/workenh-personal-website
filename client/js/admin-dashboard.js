
"use strict";

document.addEventListener("DOMContentLoaded", async () => {

    // ==================================================
    // CONFIGURATION
    // ==================================================

    const TOKEN_KEY = "workenh_admin_token";
    const ADMIN_KEY = "workenh_admin";

    const token = localStorage.getItem(TOKEN_KEY);

    // ==================================================
    // ELEMENTS
    // ==================================================

    const sidebar = document.getElementById("sidebar");
    const menuButton = document.getElementById("menuButton");
    const logoutButton = document.getElementById("logoutButton");

    const adminName = document.getElementById("adminName");
    const profileAdminName = document.getElementById("profileAdminName");
    const profileUsername = document.getElementById("profileUsername");
    const profileRole = document.getElementById("profileRole");
    const sessionStatus = document.getElementById("sessionStatus");
    const currentYear = document.getElementById("currentYear");

    // ==================================================
    // LOGOUT
    // ==================================================

    function logout() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(ADMIN_KEY);

        window.location.replace("login.html");
    }

    logoutButton?.addEventListener("click", logout);

    // ==================================================
    // MOBILE SIDEBAR
    // ==================================================

    menuButton?.addEventListener("click", () => {

        sidebar?.classList.toggle("open");

        const isOpen = sidebar?.classList.contains("open");

        menuButton.setAttribute(
            "aria-expanded",
            String(Boolean(isOpen))
        );

    });

    document.querySelectorAll(".sidebar-nav a").forEach(link => {

        link.addEventListener("click", () => {

            sidebar?.classList.remove("open");

            menuButton?.setAttribute(
                "aria-expanded",
                "false"
            );

        });

    });

    // ==================================================
    // CURRENT YEAR
    // ==================================================

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }

    // ==================================================
    // AUTHENTICATION
    // ==================================================

    if (!token) {
        logout();
        return;
    }

    try {

        // Confirm API helper is loaded.
        if (!window.API || typeof window.API.request !== "function") {
            throw new Error(
                "API helper is not loaded. Check dashboard.html script order."
            );
        }

        // Use API helper instead of relative fetch.
        // API_BASE_URL points to http://localhost:5000/api
        const result = await window.API.request("/auth/me", {
            method: "GET",
            headers: {
                Accept: "application/json"
            }
        });

        if (!result || result.success !== true) {
            throw new Error(
                result?.message || "Administrator session expired."
            );
        }

        // ==================================================
        // EXTRACT ADMIN INFORMATION
        // ==================================================

        const payload = result.data || result;

        const admin =
            payload.admin ||
            payload.user ||
            payload;

        if (!admin || typeof admin !== "object") {
            throw new Error(
                "Administrator information is unavailable."
            );
        }

        const username = admin.username || "";

        if (!username && !admin.id && !admin.admin_id && !admin.user_id) {
            throw new Error(
                "Invalid administrator information received."
            );
        }

        // ==================================================
        // DISPLAY ADMIN INFORMATION
        // ==================================================

        const fullName =
            admin.fullName ||
            admin.full_name ||
            admin.name ||
            username ||
            "Administrator";

        if (adminName) {
            adminName.textContent = fullName;
        }

        if (profileAdminName) {
            profileAdminName.textContent = fullName;
        }

        if (profileUsername) {
            profileUsername.textContent =
                username || "Not available";
        }

        if (profileRole) {

            profileRole.textContent = String(
                admin.role || admin.role_name || "Administrator"
            )
                .replace(/[_-]/g, " ")
                .toUpperCase();

        }

        if (sessionStatus) {
            sessionStatus.textContent = "Active";
        }

        // ==================================================
        // SAVE VERIFIED ADMIN INFORMATION
        // ==================================================

        localStorage.setItem(
            ADMIN_KEY,
            JSON.stringify(admin)
        );

        console.log(
            "Administrator dashboard authenticated successfully."
        );

    } catch (error) {

        console.error(
            "Dashboard authentication error:",
            error
        );

        alert(
            error.message ||
            "Unable to verify your administrator session."
        );

        logout();

    }

});
