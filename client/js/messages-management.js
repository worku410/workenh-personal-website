
/* =====================================================
   WORKENH CONTACT MESSAGE MANAGEMENT
   Secure Admin Inbox
===================================================== */

(() => {
    "use strict";

    const API_BASE = "/contact/admin";

    const el = {
        list: document.getElementById("messagesList"),
        search: document.getElementById("messageSearch"),
        filter: document.getElementById("messageStatusFilter"),
        pagination: document.getElementById("messagePagination"),
        details: document.getElementById("messageDetails"),

        total: document.getElementById("totalMessages"),
        unread: document.getElementById("unreadMessages"),
        replied: document.getElementById("repliedMessages"),
        archived: document.getElementById("archivedMessages"),

        name: document.getElementById("detailName"),
        email: document.getElementById("detailEmail"),
        subject: document.getElementById("detailSubject"),
        date: document.getElementById("detailDate"),
        status: document.getElementById("detailStatus"),
        message: document.getElementById("detailMessage"),

        reply: document.getElementById("replyMessage"),
        feedback: document.getElementById("replyFeedback"),

        sendReply: document.getElementById("sendReplyButton"),
        archive: document.getElementById("archiveMessageButton"),
        close: document.getElementById("closeMessageButton"),
        refresh: document.getElementById("refreshMessages"),
        logout: document.getElementById("logoutButton")
    };

    let currentPage = 1;
    const pageSize = 10;
    let currentMessageId = null;
    let searchTimer = null;
    let isLoading = false;

    /* =====================================================
       INITIALIZATION
    ===================================================== */

    function initialize() {
        if (typeof API === "undefined") {
            showListError("API helper is missing. Check api.js.");
            return;
        }

        const requiredElements = Object.keys(el);

        const missing = requiredElements.filter(
            key => !el[key]
        );

        if (missing.length) {
            console.error("Missing Messages HTML elements:", missing);
            return;
        }

        if (!API.isAuthenticated()) {
            redirectToLogin();
            return;
        }

        attachEvents();
        loadMessages();
    }

    /* =====================================================
       AUTHENTICATION
    ===================================================== */

    function redirectToLogin() {
        API.logout();
        window.location.href = "login.html";
    }

    /* =====================================================
       API REQUEST
    ===================================================== */

    async function request(endpoint, options = {}) {
        if (!API.isAuthenticated()) {
            redirectToLogin();
            throw new Error("Admin authentication required.");
        }

        try {
            return await API.request(
                `${API_BASE}${endpoint}`,
                options
            );
        } catch (error) {
            const message = String(
                error.message || ""
            ).toLowerCase();

            if (
                message.includes("unauthorized") ||
                message.includes("invalid token") ||
                message.includes("expired token") ||
                message.includes("session expired")
            ) {
                redirectToLogin();
            }

            throw error;
        }
    }

    /* =====================================================
       UTILITIES
    ===================================================== */

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function showListError(message) {
        el.list.innerHTML = `
            <div class="error-message">
                ${escapeHTML(message)}
            </div>
        `;
    }

    function showFeedback(message, type = "success") {
        el.feedback.textContent = message;
        el.feedback.className = `form-message ${type}`;
    }

    function formatDate(value) {
        if (!value) return "Not available";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? String(value)
            : date.toLocaleString();
    }

    function normalizeStatus(status) {
        const allowed = [
            "unread",
            "read",
            "replied",
            "archived"
        ];

        return allowed.includes(status) ? status : "read";
    }

    /* =====================================================
       STATISTICS
    ===================================================== */

    async function loadStatistics() {
        const result = await request("/statistics");

        const data = result.data || {};
        const stats = data.statistics || data;

        el.total.textContent = Number(stats.total || 0);
        el.unread.textContent = Number(stats.unread || 0);
        el.replied.textContent = Number(stats.replied || 0);
        el.archived.textContent = Number(stats.archived || 0);
    }

    /* =====================================================
       RENDER MESSAGES
    ===================================================== */

    function renderMessages(messages = []) {
        if (!Array.isArray(messages) || messages.length === 0) {
            el.list.innerHTML = `
                <div class="empty-state">
                    <h3>No messages found</h3>
                    <p>Your inbox is currently empty.</p>
                </div>
            `;
            return;
        }

        el.list.innerHTML = messages.map(message => {
            const status = normalizeStatus(message.status);
            const id = Number(message.id);

            return `
                <article class="record-item message-item">

                    <div class="record-item-content">

                        <h3>
                            ${escapeHTML(message.sender_name)}
                        </h3>

                        <p>
                            ${escapeHTML(message.sender_email)}
                        </p>

                        <p>
                            <strong>
                                ${escapeHTML(message.subject || "No subject")}
                            </strong>
                        </p>

                        <p class="message-preview">
                            ${escapeHTML(
                                String(message.message || "").slice(0, 150)
                            )}
                        </p>

                        <span class="record-status ${status}">
                            ${escapeHTML(status.toUpperCase())}
                        </span>

                        <small>
                            ${escapeHTML(formatDate(message.created_at))}
                        </small>

                    </div>

                    <div class="record-item-actions">

                        <button
                            type="button"
                            class="btn-primary"
                            data-action="open"
                            data-id="${id}">
                            Open Message
                        </button>

                    </div>

                </article>
            `;
        }).join("");
    }

    /* =====================================================
       PAGINATION
    ===================================================== */

    function renderPagination(pagination = {}) {
        const totalPages = Math.max(
            1,
            Number(pagination.totalPages || 1)
        );

        if (totalPages <= 1) {
            el.pagination.innerHTML = "";
            return;
        }

        el.pagination.innerHTML = `
            <button
                type="button"
                class="btn-secondary"
                data-page="${currentPage - 1}"
                ${currentPage <= 1 ? "disabled" : ""}>
                Previous
            </button>

            <span>
                Page ${currentPage} of ${totalPages}
            </span>

            <button
                type="button"
                class="btn-secondary"
                data-page="${currentPage + 1}"
                ${currentPage >= totalPages ? "disabled" : ""}>
                Next
            </button>
        `;
    }

    /* =====================================================
       LOAD INBOX
    ===================================================== */

    async function loadMessages() {
        if (isLoading) return;

        isLoading = true;
        el.list.innerHTML = "<p>Loading messages...</p>";

        try {
            const params = new URLSearchParams({
                page: String(currentPage),
                limit: String(pageSize),
                search: el.search.value.trim(),
                status: el.filter.value
            });

            const result = await request(
                `/all?${params.toString()}`
            );

            const data = result.data || {};

            renderMessages(data.messages || []);
            renderPagination(data.pagination || {});

            await loadStatistics();

        } catch (error) {
            showListError(error.message || "Unable to load messages.");
            console.error("Messages loading error:", error);

        } finally {
            isLoading = false;
        }
    }

    /* =====================================================
       OPEN MESSAGE DETAILS
    ===================================================== */

    async function openMessage(id) {
        try {
            const result = await request(`/${id}`);

            // Supports either { data: message } or
            // { data: { message: message } } response shapes.
            const data = result.data || {};
            const message = data.message || data;

            if (!message || !message.id) {
                throw new Error("Message not found.");
            }

            currentMessageId = Number(message.id);

            el.name.textContent = message.sender_name || "";
            el.email.textContent = message.sender_email || "";
            el.subject.textContent = message.subject || "No subject";
            el.date.textContent = formatDate(message.created_at);
            el.status.textContent = message.status || "";
            el.message.textContent = message.message || "";

            el.reply.value = "";
            el.feedback.textContent = "";
            el.feedback.className = "form-message";

            el.details.hidden = false;

            el.archive.hidden = message.status === "archived";

            el.sendReply.disabled = false;
            el.sendReply.textContent = "Send Reply";

            el.details.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

            // Opening an unread message may automatically mark it read.
            await loadMessages();

        } catch (error) {
            alert(error.message || "Unable to open this message.");
            console.error("Open message error:", error);
        }
    }

    /* =====================================================
       SEND EMAIL REPLY
    ===================================================== */

    async function sendReply() {
        if (!currentMessageId) {
            showFeedback("Please open a message first.", "error");
            return;
        }

        const reply = el.reply.value.trim();

        if (!reply) {
            showFeedback("Please enter your reply.", "error");
            return;
        }

        if (!confirm("Send this reply to the visitor by email?")) {
            return;
        }

        el.sendReply.disabled = true;
        el.sendReply.textContent = "Sending...";

        try {
            const result = await request(
                `/${currentMessageId}/reply`,
                {
                    method: "POST",
                    body: JSON.stringify({ reply })
                }
            );

            showFeedback(
                result.message || "Reply sent successfully.",
                "success"
            );

            el.reply.value = "";

            await loadMessages();

            // Refresh status in the open detail panel.
            const updatedResult = await request(
                `/${currentMessageId}`
            );

            const data = updatedResult.data || {};
            const updatedMessage = data.message || data;

            if (updatedMessage && updatedMessage.id) {
                el.status.textContent = updatedMessage.status || "";
                el.archive.hidden =
                    updatedMessage.status === "archived";
            }

        } catch (error) {
            showFeedback(
                error.message || "Unable to send reply.",
                "error"
            );

            console.error("Reply error:", error);

        } finally {
            el.sendReply.disabled = false;
            el.sendReply.textContent = "Send Reply";
        }
    }

    /* =====================================================
       UPDATE MESSAGE STATUS
    ===================================================== */

    async function updateStatus(id, status) {
        await request(`/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status })
        });

        await loadMessages();
    }

    /* =====================================================
       ARCHIVE MESSAGE
    ===================================================== */

    async function archiveCurrentMessage() {
        if (!currentMessageId) return;

        if (!confirm("Archive this message?")) {
            return;
        }

        const id = currentMessageId;

        el.archive.disabled = true;

        try {
            await updateStatus(id, "archived");

            closeDetails();

        } catch (error) {
            alert(error.message || "Unable to archive message.");
            console.error("Archive error:", error);

        } finally {
            el.archive.disabled = false;
        }
    }

    /* =====================================================
       CLOSE DETAILS
    ===================================================== */

    function closeDetails() {
        currentMessageId = null;

        el.details.hidden = true;
        el.reply.value = "";

        el.feedback.textContent = "";
        el.feedback.className = "form-message";
    }

    /* =====================================================
       EVENT LISTENERS
    ===================================================== */

    function attachEvents() {

        // Open message
        el.list.addEventListener("click", event => {
            const button = event.target.closest(
                '[data-action="open"]'
            );

            if (!button) return;

            const id = Number(button.dataset.id);

            if (!Number.isInteger(id) || id <= 0) return;

            openMessage(id);
        });

        // Pagination
        el.pagination.addEventListener("click", event => {
            const button = event.target.closest("[data-page]");

            if (!button || button.disabled) return;

            const page = Number(button.dataset.page);

            if (!Number.isInteger(page) || page < 1) return;

            currentPage = page;
            loadMessages();
        });

        // Search
        el.search.addEventListener("input", () => {
            clearTimeout(searchTimer);

            searchTimer = setTimeout(() => {
                currentPage = 1;
                loadMessages();
            }, 350);
        });

        // Status filter
        el.filter.addEventListener("change", () => {
            currentPage = 1;
            loadMessages();
        });

        // Refresh inbox
        el.refresh.addEventListener("click", () => {
            currentPage = 1;
            loadMessages();
        });

        // Reply
        el.sendReply.addEventListener("click", sendReply);

        // Archive
        el.archive.addEventListener(
            "click",
            archiveCurrentMessage
        );

        // Close details
        el.close.addEventListener("click", closeDetails);

        // Logout
        el.logout.addEventListener("click", () => {
            API.logout();
            window.location.href = "login.html";
        });
    }

    /* =====================================================
       START
    ===================================================== */

    initialize();

})();
