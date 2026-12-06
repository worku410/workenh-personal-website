
/**
 * ============================================================
 * WORKENH PERSONAL DIGITAL IDENTITY WEBSITE
 * ADMIN PROFILE UPLOAD MANAGEMENT
 * ============================================================
 */

document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    const TOKEN_KEY = "workenh_admin_token";
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
        localStorage.removeItem("workenh_admin");
        window.location.replace("login.html");
        return;
    }

    const configurations = [
        {
            input: "profileImageUpload",
            status: "profileImageStatus",
            preview: "profilePreview",
            placeholder: "profileImagePlaceholder",
            field: "profile_image",
            endpoint: "/api/uploads/profile-image",
            type: "image"
        },
        {
            input: "coverImageUpload",
            status: "coverImageStatus",
            preview: "coverPreview",
            placeholder: "coverImagePlaceholder",
            field: "cover_image",
            endpoint: "/api/uploads/cover-image",
            type: "image"
        },
        {
            input: "resumeUpload",
            status: "resumeStatus",
            field: "resume_file",
            endpoint: "/api/uploads/resume",
            type: "pdf"
        }
    ];

    function getElement(id) {
        return id ? document.getElementById(id) : null;
    }

    function getProfileField(name) {
        return document.querySelector(`[name="${name}"]`);
    }

    function setStatus(id, message, type = "") {
        const element = getElement(id);
        if (!element) return;

        element.textContent = message;
        element.className = "upload-status";

        if (type) {
            element.classList.add(type);
        }
    }

    function validateFile(file, type) {
        if (!file) {
            return "Please select a file.";
        }

        if (file.size === 0) {
            return "The selected file is empty.";
        }

        if (file.size > 5 * 1024 * 1024) {
            return "Maximum allowed file size is 5 MB.";
        }

        const extension = file.name
            .split(".")
            .pop()
            .toLowerCase();

        if (type === "image") {
            const validExtensions = ["jpg", "jpeg", "png", "webp"];
            const validMimeTypes = [
                "image/jpeg",
                "image/png",
                "image/webp"
            ];

            if (
                !validExtensions.includes(extension) ||
                !validMimeTypes.includes(file.type)
            ) {
                return "Only JPG, PNG and WEBP images are allowed.";
            }
        }

        if (type === "pdf") {
            if (
                extension !== "pdf" ||
                file.type !== "application/pdf"
            ) {
                return "Only PDF documents are allowed.";
            }
        }

        return null;
    }

    function showImagePreview(config, imagePath) {
        if (config.type !== "image") return;

        const preview = getElement(config.preview);
        const placeholder = getElement(config.placeholder);

        if (!preview || !imagePath) return;

        preview.onload = () => {
            preview.hidden = false;

            if (placeholder) {
                placeholder.hidden = true;
            }
        };

        preview.onerror = () => {
            preview.hidden = true;

            if (placeholder) {
                placeholder.hidden = false;
            }
        };

        preview.src = imagePath;
    }

    function initializeExistingImages() {
        configurations
            .filter(config => config.type === "image")
            .forEach(config => {
                const field = getProfileField(config.field);

                if (field && field.value.trim()) {
                    showImagePreview(config, field.value.trim());
                }
            });
    }

    function handleUnauthorized() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem("workenh_admin");
        window.location.replace("login.html");
    }

    async function uploadFile(config, file) {
        const validationError = validateFile(file, config.type);

        if (validationError) {
            setStatus(config.status, validationError, "error");
            return;
        }

        const profileField = getProfileField(config.field);

        if (!profileField) {
            setStatus(
                config.status,
                `Profile field "${config.field}" was not found.`,
                "error"
            );
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        setStatus(config.status, "Uploading your file...");

        const input = getElement(config.input);

        if (input) {
            input.disabled = true;
        }

        try {
            const response = await fetch(config.endpoint, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`
                },
                body: formData
            });

            let result;

            try {
                result = await response.json();
            } catch {
                throw new Error("The server returned an invalid upload response.");
            }

            if (response.status === 401) {
                handleUnauthorized();
                return;
            }

            if (!response.ok || !result.success) {
                throw new Error(result?.message || "File upload failed.");
            }

            const filePath =
                result?.data?.filePath ||
                result?.data?.file_path ||
                result?.data?.path ||
                result?.filePath;

            if (
                typeof filePath !== "string" ||
                !filePath.trim()
            ) {
                throw new Error("The server did not return a valid file path.");
            }

            profileField.value = filePath.trim();

            if (config.type === "image") {
                showImagePreview(config, filePath.trim());
            }

            setStatus(
                config.status,
                "Upload successful. Click Save Profile to save the changes.",
                "success"
            );

        } catch (error) {
            console.error("Profile upload error:", error);

            setStatus(
                config.status,
                error.message || "Unable to upload file.",
                "error"
            );

        } finally {
            if (input) {
                input.disabled = false;
            }
        }
    }

    configurations.forEach(config => {
        const input = getElement(config.input);

        if (!input) {
            console.warn(`Upload input not found: ${config.input}`);
            return;
        }

        input.addEventListener("change", async () => {
            const file = input.files?.[0];

            if (!file) return;

            await uploadFile(config, file);

            // Allow the same file to be selected again.
            input.value = "";
        });
    });

    // The profile-management script dispatches this after loading data.
    document.addEventListener("profile:loaded", initializeExistingImages);

    // Also initialize immediately if fields already contain values.
    initializeExistingImages();
});
