
/**
 * WORKENH PERSONAL DIGITAL IDENTITY WEBSITE
 * Central API Communication Layer
 */

"use strict";

const API_BASE_URL = "http://localhost:5000/api";

const API = {

  // ==========================================
  // CORE REQUEST HANDLER
  // ==========================================

  async request(endpoint, options = {}) {
    const token = localStorage.getItem("workenh_admin_token");

    const headers = {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers
    });

    const contentType = response.headers.get("content-type") || "";

    const data = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      const message =
        typeof data === "object" && data !== null
          ? data.message || "Something went wrong."
          : data || "Something went wrong.";

      throw new Error(message);
    }

    return data;
  },

  // ==========================================
  // AUTHENTICATION
  // ==========================================

  login(credentials) {
    return this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials)
    });
  },

  logout() {
    localStorage.removeItem("workenh_admin_token");
    localStorage.removeItem("workenh_admin");
  },

  getToken() {
    return localStorage.getItem("workenh_admin_token");
  },

  isAuthenticated() {
    return Boolean(this.getToken());
  },

  // ==========================================
  // PROFILE
  // ==========================================

  getProfile() {
    return this.request("/content/profile");
  },

  // ==========================================
  // PUBLIC CONTENT
  // ==========================================

  getEducation() {
    return this.request("/education");
  },

  getExperience() {
    return this.request("/experience");
  },

  getSkills() {
    return this.request("/skills");
  },

  getTrainings() {
    return this.request("/trainings");
  },

  getProjects() {
    return this.request("/projects");
  },

  getAchievements() {
    return this.request("/achievements");
  },

  getCertificates() {
    return this.request("/certificates");
  },

  getCommunityActivities() {
    return this.request("/community-activities");
  },

  getGallery() {
    return this.request("/gallery");
  },

  getPoems() {
    return this.request("/poems");
  },

  getSocialLinks() {
    return this.request("/social-links");
  },

  getSettings() {
    return this.request("/settings");
  },

  // ==========================================
  // CONTACT
  // ==========================================

  sendMessage(message) {
    return this.request("/contact", {
      method: "POST",
      body: JSON.stringify(message)
    });
  },

  // ==========================================
  // ADMIN PROFILE
  // ==========================================
getAdminProfile() {
  return this.request("/content/profile/admin");
},

  updateAdminProfile(profile) {
    return this.request("/content/profile", {
      method: "PUT",
      body: JSON.stringify(profile)
    });
  },

  // ==========================================
  // FILE UPLOAD
  // ==========================================

  uploadFile(endpoint, formData) {
    return this.request(endpoint, {
      method: "POST",
      body: formData
    });
  }

};

// Make API available to other frontend scripts.
window.API = API;
