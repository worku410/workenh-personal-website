
/* =====================================================
   WORKENH POETRY MANAGEMENT
   Secure Admin CRUD Management
===================================================== */

(() => {
    "use strict";

    const API_BASE = "/api/poems";

    const elements = {
        form: document.getElementById("poemForm"),
        formCard: document.getElementById("poemFormCard"),
        formTitle: document.getElementById("formTitle"),

        title: document.getElementById("title"),
        language: document.getElementById("language"),
        content: document.getElementById("content"),
        translation: document.getElementById("translation"),
        coverImage: document.getElementById("cover_image"),
        displayOrder: document.getElementById("display_order"),
        status: document.getElementById("status"),

        message: document.getElementById("poemFormMessage"),
        list: document.getElementById("poemList"),
        search: document.getElementById("poemSearch"),
        filter: document.getElementById("statusFilter"),
        pagination: document.getElementById("poemPagination"),

        total: document.getElementById("totalPoems"),
        published: document.getElementById("publishedPoems"),
        drafts: document.getElementById("draftPoems"),

        save: document.getElementById("savePoemButton"),
        newButton: document.getElementById("newPoemButton"),
        cancelButton: document.getElementById("cancelPoemButton"),
        logout: document.getElementById("logoutButton")
    };

    let editingId = null;
    let currentPage = 1;

    const pageSize = 10;
    let searchTimer = null;

    /* =====================================================
       INITIALIZATION
    ===================================================== */

    function initialize() {
        if (typeof API === "undefined") {
            console.error("API helper is not loaded.");
            showListError("API configuration is missing. Please reload the page.");
            return;
        }

        const requiredElements = [
            "form",
            "formCard",
            "formTitle",
            "title",
            "language",
            "content",
            "translation",
            "coverImage",
            "displayOrder",
            "status",
            "message",
            "list",
            "search",
            "filter",
            "pagination",
            "total",
            "published",
            "drafts",
            "save",
            "newButton",
            "cancelButton",
            "logout"
        ];

        const missing = requiredElements.filter(
            key => !elements[key]
        );

        if (missing.length) {
            console.error("Missing poetry page elements:", missing);
            return;
        }

        if (!API.isAuthenticated()) {
            redirectToLogin();
            return;
        }

        attachEvents();
        loadPoems();
    }

    /* =====================================================
       AUTHENTICATION
    ===================================================== */

    function redirectToLogin() {
        API.logout();
        window.location.href = "login.html";
    }

    /* =====================================================
       API REQUEST HANDLER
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
            const message = String(error.message || "").toLowerCase();

            if (
                message.includes("unauthorized") ||
                message.includes("token") ||
                message.includes("session expired") ||
                message.includes("forbidden") ||
                message.includes("authentication")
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
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function notify(message, type = "success") {
        elements.message.textContent = message;
        elements.message.className = `form-message ${type}`;
    }

    function showListError(message) {
        if (!elements.list) return;

        elements.list.innerHTML = `
            <p class="error-message">
                ${escapeHTML(message)}
            </p>
        `;
    }

    function getErrorMessage(error) {
        return error?.message || "Something went wrong. Please try again.";
    }

    /* =====================================================
       FORM MANAGEMENT
    ===================================================== */

    function resetForm() {
        elements.form.reset();

        editingId = null;

        elements.formTitle.textContent = "Add New Poem";
        elements.save.textContent = "Save Poem";

        elements.status.value = "draft";
        elements.displayOrder.value = "0";
        elements.language.value = "Amharic";

        elements.save.disabled = false;

        elements.message.textContent = "";
        elements.message.className = "form-message";
    }

    function openForm() {
        elements.formCard.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        elements.title.focus();
    }

    function setSavingState(isSaving) {
        elements.save.disabled = isSaving;

        if (isSaving) {
            elements.save.textContent = "Saving...";
        } else {
            elements.save.textContent = editingId
                ? "Update Poem"
                : "Save Poem";
        }
    }

    /* =====================================================
       STATISTICS
    ===================================================== */

    function renderStats(statistics = {}) {
        elements.total.textContent =
            Number(statistics.total || 0);

        elements.published.textContent =
            Number(statistics.published || 0);

        elements.drafts.textContent =
            Number(statistics.drafts || 0);
    }

    /* =====================================================
       POEM LIST
    ===================================================== */

    function renderPoems(poems = []) {
        if (!Array.isArray(poems) || poems.length === 0) {
            elements.list.innerHTML = `
                <div class="empty-state">
                    <h3>No poems found</h3>
                    <p>Add your first poem to begin your collection.</p>
                </div>
            `;
            return;
        }

        elements.list.innerHTML = poems.map(poem => {
            const isPublished = poem.status === "published";

            const status = isPublished
                ? "Published"
                : "Draft";

            const id = Number(poem.id);

            return `
                <article class="record-item">

                    <div class="record-item-content">

                        <h3>${escapeHTML(poem.title)}</h3>

                        <p>
                            ${escapeHTML(poem.language || "Amharic")}
                            · Order: ${Number(poem.display_order || 0)}
                        </p>

                        <p class="poem-preview">
                            ${escapeHTML(
                                String(poem.content || "").slice(0, 180)
                            )}
                        </p>

                        <span class="record-status ${
                            isPublished ? "published" : "draft"
                        }">
                            ${status}
                        </span>

                    </div>

                    <div class="record-item-actions">

                        <button
                            type="button"
                            class="btn-secondary"
                            data-action="edit"
                            data-id="${id}">
                            Edit
                        </button>

                        <button
                            type="button"
                            class="btn-secondary"
                            data-action="toggle"
                            data-id="${id}"
                            data-status="${escapeHTML(poem.status)}">

                            ${isPublished ? "Move to Draft" : "Publish"}

                        </button>

                        <button
                            type="button"
                            class="btn-danger"
                            data-action="delete"
                            data-id="${id}">
                            Delete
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
            elements.pagination.innerHTML = "";
            return;
        }

        elements.pagination.innerHTML = `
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
       LOAD POEMS
    ===================================================== */

    async function loadPoems() {
        elements.list.innerHTML = "<p>Loading poems...</p>";

        try {
            const params = new URLSearchParams({
                page: String(currentPage),
                limit: String(pageSize),
                search: elements.search.value.trim(),
                status: elements.filter.value
            });

            const result = await request(
                `/admin/all?${params.toString()}`
            );

            const data = result.data || {};

            renderStats(data.statistics || {});
            renderPoems(data.poems || []);
            renderPagination(data.pagination || {});

        } catch (error) {
            showListError(getErrorMessage(error));
        }
    }

    /* =====================================================
       SAVE POEM
    ===================================================== */

    async function savePoem(event) {
        event.preventDefault();

        const payload = {
            title: elements.title.value.trim(),
            language: elements.language.value.trim(),
            content: elements.content.value.trim(),
            translation: elements.translation.value.trim(),
            cover_image: elements.coverImage.value.trim(),
            display_order: Number(elements.displayOrder.value || 0),
            status: elements.status.value
        };

        if (!payload.title || !payload.content) {
            notify(
                "Poem title and content are required.",
                "error"
            );
            return;
        }

        if (
            !Number.isInteger(payload.display_order) ||
            payload.display_order < 0
        ) {
            notify(
                "Display order must be a valid non-negative number.",
                "error"
            );
            return;
        }

        const wasEditing = editingId !== null;
        const targetId = editingId;

        setSavingState(true);

        try {
            if (wasEditing) {
                await request(`/${targetId}`, {
                    method: "PUT",
                    body: JSON.stringify(payload)
                });

                notify("Poem updated successfully.");
            } else {
                await request("/", {
                    method: "POST",
                    body: JSON.stringify(payload)
                });

                notify("Poem created successfully.");
            }

            resetForm();

            currentPage = 1;

            await loadPoems();

        } catch (error) {
            notify(getErrorMessage(error), "error");
        } finally {
            setSavingState(false);
        }
    }

    /* =====================================================
       EDIT POEM
    ===================================================== */

    async function editPoem(id) {
        try {
            /*
             * The public GET /:id endpoint only returns
             * published poems. Therefore, use the admin
             * collection endpoint to retrieve the record.
             *
             * Request a large page and search by ID locally.
             * This avoids depending on the current list filter.
             */

            const result = await request(
                `/admin/all?page=1&limit=1000`
            );

            const poems = result.data?.poems || [];

            const poem = poems.find(
                item => Number(item.id) === Number(id)
            );

            if (!poem) {
                throw new Error(
                    "Poem not found. Refresh the list and try again."
                );
            }

            editingId = Number(id);

            elements.title.value = poem.title || "";
            elements.language.value = poem.language || "Amharic";
            elements.content.value = poem.content || "";
            elements.translation.value = poem.translation || "";
            elements.coverImage.value = poem.cover_image || "";

            elements.displayOrder.value =
                poem.display_order ?? 0;

            elements.status.value =
                poem.status || "draft";

            elements.formTitle.textContent = "Edit Poem";
            elements.save.textContent = "Update Poem";

            elements.message.textContent = "";
            elements.message.className = "form-message";

            openForm();

        } catch (error) {
            alert(getErrorMessage(error));
        }
    }

    /* =====================================================
       PUBLISH / MOVE TO DRAFT
    ===================================================== */

    async function toggleStatus(id, currentStatus) {
        const nextStatus = currentStatus === "published"
            ? "draft"
            : "published";

        const confirmation = nextStatus === "published"
            ? "Publish this poem?"
            : "Move this poem back to drafts?";

        if (!confirm(confirmation)) return;

        try {
            await request(`/${id}/status`, {
                method: "PATCH",
                body: JSON.stringify({
                    status: nextStatus
                })
            });

            await loadPoems();

        } catch (error) {
            alert(getErrorMessage(error));
        }
    }

    /* =====================================================
       DELETE POEM
    ===================================================== */

    async function deletePoem(id) {
        if (!confirm("Permanently delete this poem?")) {
            return;
        }

        try {
            await request(`/${id}`, {
                method: "DELETE"
            });

            if (editingId === Number(id)) {
                resetForm();
            }

            await loadPoems();

        } catch (error) {
            alert(getErrorMessage(error));
        }
    }

    /* =====================================================
       EVENT LISTENERS
    ===================================================== */

    function attachEvents() {

        elements.form.addEventListener(
            "submit",
            savePoem
        );

        elements.newButton.addEventListener("click", () => {
            resetForm();
            openForm();
        });

        elements.cancelButton.addEventListener(
            "click",
            resetForm
        );

        elements.search.addEventListener("input", () => {
            clearTimeout(searchTimer);

            searchTimer = setTimeout(() => {
                currentPage = 1;
                loadPoems();
            }, 350);
        });

        elements.filter.addEventListener("change", () => {
            currentPage = 1;
            loadPoems();
        });

        elements.list.addEventListener("click", event => {
            const button = event.target.closest("[data-action]");

            if (!button) return;

            const id = Number(button.dataset.id);

            if (!Number.isInteger(id) || id <= 0) {
                return;
            }

            const action = button.dataset.action;

            if (action === "edit") {
                editPoem(id);
            }

            if (action === "toggle") {
                toggleStatus(id, button.dataset.status);
            }

            if (action === "delete") {
                deletePoem(id);
            }
        });

        elements.pagination.addEventListener("click", event => {
            const button = event.target.closest("[data-page]");

            if (!button || button.disabled) return;

            const nextPage = Number(button.dataset.page);

            if (
                !Number.isInteger(nextPage) ||
                nextPage < 1
            ) {
                return;
            }

            currentPage = nextPage;
            loadPoems();
        });

        elements.logout.addEventListener("click", () => {
            API.logout();
            window.location.href = "login.html";
        });
    }

    /* =====================================================
       START
    ===================================================== */

    initialize();

})();
