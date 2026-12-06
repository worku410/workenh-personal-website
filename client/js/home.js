
/**
 * WORKENH PERSONAL WEBSITE
 * Homepage Dynamic Profile Integration
 */

document.addEventListener("DOMContentLoaded", async () => {
  "use strict";

  if (!window.API) {
    console.error("API connection is unavailable.");
    return;
  }

  const setText = (id, value) => {
    const element = document.getElementById(id);

    if (element && typeof value === "string" && value.trim()) {
      element.textContent = value.trim();
    }
  };

  try {
    const response = await API.getProfile();

    if (!response || !response.success || !response.data) {
      throw new Error(
        response?.message || "Profile information is unavailable."
      );
    }

    const profile = response.data;

    // PERSONAL NAME
    const nameParts = (profile.full_name || "").trim().split(/\s+/);

    setText("profileNameFirst", nameParts[0] || "");
    setText("profileNameMiddle", nameParts[1] || "");
    setText("profileNameLast", nameParts.slice(2).join(" ") || "");

    // PROFESSIONAL TITLE
    setText("heroProfessionalTitle", profile.professional_title);

    // BIOGRAPHY
    setText("heroDescription", profile.short_bio);

    // LOCATION
    if (profile.location) {
      setText(
        "profileLocation",
        `BASED IN ${profile.location.toUpperCase()}`
      );
    }

    // PROFILE IMAGE
    const profileImage = document.getElementById("heroProfileImage");

    if (profileImage && profile.profile_image?.trim()) {
      let imageUrl = profile.profile_image.trim();

      if (!/^https?:\/\//i.test(imageUrl) && !imageUrl.startsWith("data:")) {
        if (imageUrl.startsWith("/")) {
          // Example: /uploads/profile/photo.jpg
          imageUrl = imageUrl;
        } else if (imageUrl.startsWith("uploads/")) {
          imageUrl = "/" + imageUrl;
        } else if (imageUrl.includes("/")) {
          // Example: assets/images/profile/photo.jpg
          imageUrl = "/" + imageUrl;
        } else {
          // Filename only
          imageUrl = `/uploads/profile/${imageUrl}`;
        }
      }

      profileImage.onerror = () => {
        console.warn("Database profile image failed. Keeping fallback image.");
      };

      profileImage.src = imageUrl;
      profileImage.alt = profile.full_name
        ? `Portrait of ${profile.full_name}`
        : "Professional portrait";
    }

    // LINKEDIN
    const linkedIn = document.getElementById("heroLinkedIn");

    if (linkedIn && profile.linkedin_url) {
      linkedIn.href = profile.linkedin_url;
    }

    console.log("Homepage profile loaded successfully.");

  } catch (error) {
    console.error("Homepage profile loading error:", error);
  }
});
