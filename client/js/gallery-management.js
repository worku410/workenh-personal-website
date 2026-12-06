
/**
 * ============================================================
 * WORKENH PERSONAL DIGITAL IDENTITY WEBSITE
 * GALLERY MANAGEMENT
 * ============================================================
 *
 * Features:
 * - Upload gallery images
 * - Create gallery records
 * - Edit gallery records
 * - Delete gallery records
 * - Publish / hide images
 * - Search and filter
 * - Image previews
 * - Protected admin requests
 * ============================================================
 */

"use strict";

document.addEventListener("DOMContentLoaded", () => {

    // ========================================================
    // AUTHENTICATION
    // ========================================================

    const token = localStorage.getItem("workenh_admin_token");

    if (!token) {
        window.location.href = "/admin/login.html";
        return;
    }

    // ========================================================
    // CONFIGURATION
    // ========================================================

    const API_URL = "/api/gallery";

    const form = document.getElementById("galleryForm");
    const titleInput = document.getElementById("title");
    const categoryInput = document.getElementById("category");
    const descriptionInput = document.getElementById("description");
    const altTextInput = document.getElementById("alt_text");
    const displayOrderInput = document.getElementById("display_order");
    const imageInput = document.getElementById("galleryImage");
    const publishedInput = document.getElementById("is_published");

    const preview = document.getElementById("galleryPreview");
    const galleryList = document.getElementById("galleryList");
    const message = document.getElementById("formMessage");

    const formTitle = document.getElementById("formTitle");
    const saveButton = document.getElementById("saveGallery");
    const cancelButton = document.getElementById("cancelGalleryEdit");

    const searchInput = document.getElementById("gallerySearch");
    const visibilityFilter = document.getElementById("visibilityFilter");
    const categoryFilter = document.getElementById("categoryFilter");
    const countLabel = document.getElementById("galleryCount");

    if (
        !form ||
        !titleInput ||
        !categoryInput ||
        !descriptionInput ||
        !altTextInput ||
        !displayOrderInput ||
        !imageInput ||
        !publishedInput ||
        !preview ||
        !galleryList ||
        !message ||
        !formTitle ||
        !saveButton ||
        !cancelButton ||
        !searchInput ||
        !visibilityFilter ||
        !categoryFilter ||
        !countLabel
    ) {
        console.error("Gallery page is missing required HTML elements.");
        return;
    }

    let galleryItems = [];
    let editingId = null;

    // ========================================================
    // API REQUEST
    // ========================================================

    async function request(url, options = {}) {

        const headers = {
            Authorization: `Bearer ${token}`,
            ...(options.headers || {})
        };

        // Do not manually set Content-Type for FormData.
        // The browser must generate its multipart boundary.

        if (
            options.body &&
            !(options.body instanceof FormData)
        ) {
            headers["Content-Type"] = "application/json";
        }

        const response = await fetch(url, {
            ...options,
            headers
        });

        const result = await response.json().catch(() => ({}));

        if (response.status === 401 || response.status === 403) {

            localStorage.removeItem("workenh_admin_token");
            localStorage.removeItem("workenh_admin");

            window.location.href = "/admin/login.html";

            throw new Error("Your session has expired. Please log in again.");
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
    // MESSAGE HANDLER
    // ========================================================

    function showMessage(text, type = "success") {

        message.textContent = text;
        message.className = `record-message ${type}`;
    }

    // ========================================================
    // IMAGE URL
    // ========================================================

    function getImageUrl(path) {

        if (!path) return "";

        const value = String(path).trim();

        // Only allow local upload paths or HTTP(S) URLs.
        if (
            value.startsWith("/uploads/") ||
            value.startsWith("https://") ||
            value.startsWith("http://")
        ) {
            return value;
        }

        return "";
    }

    // ========================================================
    // IMAGE PREVIEW
    // ========================================================

    function showPreview(source) {

        const imageUrl = getImageUrl(source);

        if (!imageUrl) {
            preview.removeAttribute("src");
            preview.style.display = "none";
            return;
        }

        preview.src = imageUrl;
        preview.style.display = "block";
    }

    imageInput.addEventListener("change", () => {

        const file = imageInput.files[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {

            imageInput.value = "";

            showMessage(
                "Please select a JPG, PNG or WEBP image.",
                "error"
            );

            return;
        }

        if (file.size > 5 * 1024 * 1024) {

            imageInput.value = "";

            showMessage(
                "Image size cannot exceed 5 MB.",
                "error"
            );

            return;
        }

        const reader = new FileReader();

        reader.onload = event => {
            showPreview(event.target.result);
        };

        reader.readAsDataURL(file);

        showMessage("");
    });

    // ========================================================
    // RESET FORM
    // ========================================================

    function resetForm() {

        form.reset();

        editingId = null;

        formTitle.textContent = "Add Gallery Image";
        saveButton.textContent = "Save Image";

        cancelButton.hidden = true;

        preview.removeAttribute("src");
        preview.style.display = "none";

        imageInput.value = "";

        showMessage("");
    }

    // ========================================================
    // GET FORM DATA
    // ========================================================

    function getFormData() {

        const data = new FormData();

        data.append("title", titleInput.value.trim());
        data.append("category", categoryInput.value);
        data.append("description", descriptionInput.value.trim());
        data.append("alt_text", altTextInput.value.trim());
        data.append("display_order", displayOrderInput.value || "0");
        data.append("is_published", publishedInput.checked ? "true" : "false");

        const image = imageInput.files[0];

        if (image) {
            data.append("image", image);
        }

        // During editing, retain the existing image path
        // if the user does not select a replacement image.

        if (editingId !== null && !image) {

            const existing = galleryItems.find(
                item => Number(item.id) === Number(editingId)
            );

            if (existing && existing.image_path) {
                data.append("image_path", existing.image_path);
            }
        }

        return data;
    }

    // ========================================================
    // LOAD GALLERY
    // ========================================================

    async function loadGallery() {

        galleryList.innerHTML = `
            <p class="records-loading">Loading gallery...</p>
        `;

        try {

            const result = await request(
                `${API_URL}/admin/all?limit=100`
            );

            const payload = result.data ?? {};

            galleryItems = Array.isArray(payload.items)
                ? payload.items
                : [];

            renderGallery();

        } catch (error) {

            galleryList.innerHTML = `
                <p class="record-error">
                    ${escapeHTML(error.message)}
                </p>
            `;
        }
    }

    // ========================================================
    // RENDER GALLERY
    // ========================================================

    function renderGallery() {

        const keyword = searchInput.value.trim().toLowerCase();
        const visibility = visibilityFilter.value;
        const category = categoryFilter.value;

        const filtered = galleryItems.filter(item => {

            const matchesSearch = [
                item.title,
                item.description,
                item.alt_text,
                item.category
            ].some(value =>
                String(value ?? "").toLowerCase().includes(keyword)
            );

            const isPublished =
                item.is_published === true ||
                item.is_published === 1 ||
                item.is_published === "1";

            const matchesVisibility =
                !visibility ||
                (visibility === "published" && isPublished) ||
                (visibility === "private" && !isPublished);

            const matchesCategory =
                !category || item.category === category;

            return (
                matchesSearch &&
                matchesVisibility &&
                matchesCategory
            );
        });

        countLabel.textContent = `${filtered.length} image(s)`;

        if (!filtered.length) {

            galleryList.innerHTML = `
                <div class="records-empty">
                    <h3>No gallery images found</h3>
                    <p>Upload an image or adjust your filters.</p>
                </div>
            `;

            return;
        }

        galleryList.innerHTML = filtered.map(item => {

            const isPublished =
                item.is_published === true ||
                item.is_published === 1 ||
                item.is_published === "1";

            const imageUrl = getImageUrl(item.image_path);

            return `

                <article class="record-card gallery-card">

                    <div>
                        ${
                            imageUrl
                                ? `
                                    <img
                                        class="gallery-card-image"
                                        src="${escapeHTML(imageUrl)}"
                                        alt="${escapeHTML(item.alt_text || item.title)}"
                                        loading="lazy"
                                    >
                                `
                                : `
                                    <div class="gallery-card-image">
                                        Image unavailable
                                    </div>
                                `
                        }
                    </div>

                    <div class="record-card-content">

                        <span class="record-id">
                            GALLERY #${escapeHTML(item.id)}
                        </span>

                        <h3>${escapeHTML(item.title)}</h3>

                        <p class="record-subtitle">
                            ${escapeHTML(item.category)}
                        </p>

                        <p class="record-details">
                            ${escapeHTML(item.description || "No description provided.")}
                        </p>

                        <span class="record-status ${isPublished ? "published" : "private"}">
                            ${isPublished ? "Published" : "Private"}
                        </span>

                        <div class="record-actions">

                            <button
                                type="button"
                                class="record-btn edit"
                                data-action="edit"
                                data-id="${escapeHTML(item.id)}"
                            >
                                Edit
                            </button>

                            <button
                                type="button"
                                class="record-btn visibility"
                                data-action="visibility"
                                data-id="${escapeHTML(item.id)}"
                            >
                                ${isPublished ? "Make Private" : "Publish"}
                            </button>

                            <button
                                type="button"
                                class="record-btn delete"
                                data-action="delete"
                                data-id="${escapeHTML(item.id)}"
                            >
                                Delete
                            </button>

                        </div>

                    </div>

                </article>

            `;

        }).join("");
    }

    // ========================================================
    // EDIT GALLERY ITEM
    // ========================================================

    function editGalleryItem(id) {

        const item = galleryItems.find(
            record => Number(record.id) === Number(id)
        );

        if (!item) return;

        resetForm();

        editingId = Number(id);

        titleInput.value = item.title || "";
        categoryInput.value = item.category || "other";
        descriptionInput.value = item.description || "";
        altTextInput.value = item.alt_text || "";
        displayOrderInput.value = item.display_order ?? 0;

        publishedInput.checked =
            item.is_published === true ||
            item.is_published === 1 ||
            item.is_published === "1";

        showPreview(item.image_path);

        formTitle.textContent = "Edit Gallery Image";
        saveButton.textContent = "Update Image";

        cancelButton.hidden = false;

        imageInput.required = false;

        document.getElementById("recordEditor").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    // ========================================================
    // SAVE GALLERY ITEM
    // ========================================================

    form.addEventListener("submit", async event => {

        event.preventDefault();

        if (!titleInput.value.trim()) {
            showMessage("Image title is required.", "error");
            return;
        }

        if (
            editingId === null &&
            !imageInput.files.length
        ) {
            showMessage("Please select an image to upload.", "error");
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Uploading...";

        try {

            const data = getFormData();

            const url = editingId !== null
                ? `${API_URL}/${editingId}`
                : API_URL;

            await request(url, {
                method: editingId !== null ? "PUT" : "POST",
                body: data
            });

            const action = editingId !== null
                ? "updated"
                : "uploaded";

            resetForm();

            imageInput.required = false;

            await loadGallery();

            showMessage(
                `Gallery image ${action} successfully.`
            );

        } catch (error) {

            showMessage(error.message, "error");

        } finally {

            saveButton.disabled = false;

            saveButton.textContent =
                editingId !== null
                    ? "Update Image"
                    : "Save Image";
        }
    });

    // ========================================================
    // CHANGE VISIBILITY
    // ========================================================

    async function changeVisibility(id) {

        const item = galleryItems.find(
            record => Number(record.id) === Number(id)
        );

        if (!item) return;

        const currentlyPublished =
            item.is_published === true ||
            item.is_published === 1 ||
            item.is_published === "1";

        try {

            await request(`${API_URL}/${id}/visibility`, {

                method: "PATCH",

                body: JSON.stringify({
                    is_published: !currentlyPublished
                })

            });

            await loadGallery();

            showMessage(
                currentlyPublished
                    ? "Gallery image made private."
                    : "Gallery image published."
            );

        } catch (error) {

            alert(error.message);
        }
    }

    // ========================================================
    // DELETE GALLERY ITEM
    // ========================================================

    async function deleteGalleryItem(id) {

        const item = galleryItems.find(
            record => Number(record.id) === Number(id)
        );

        if (!item) return;

        const confirmed = confirm(
            `Permanently delete "${item.title}"?`
        );

        if (!confirmed) return;

        try {

            await request(`${API_URL}/${id}`, {
                method: "DELETE"
            });

            if (editingId === Number(id)) {
                resetForm();
            }

            await loadGallery();

            showMessage("Gallery image deleted successfully.");

        } catch (error) {

            alert(error.message);
        }
    }

    // ========================================================
    // GALLERY ACTIONS
    // ========================================================

    galleryList.addEventListener("click", event => {

        const button = event.target.closest("[data-action]");

        if (!button) return;

        const { action, id } = button.dataset;

        if (action === "edit") {
            editGalleryItem(id);
        }

        if (action === "visibility") {
            changeVisibility(id);
        }

        if (action === "delete") {
            deleteGalleryItem(id);
        }

    });

    // ========================================================
    // SEARCH AND FILTERS
    // ========================================================

    searchInput.addEventListener("input", renderGallery);

    visibilityFilter.addEventListener("change", renderGallery);

    categoryFilter.addEventListener("change", renderGallery);

    // ========================================================
    // CANCEL EDITING
    // ========================================================

    cancelButton.addEventListener("click", () => {

        resetForm();

        imageInput.required = false;
    });

    // ========================================================
    // INITIALIZE
    // ========================================================

    imageInput.required = false;

    loadGallery();

});
