
/**
 * ============================================================
 * WORKENH PERSONAL DIGITAL IDENTITY WEBSITE
 * ADMIN RECORD MANAGEMENT SYSTEM
 * ============================================================
 *
 * Supported modules:
 * 1. Education
 * 2. Experience
 * 3. Skills
 * 4. Training
 * 5. Certificates
 *
 * Features:
 * - Create records
 * - Edit records
 * - Delete records
 * - Publish / hide records
 * - Search records
 * - Protected admin requests
 * - Dynamic forms
 * - Input validation
 * - Safe HTML rendering
 * ============================================================
 */

"use strict";

document.addEventListener("DOMContentLoaded", () => {

    // ========================================================
    // AUTHENTICATION
    // ========================================================

    const token = localStorage.getItem("workenh_admin_token");
    const moduleName = document.body.dataset.module;

    if (!token) {
        window.location.href = "/admin/login.html";
        return;
    }

    // ========================================================
    // MODULE CONFIGURATIONS
    // ========================================================

    const configurations = {

        // ----------------------------------------------------
        // EDUCATION
        // ----------------------------------------------------

        education: {
            title: "Education Management",
            endpoint: "/api/education",
            collection: "education",
            singular: "Education",

            fields: [
                { name: "institution", label: "Institution", required: true },
                { name: "qualification", label: "Qualification / Degree", required: true },
                { name: "field_of_study", label: "Field of Study" },
                { name: "location", label: "Location" },
                { name: "start_date", label: "Start Date", type: "date" },
                { name: "end_date", label: "End Date", type: "date" },
                { name: "grade", label: "Grade / CGPA" },
                { name: "certificate_file", label: "Certificate File Path" },
                { name: "description", label: "Description", type: "textarea" },
                { name: "display_order", label: "Display Order", type: "number", value: 0 }
            ]
        },

        // ----------------------------------------------------
        // EXPERIENCE
        // ----------------------------------------------------

        experience: {
            title: "Experience Management",
            endpoint: "/api/experience",
            collection: "experiences",
            singular: "Experience",

            fields: [
                { name: "job_title", label: "Job Title", required: true },
                { name: "company_name", label: "Company Name", required: true },
                { name: "location", label: "Location" },

                {
                    name: "employment_type",
                    label: "Employment Type",
                    type: "select",
                    options: [
                        "Full-time",
                        "Part-time",
                        "Contract",
                        "Internship",
                        "Freelance",
                        "Other"
                    ]
                },

                { name: "start_date", label: "Start Date", type: "date" },
                { name: "end_date", label: "End Date", type: "date" },

                {
                    name: "is_current",
                    label: "Currently Working Here",
                    type: "checkbox"
                },

                {
                    name: "description",
                    label: "Responsibilities and Description",
                    type: "textarea"
                },

                { name: "display_order", label: "Display Order", type: "number", value: 0 }
            ]
        },

        // ----------------------------------------------------
        // SKILLS
        // ----------------------------------------------------

        skills: {
            title: "Skills Management",
            endpoint: "/api/skills",
            collection: "skills",
            singular: "Skill",

            fields: [
                { name: "skill_name", label: "Skill Name", required: true },
                { name: "category", label: "Category" },

                {
                    name: "proficiency_level",
                    label: "Proficiency Level",
                    type: "select",
                    options: [
                        "beginner",
                        "intermediate",
                        "advanced",
                        "expert"
                    ],
                    value: "intermediate"
                },

                {
                    name: "description",
                    label: "Description",
                    type: "textarea"
                },

                { name: "display_order", label: "Display Order", type: "number", value: 0 }
            ]
        },

        // ----------------------------------------------------
        // TRAINING
        // ----------------------------------------------------

        training: {
            title: "Training Management",
            endpoint: "/api/trainings",
            collection: "trainings",
            singular: "Training",

            fields: [
                {
                    name: "training_title",
                    label: "Training Title",
                    required: true
                },

                {
                    name: "provider",
                    label: "Training Provider / Organization"
                },

                {
                    name: "category",
                    label: "Category"
                },

                {
                    name: "completion_date",
                    label: "Completion Date",
                    type: "date"
                },

                {
                    name: "description",
                    label: "Description",
                    type: "textarea"
                },

                {
                    name: "certificate_file",
                    label: "Certificate File Path"
                },

                {
                    name: "display_order",
                    label: "Display Order",
                    type: "number",
                    value: 0
                }
            ]
        },

        // ----------------------------------------------------
        // CERTIFICATES
        // ----------------------------------------------------

        certificates: {
            title: "Certificates Management",
            endpoint: "/api/certificates",
            collection: "records",
            singular: "Certificate",

            fields: [
                {
                    name: "certificate_title",
                    label: "Certificate Title",
                    required: true
                },

                {
                    name: "issuing_organization",
                    label: "Issuing Organization"
                },

                {
                    name: "certificate_number",
                    label: "Certificate Number"
                },

                {
                    name: "issue_date",
                    label: "Issue Date",
                    type: "date"
                },

                {
                    name: "expiry_date",
                    label: "Expiry Date",
                    type: "date"
                },

                {
                    name: "certificate_image",
                    label: "Certificate Image Path"
                },

                {
                    name: "certificate_file",
                    label: "Certificate PDF Path"
                },

                {
                    name: "description",
                    label: "Description",
                    type: "textarea"
                },

                {
                    name: "display_order",
                    label: "Display Order",
                    type: "number",
                    value: 0
                }
            ]
        }

    };

    const config = configurations[moduleName];

    if (!config) {
        document.body.innerHTML = "<h2>Invalid management page.</h2>";
        return;
    }

    // ========================================================
    // DOM ELEMENTS
    // ========================================================

    const form = document.getElementById("recordForm");
    const fieldsContainer = document.getElementById("recordFields");
    const recordsContainer = document.getElementById("recordsList");
    const message = document.getElementById("formMessage");
    const formTitle = document.getElementById("formTitle");
    const submitButton = document.getElementById("saveRecord");
    const cancelButton = document.getElementById("cancelEdit");
    const searchInput = document.getElementById("recordSearch");
    const countLabel = document.getElementById("recordCount");
    const pageHeading = document.getElementById("pageHeading");

    if (
        !form ||
        !fieldsContainer ||
        !recordsContainer ||
        !message ||
        !formTitle ||
        !submitButton ||
        !cancelButton ||
        !searchInput ||
        !countLabel ||
        !pageHeading
    ) {
        console.error("Admin record page is missing required HTML elements.");
        return;
    }

    let records = [];
    let editingId = null;

    // ========================================================
    // FORM ELEMENT HELPER
    // ========================================================

    function getInput(name) {
        return form.elements.namedItem(name);
    }

    // ========================================================
    // BOOLEAN HELPER
    // ========================================================

    function isChecked(value) {
        return (
            value === true ||
            value === 1 ||
            value === "1" ||
            value === "true"
        );
    }

    // ========================================================
    // API REQUEST HANDLER
    // ========================================================

    async function request(url, options = {}) {

        const response = await fetch(url, {
            ...options,

            headers: {
                ...(options.body
                    ? { "Content-Type": "application/json" }
                    : {}),

                Authorization: `Bearer ${token}`,

                ...options.headers
            }
        });

        const result = await response.json().catch(() => ({}));

        if (response.status === 401 || response.status === 403) {

            localStorage.removeItem("workenh_admin_token");
            localStorage.removeItem("workenh_admin");

            window.location.href = "/admin/login.html";

            throw new Error(
                "Your session has expired. Please log in again."
            );
        }

        if (!response.ok || result.success === false) {

            throw new Error(
                result.message || "The request could not be completed."
            );
        }

        return result;
    }

    // ========================================================
    // HTML ESCAPING
    // ========================================================

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    // ========================================================
    // DATE HELPERS
    // ========================================================

    function normalizeDate(value) {

        if (!value) return "";

        return String(value).slice(0, 10);
    }

    function formatDate(value) {

        if (!value) return "Not specified";

        const normalized = normalizeDate(value);
        const date = new Date(`${normalized}T00:00:00`);

        if (Number.isNaN(date.getTime())) {
            return String(value);
        }

        return date.toLocaleDateString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    }

    // ========================================================
    // FORM MESSAGES
    // ========================================================

    function showMessage(text, type = "success") {

        message.textContent = text;
        message.className = `record-message ${type}`;
    }

    // ========================================================
    // GENERATE FORM FIELDS
    // ========================================================

    function renderForm() {

        fieldsContainer.innerHTML = config.fields.map(field => {

            const id = `field_${field.name}`;
            const label = escapeHTML(field.label);

            // TEXTAREA

            if (field.type === "textarea") {

                return `
                    <div class="record-field full-width">

                        <label for="${id}">
                            ${label}
                        </label>

                        <textarea
                            id="${id}"
                            name="${field.name}"
                            rows="4"
                        ></textarea>

                    </div>
                `;
            }

            // SELECT

            if (field.type === "select") {

                const options = (field.options || []).map(option => {

                    const selected =
                        field.value !== undefined &&
                        field.value === option
                            ? "selected"
                            : "";

                    return `
                        <option value="${escapeHTML(option)}" ${selected}>
                            ${escapeHTML(option)}
                        </option>
                    `;

                }).join("");

                return `
                    <div class="record-field">

                        <label for="${id}">
                            ${label}
                        </label>

                        <select
                            id="${id}"
                            name="${field.name}"
                            ${field.required ? "required" : ""}
                        >
                            ${options}
                        </select>

                    </div>
                `;
            }

            // CHECKBOX

            if (field.type === "checkbox") {

                return `
                    <div class="record-field checkbox-field">

                        <label>

                            <input
                                type="checkbox"
                                id="${id}"
                                name="${field.name}"
                                ${field.value ? "checked" : ""}
                            >

                            ${label}

                        </label>

                    </div>
                `;
            }

            // STANDARD INPUT

            return `
                <div class="record-field">

                    <label for="${id}">
                        ${label}${field.required ? " *" : ""}
                    </label>

                    <input
                        id="${id}"
                        name="${field.name}"
                        type="${field.type || "text"}"
                        ${field.required ? "required" : ""}
                        ${field.type === "number" ? 'min="0" step="1"' : ""}
                        ${field.value !== undefined ? `value="${escapeHTML(field.value)}"` : ""}
                    >

                </div>
            `;

        }).join("") + `

            <div class="record-field checkbox-field">

                <label>

                    <input
                        type="checkbox"
                        id="is_published"
                        name="is_published"
                        checked
                    >

                    Publish this record on the public website

                </label>

            </div>
        `;

        // CURRENT POSITION HANDLING

        const currentCheckbox = getInput("is_current");
        const endDate = getInput("end_date");

        if (currentCheckbox && endDate) {

            currentCheckbox.addEventListener("change", () => {

                if (currentCheckbox.checked) {
                    endDate.value = "";
                    endDate.disabled = true;
                } else {
                    endDate.disabled = false;
                }

            });
        }
    }

    // ========================================================
    // COLLECT FORM DATA
    // ========================================================

    function getFormData() {

        const data = {};

        for (const field of config.fields) {

            const input = getInput(field.name);

            if (!input) continue;

            if (field.type === "checkbox") {

                data[field.name] = input.checked;

            } else if (field.type === "number") {

                data[field.name] = input.value === ""
                    ? 0
                    : Number(input.value);

            } else {

                data[field.name] = input.value.trim();
            }
        }

        const publishInput = getInput("is_published");

        data.is_published = publishInput
            ? publishInput.checked
            : true;

        if (moduleName === "experience" && data.is_current) {
            data.end_date = "";
        }

        return data;
    }

    // ========================================================
    // RESET FORM
    // ========================================================

    function resetForm() {

        form.reset();

        editingId = null;

        formTitle.textContent = `Add New ${config.singular}`;
        submitButton.textContent = "Save Record";

        cancelButton.hidden = true;

        const endDate = getInput("end_date");

        if (endDate) {
            endDate.disabled = false;
        }

        showMessage("");
    }

    // ========================================================
    // RECORD TITLES
    // ========================================================

    function recordTitle(record) {

        if (moduleName === "education") {
            return record.qualification;
        }

        if (moduleName === "experience") {
            return record.job_title;
        }

        if (moduleName === "training") {
            return record.training_title;
        }

        if (moduleName === "certificates") {
            return record.certificate_title;
        }

        return record.skill_name;
    }

    // ========================================================
    // RECORD SUBTITLES
    // ========================================================

    function recordSubtitle(record) {

        if (moduleName === "education") {
            return record.institution;
        }

        if (moduleName === "experience") {
            return record.company_name;
        }

        if (moduleName === "training") {
            return record.provider || record.category || "Professional Training";
        }

        if (moduleName === "certificates") {
            return record.issuing_organization || "Professional Certificate";
        }

        return record.category || "General Skill";
    }

    // ========================================================
    // RENDER RECORDS
    // ========================================================

    function renderRecords() {

        const keyword = searchInput.value.trim().toLowerCase();

        const filtered = records.filter(record => {

            if (!keyword) return true;

            return Object.values(record).some(value =>
                String(value ?? "").toLowerCase().includes(keyword)
            );

        });

        countLabel.textContent = `${filtered.length} record(s)`;

        if (!filtered.length) {

            recordsContainer.innerHTML = `
                <div class="records-empty">

                    <h3>No records found</h3>

                    <p>
                        Add a new record or change your search.
                    </p>

                </div>
            `;

            return;
        }

        recordsContainer.innerHTML = filtered.map(record => {

            const published = isChecked(record.is_published);

            let details = "";

            // EDUCATION DETAILS

            if (moduleName === "education") {

                details = [
                    record.field_of_study,
                    record.location,
                    `${formatDate(record.start_date)} – ${formatDate(record.end_date)}`
                ].filter(Boolean).join(" · ");

            }

            // EXPERIENCE DETAILS

            else if (moduleName === "experience") {

                details = [
                    record.company_name,
                    record.location,
                    record.employment_type,
                    isChecked(record.is_current) ? "Current position" : ""
                ].filter(Boolean).join(" · ");

            }

            // TRAINING DETAILS

            else if (moduleName === "training") {

                details = [
                    record.category,
                    record.completion_date
                        ? `Completed: ${formatDate(record.completion_date)}`
                        : ""
                ].filter(Boolean).join(" · ");

            }

            // CERTIFICATE DETAILS

            else if (moduleName === "certificates") {

                details = [
                    record.certificate_number,
                    record.issue_date
                        ? `Issued: ${formatDate(record.issue_date)}`
                        : "",
                    record.expiry_date
                        ? `Expires: ${formatDate(record.expiry_date)}`
                        : ""
                ].filter(Boolean).join(" · ");

            }

            // SKILLS DETAILS

            else {

                details = [
                    record.category,
                    record.proficiency_level
                ].filter(Boolean).join(" · ");

            }

            return `

                <article class="record-card">

                    <div class="record-card-main">

                        <div>

                            <span class="record-id">
                                RECORD #${escapeHTML(record.id)}
                            </span>

                            <h3>
                                ${escapeHTML(recordTitle(record))}
                            </h3>

                            <p class="record-subtitle">
                                ${escapeHTML(recordSubtitle(record))}
                            </p>

                            <p class="record-details">
                                ${escapeHTML(details)}
                            </p>

                        </div>

                        <span class="record-status ${published ? "published" : "private"}">
                            ${published ? "Published" : "Private"}
                        </span>

                    </div>

                    <div class="record-actions">

                        <button
                            type="button"
                            class="record-btn edit"
                            data-action="edit"
                            data-id="${escapeHTML(record.id)}"
                        >
                            Edit
                        </button>

                        <button
                            type="button"
                            class="record-btn visibility"
                            data-action="visibility"
                            data-id="${escapeHTML(record.id)}"
                        >
                            ${published ? "Make Private" : "Publish"}
                        </button>

                        <button
                            type="button"
                            class="record-btn delete"
                            data-action="delete"
                            data-id="${escapeHTML(record.id)}"
                        >
                            Delete
                        </button>

                    </div>

                </article>

            `;

        }).join("");
    }

    // ========================================================
    // LOAD RECORDS
    // ========================================================

    async function loadRecords() {

        recordsContainer.innerHTML = `
            <p class="records-loading">Loading records...</p>
        `;

        try {

            const result = await request(
                `${config.endpoint}/admin/all?limit=100`
            );

            const payload = result.data ?? {};

            if (Array.isArray(payload)) {

                records = payload;

            } else {

                const collection =
                    payload[config.collection] ??
                    payload.education ??
                    payload.experiences ??
                    payload.skills ??
                    payload.trainings ??
                    payload.records ??
                    payload.items ??
                    [];

                records = Array.isArray(collection)
                    ? collection
                    : [];
            }

            renderRecords();

        } catch (error) {

            recordsContainer.innerHTML = `
                <p class="record-error">
                    ${escapeHTML(error.message)}
                </p>
            `;

        }
    }

    // ========================================================
    // EDIT RECORD
    // ========================================================

    function editRecord(id) {

        const record = records.find(
            item => Number(item.id) === Number(id)
        );

        if (!record) return;

        resetForm();

        editingId = Number(id);

        for (const field of config.fields) {

            const input = getInput(field.name);

            if (!input) continue;

            if (field.type === "checkbox") {

                input.checked = isChecked(record[field.name]);

            } else if (field.type === "date") {

                input.value = normalizeDate(record[field.name]);

            } else {

                input.value = record[field.name] ?? "";
            }
        }

        const publishInput = getInput("is_published");

        if (publishInput) {
            publishInput.checked = isChecked(record.is_published);
        }

        // CURRENT POSITION HANDLING

        const endDate = getInput("end_date");
        const currentCheckbox = getInput("is_current");

        if (endDate && currentCheckbox) {
            endDate.disabled = currentCheckbox.checked;
        }

        formTitle.textContent = `Edit ${config.singular}`;
        submitButton.textContent = "Update Record";

        cancelButton.hidden = false;

        const editor = document.getElementById("recordEditor");

        if (editor) {
            editor.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    }

    // ========================================================
    // CHANGE PUBLICATION STATUS
    // ========================================================

    async function changeVisibility(id) {

        const record = records.find(
            item => Number(item.id) === Number(id)
        );

        if (!record) return;

        const currentlyPublished = isChecked(record.is_published);

        try {

            await request(`${config.endpoint}/${id}/visibility`, {

                method: "PATCH",

                body: JSON.stringify({
                    is_published: !currentlyPublished
                })

            });

            await loadRecords();

            showMessage(
                currentlyPublished
                    ? `${config.singular} made private successfully.`
                    : `${config.singular} published successfully.`
            );

        } catch (error) {

            alert(error.message);
        }
    }

    // ========================================================
    // DELETE RECORD
    // ========================================================

    async function deleteRecord(id) {

        const record = records.find(
            item => Number(item.id) === Number(id)
        );

        if (!record) return;

        if (!confirm(
            `Permanently delete "${recordTitle(record)}"?`
        )) {
            return;
        }

        try {

            await request(`${config.endpoint}/${id}`, {
                method: "DELETE"
            });

            if (editingId === Number(id)) {
                resetForm();
            }

            await loadRecords();

            showMessage(
                `${config.singular} deleted successfully.`
            );

        } catch (error) {

            alert(error.message);
        }
    }

    // ========================================================
    // SAVE / UPDATE RECORD
    // ========================================================

    form.addEventListener("submit", async event => {

        event.preventDefault();

        const isEditing = editingId !== null;

        submitButton.disabled = true;
        submitButton.textContent = "Saving...";

        try {

            const data = getFormData();

            const url = isEditing
                ? `${config.endpoint}/${editingId}`
                : config.endpoint;

            await request(url, {

                method: isEditing ? "PUT" : "POST",

                body: JSON.stringify(data)

            });

            const action = isEditing ? "updated" : "created";

            resetForm();

            await loadRecords();

            showMessage(
                `${config.singular} ${action} successfully.`
            );

        } catch (error) {

            showMessage(error.message, "error");

        } finally {

            submitButton.disabled = false;

            submitButton.textContent =
                editingId !== null
                    ? "Update Record"
                    : "Save Record";
        }

    });

    // ========================================================
    // RECORD ACTION BUTTONS
    // ========================================================

    recordsContainer.addEventListener("click", event => {

        const button = event.target.closest("[data-action]");

        if (!button) return;

        const { action, id } = button.dataset;

        if (action === "edit") {
            editRecord(id);
        }

        if (action === "visibility") {
            changeVisibility(id);
        }

        if (action === "delete") {
            deleteRecord(id);
        }

    });

    // ========================================================
    // SEARCH
    // ========================================================

    searchInput.addEventListener("input", renderRecords);

    // ========================================================
    // CANCEL EDITING
    // ========================================================

    cancelButton.addEventListener("click", resetForm);

    // ========================================================
    // INITIALIZE MODULE
    // ========================================================

    pageHeading.textContent = config.title;

    renderForm();

    loadRecords();

});
