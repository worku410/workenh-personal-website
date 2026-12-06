
/**
 * ============================================================
 * WORKENH PERSONAL DIGITAL IDENTITY WEBSITE
 * DYNAMIC TRAINING RECORDS
 * ============================================================
 */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
  loadTrainingRecords();
});

// ============================================================
// LOAD TRAINING RECORDS
// ============================================================

async function loadTrainingRecords() {
  const trainingGrid = document.getElementById("trainingGrid");

  if (!trainingGrid) return;

  try {
    const response = await API.getTrainings();

    const payload = response?.data ?? response;

    const trainings = Array.isArray(payload)
      ? payload
      : payload?.trainings ||
        payload?.training ||
        payload?.records ||
        payload?.items ||
        [];

    renderTrainingRecords(trainings);

  } catch (error) {
    console.error("Training loading error:", error);

    trainingGrid.innerHTML = `
      <article class="info-card">
        <span class="card-label">INFORMATION</span>
        <h3>Training information unavailable</h3>
        <p>
          Training records could not be loaded at this time.
          Please try again later.
        </p>
      </article>
    `;
  }
}

// ============================================================
// RENDER TRAINING RECORDS
// ============================================================

function renderTrainingRecords(trainings) {
  const trainingGrid = document.getElementById("trainingGrid");

  if (!trainingGrid) return;

  if (!Array.isArray(trainings) || trainings.length === 0) {
    trainingGrid.innerHTML = `
      <article class="info-card">
        <span class="card-label">LEARNING & DEVELOPMENT</span>
        <h3>No published training records yet</h3>
        <p>
          Training records will appear here when they are added
          and published through the administration dashboard.
        </p>
      </article>
    `;
    return;
  }

  trainingGrid.innerHTML = trainings.map((training, index) => {
    const title = escapeHTML(training.training_title || "Untitled Training");
    const category = escapeHTML(training.category || "PROFESSIONAL DEVELOPMENT");
    const description = escapeHTML(
      training.description || "Professional learning and development."
    );

    const provider = training.provider
      ? `<span class="training-meta">${escapeHTML(training.provider)}</span>`
      : "";

    const completionDate = training.completion_date
      ? `<span class="training-meta">${formatTrainingDate(training.completion_date)}</span>`
      : "";

    const metadata = provider || completionDate
      ? `<div class="training-record-meta">${provider}${completionDate}</div>`
      : "";

    return `
      <article class="info-card reveal">
        <span class="card-label">
          ${String(index + 1).padStart(2, "0")} / ${category}
        </span>

        <h3>${title}</h3>

        <p>${description}</p>

        ${metadata}
      </article>
    `;
  }).join("");
}

// ============================================================
// SAFE HTML OUTPUT
// ============================================================

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[character];
  });
}

// ============================================================
// FORMAT TRAINING DATE
// ============================================================

function formatTrainingDate(dateValue) {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("en", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC"
  });
}
