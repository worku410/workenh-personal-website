
document.addEventListener("DOMContentLoaded", async () => {
    "use strict";

    const TOKEN_KEY = "workenh_admin_token";
    const token = localStorage.getItem(TOKEN_KEY);

    const form = document.getElementById("profileForm");
    const message = document.getElementById("formMessage");
    const saveButton = document.getElementById("saveButton");
    const reloadButton = document.getElementById("reloadButton");
    const logoutButton = document.getElementById("logoutButton");
    const imageInput = document.getElementById("profile_image");
    const preview = document.getElementById("profilePreview");
    const publishCheckbox = document.getElementById("is_published");

    function logout() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem("workenh_admin");
        window.location.replace("login.html");
    }

    if (logoutButton) {
        logoutButton.addEventListener("click", logout);
    }

    if (!token) {
        logout();
        return;
    }

    if (!form || !message || !saveButton) {
        console.error("Profile management: required page elements are missing.");
        return;
    }

    function showMessage(text, success = false) {
        message.textContent = text;
        message.style.color = success ? "#83cba0" : "#ff9292";
    }

    function getField(name) {
        return form.elements.namedItem(name);
    }

    function setField(name, value) {
        const field = getField(name);

        if (field) {
            field.value = value ?? "";
        }
    }

    function getFieldValue(name) {
        const field = getField(name);
        return field ? String(field.value || "").trim() : "";
    }

    function updateProfilePreview() {
        if (!imageInput || !preview) return;

        const value = imageInput.value.trim();

        if (!value) {
            preview.hidden = true;
            preview.removeAttribute("src");
            return;
        }

        try {
            const url = new URL(value, window.location.origin);

            if (!["http:", "https:"].includes(url.protocol)) {
                throw new Error("Invalid image URL.");
            }

            preview.src = url.href;
        } catch {
            preview.hidden = true;
            preview.removeAttribute("src");
        }
    }

    if (preview) {
        preview.addEventListener("load", () => {
            preview.hidden = false;
        });

        preview.addEventListener("error", () => {
            preview.hidden = true;
        });
    }

    if (imageInput) {
        imageInput.addEventListener("input", updateProfilePreview);
    }

    async function loadProfile() {
        showMessage("Loading profile information...", true);

        if (reloadButton) {
            reloadButton.disabled = true;
        }

        try {
            const response = await API.getAdminProfile();

            if (!response || !response.success || !response.data) {
                throw new Error(
                    response?.message || "Unable to retrieve profile information."
                );
            }

            const profile = response.data;

            const fields = [
                "full_name",
                "professional_title",
                "short_bio",
                "biography",
                "location",
                "email",
                "phone",
                "profile_image",
                "cover_image",
                "linkedin_url",
                "website_url",
                "resume_file"
            ];

            fields.forEach(name => {
                setField(name, profile[name]);
            });

            if (publishCheckbox) {
                publishCheckbox.checked =
                    Number(profile.is_published) === 1;
            }

            updateProfilePreview();

            // Notify the upload script that profile fields are ready.
            document.dispatchEvent(
                new CustomEvent("profile:loaded", {
                    detail: { profile }
                })
            );

            showMessage("Profile information loaded successfully.", true);

        } catch (error) {
            console.error("Profile loading error:", error);
            showMessage(error.message || "Unable to load profile.");

            if (/unauthorized|token|session|expired/i.test(error.message)) {
                logout();
            }
        } finally {
            if (reloadButton) {
                reloadButton.disabled = false;
            }
        }
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const payload = {
            full_name: getFieldValue("full_name"),
            professional_title: getFieldValue("professional_title"),
            short_bio: getFieldValue("short_bio"),
            biography: getFieldValue("biography"),
            location: getFieldValue("location"),
            email: getFieldValue("email"),
            phone: getFieldValue("phone"),
            profile_image: getFieldValue("profile_image"),
            cover_image: getFieldValue("cover_image"),
            linkedin_url: getFieldValue("linkedin_url"),
            website_url: getFieldValue("website_url"),
            resume_file: getFieldValue("resume_file")
        };

        if (!payload.full_name) {
            showMessage("Full name is required.");
            const nameField = getField("full_name");
            if (nameField) nameField.focus();
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";
        showMessage("Saving profile information...", true);

        try {
            const response = await API.updateAdminProfile(payload);

            if (!response || !response.success) {
                throw new Error(
                    response?.message || "Profile update failed."
                );
            }

            const shouldPublish = publishCheckbox
                ? publishCheckbox.checked
                : false;

            const visibilityResponse = await fetch(
                "/api/content/profile/visibility",
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        is_published: shouldPublish
                    })
                }
            );

            let visibilityResult;

            try {
                visibilityResult = await visibilityResponse.json();
            } catch {
                throw new Error(
                    "Profile was saved, but the publishing response was invalid."
                );
            }

            if (!visibilityResponse.ok || !visibilityResult.success) {
                throw new Error(
                    visibilityResult?.message ||
                    "Profile saved, but publishing status could not be updated."
                );
            }

            updateProfilePreview();

            showMessage(
                "Your profile has been saved successfully!",
                true
            );

        } catch (error) {
            console.error("Profile save error:", error);
            showMessage(error.message || "Unable to save profile.");

            if (/unauthorized|token|session|expired/i.test(error.message)) {
                logout();
            }
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "Save Profile";
        }
    });

    if (reloadButton) {
        reloadButton.addEventListener("click", loadProfile);
    }

    await loadProfile();
});
