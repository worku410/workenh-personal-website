
"use strict";

document.addEventListener("DOMContentLoaded", () => {

    const token = localStorage.getItem("workenh_admin_token");

    if (!token) {
        window.location.href = "/admin/login.html";
        return;
    }

    const API = "/api/projects";

    const form = document.getElementById("projectForm");
    const list = document.getElementById("projectsList");
    const message = document.getElementById("formMessage");
    const search = document.getElementById("projectSearch");
    const statusFilter = document.getElementById("statusFilter");
    const count = document.getElementById("projectCount");
    const saveButton = document.getElementById("saveProject");
    const cancelButton = document.getElementById("cancelEdit");
    const formTitle = document.getElementById("formTitle");

    let projects = [];
    let editingId = null;

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    async function request(url, options = {}) {

        const response = await fetch(url, {
            ...options,
            headers: {
                ...(options.body ? {
                    "Content-Type": "application/json"
                } : {}),
                Authorization: `Bearer ${token}`,
                ...options.headers
            }
        });

        const result = await response.json().catch(() => ({}));

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("workenh_admin_token");
            localStorage.removeItem("workenh_admin");
            window.location.href = "/admin/login.html";
            throw new Error("Session expired. Please log in again.");
        }

        if (!response.ok || result.success === false) {
            throw new Error(result.message || "Request failed.");
        }

        return result;
    }

    function showMessage(text, type = "success") {
        message.textContent = text;
        message.className = `record-message ${type}`;
    }

    function collectFormData() {

        return {
            project_title: form.project_title.value.trim(),
            category: form.category.value.trim(),
            short_description: form.short_description.value.trim(),
            full_description: form.full_description.value.trim(),
            technologies: form.technologies.value.trim(),
            project_image: form.project_image.value.trim(),
            project_url: form.project_url.value.trim(),
            github_url: form.github_url.value.trim(),
            completion_date: form.completion_date.value || null,
            featured: form.featured.checked,
            status: form.status.value,
            display_order: Number(form.display_order.value || 0)
        };
    }

    function resetForm() {

        form.reset();

        editingId = null;

        form.status.value = "draft";
        form.display_order.value = 0;

        formTitle.textContent = "Add New Project";
        saveButton.textContent = "Save Project";
        cancelButton.hidden = true;

        showMessage("");
    }

    function renderProjects() {

        const keyword = search.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value;

        const filtered = projects.filter(project => {

            const matchesSearch = Object.values(project).some(value =>
                String(value ?? "").toLowerCase().includes(keyword)
            );

            const matchesStatus =
                !selectedStatus || project.status === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        count.textContent = `${filtered.length} project(s)`;

        if (!filtered.length) {
            list.innerHTML = `
                <div class="records-empty">
                    <h3>No projects found</h3>
                    <p>Add a project or adjust your search.</p>
                </div>
            `;
            return;
        }

        list.innerHTML = filtered.map(project => {

            const status = project.status || "draft";
            const featured = Number(project.featured) === 1 ||
                             project.featured === true;

            return `
                <article class="record-card">

                    <div class="record-card-main">
                        <div>

                            <span class="record-id">
                                PROJECT #${escapeHTML(project.id)}
                            </span>

                            <h3>${escapeHTML(project.project_title)}</h3>

                            <p class="record-subtitle">
                                ${escapeHTML(project.category || "General Project")}
                            </p>

                            <p class="record-details">
                                ${escapeHTML(project.short_description || "")}
                            </p>

                            <p class="record-details">
                                ${featured ? "★ Featured" : ""}
                                ${featured ? " · " : ""}
                                Order: ${escapeHTML(project.display_order ?? 0)}
                            </p>

                        </div>

                        <span class="record-status ${
                            status === "published" ? "published" : "private"
                        }">
                            ${escapeHTML(status.toUpperCase())}
                        </span>
                    </div>

                    <div class="record-actions">

                        <button class="record-btn edit"
                                data-action="edit"
                                data-id="${escapeHTML(project.id)}">
                            Edit
                        </button>

                        <button class="record-btn visibility"
                                data-action="publish"
                                data-id="${escapeHTML(project.id)}">
                            ${status === "published" ? "Make Draft" : "Publish"}
                        </button>

                        <button class="record-btn visibility"
                                data-action="feature"
                                data-id="${escapeHTML(project.id)}">
                            ${featured ? "Unfeature" : "Feature"}
                        </button>

                        ${status !== "archived" ? `
                            <button class="record-btn delete"
                                    data-action="archive"
                                    data-id="${escapeHTML(project.id)}">
                                Archive
                            </button>
                        ` : ""}

                    </div>
                </article>
            `;
        }).join("");
    }

    async function loadProjects() {

        list.innerHTML = `
            <p class="records-loading">Loading projects...</p>
        `;

        try {

            const result = await request(`${API}/admin/all?limit=100`);

            const data = result.data || {};

            projects = Array.isArray(data)
                ? data
                : Array.isArray(data.projects)
                    ? data.projects
                    : [];

            renderProjects();

        } catch (error) {

            list.innerHTML = `
                <p class="record-error">${escapeHTML(error.message)}</p>
            `;
        }
    }

    function editProject(id) {

        const project = projects.find(item =>
            Number(item.id) === Number(id)
        );

        if (!project) return;

        resetForm();

        editingId = Number(id);

        for (const field of [
            "project_title",
            "category",
            "short_description",
            "full_description",
            "technologies",
            "project_image",
            "project_url",
            "github_url",
            "completion_date",
            "status",
            "display_order"
        ]) {
            form.elements[field].value = project[field] ?? "";
        }

        form.featured.checked =
            Number(project.featured) === 1 ||
            project.featured === true;

        formTitle.textContent = "Edit Project";
        saveButton.textContent = "Update Project";
        cancelButton.hidden = false;

        document.getElementById("recordEditor").scrollIntoView({
            behavior: "smooth"
        });
    }

    async function updateProject(id, data) {

        await request(`${API}/${id}`, {
            method: "PUT",
            body: JSON.stringify(data)
        });

        await loadProjects();
    }

    async function handleAction(action, id) {

        const project = projects.find(item =>
            Number(item.id) === Number(id)
        );

        if (!project) return;

        try {

            if (action === "edit") {
                editProject(id);
                return;
            }

            if (action === "publish") {

                const newStatus =
                    project.status === "published" ? "draft" : "published";

                await updateProject(id, { status: newStatus });
                showMessage(`Project ${newStatus} successfully.`);
            }

            if (action === "feature") {

                const featured =
                    !(Number(project.featured) === 1 ||
                      project.featured === true);

                await request(`${API}/${id}/featured`, {
                    method: "PATCH",
                    body: JSON.stringify({ featured })
                });

                await loadProjects();
                showMessage("Featured status updated.");
            }

            if (action === "archive") {

                if (!confirm(`Archive "${project.project_title}"?`)) {
                    return;
                }

                await request(`${API}/${id}/archive`, {
                    method: "PATCH"
                });

                await loadProjects();
                showMessage("Project archived successfully.");
            }

        } catch (error) {

            showMessage(error.message, "error");
        }
    }

    form.addEventListener("submit", async event => {

        event.preventDefault();

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {

            const data = collectFormData();

            if (!data.project_title) {
                throw new Error("Project title is required.");
            }

            if (!Number.isInteger(data.display_order) ||
                data.display_order < 0) {
                throw new Error("Display order must be a non-negative integer.");
            }

            const editing = editingId !== null;

            const url = editing ? `${API}/${editingId}` : API;

            await request(url, {
                method: editing ? "PUT" : "POST",
                body: JSON.stringify(data)
            });

            resetForm();
            await loadProjects();

            showMessage(
                editing
                    ? "Project updated successfully."
                    : "Project created successfully."
            );

        } catch (error) {

            showMessage(error.message, "error");

        } finally {

            saveButton.disabled = false;

            saveButton.textContent =
                editingId !== null ? "Update Project" : "Save Project";
        }
    });

    list.addEventListener("click", event => {

        const button = event.target.closest("[data-action]");

        if (!button) return;

        handleAction(button.dataset.action, button.dataset.id);
    });

    search.addEventListener("input", renderProjects);
    statusFilter.addEventListener("change", renderProjects);
    cancelButton.addEventListener("click", resetForm);

    loadProjects();

});
