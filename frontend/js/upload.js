const ADMIN_PASSWORD = "mickey4758697089";
const DELETE_PASSWORD = "mickey4758@";
window.DELETE_BEAT_PASSWORD = DELETE_PASSWORD;
const ADMIN_UNLOCK_KEY = "mickey_admin_unlocked";

const authCard = document.getElementById("authCard");
const authForm = document.getElementById("authForm");
const authStatus = document.getElementById("authStatus");
const uploadCard = document.getElementById("uploadCard");
const logoutBtn = document.getElementById("logoutBtn");
const refreshListBtn = document.getElementById("refreshListBtn");
const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");

const form = document.getElementById("uploadForm");
const submitBtn = document.getElementById("submitBtn");
const statusText = document.getElementById("status");
const result = document.getElementById("result");
const uploadedBeatList = document.getElementById("uploadedBeatList");
const beatSearchInput = document.getElementById("beatSearchInput");
const beatSearchBtn = document.getElementById("beatSearchBtn");
let allBeats = [];
const FALLBACK_BACKEND_BASE_URL = "http://localhost:5000";
const resolveBackendBaseUrl = () => {
  if (window.BACKEND_BASE_URL) {
    return window.BACKEND_BASE_URL;
  }

  const host = window.location.hostname || "localhost";
  if (host === "localhost" || host === "127.0.0.1" || host === "::1") {
    return FALLBACK_BACKEND_BASE_URL;
  }

  return `http://${host}:5000`;
};
const BACKEND_BASE_URL = resolveBackendBaseUrl();

function setStatus(message, type = "") {
  statusText.textContent = message;
  statusText.className = type;
}

function sanitizeName(fileName) {
  return fileName.replace(/\s+/g, "-").replace(/[^a-zA-Z0-9._-]/g, "");
}

function setAuthStatus(message, type = "") {
  authStatus.textContent = message;
  authStatus.className = type;
}

function lockAdmin() {
  sessionStorage.removeItem(ADMIN_UNLOCK_KEY);
  authCard.style.display = "block";
  uploadCard.style.display = "none";
  logoutBtn.style.display = "none";
  setAuthStatus("", "");
  statusText.textContent = "";
  result.style.display = "none";
  form.reset();
}

function unlockAdmin() {
  sessionStorage.setItem(ADMIN_UNLOCK_KEY, "true");
  authCard.style.display = "none";
  uploadCard.style.display = "block";
  logoutBtn.style.display = "inline-block";
  setAuthStatus("", "");
}

function getFieldValue(id) {
  return document.getElementById(id).value.trim();
}

function fillBeatForm(beat) {
  if (!beat) {
    return;
  }

  document.getElementById("beatId").value = beat.id || "";
  document.getElementById("title").value = beat.title || "";
  document.getElementById("price").value = beat.price || "";
  document.getElementById("bpm").value = beat.bpm ?? "";
  document.getElementById("key").value = beat.key || "";
  document.getElementById("genre").value = beat.genre || "";
  document.getElementById("featured").checked = Boolean(beat.featured);

  const coverInput = document.getElementById("cover");
  const beatInput = document.getElementById("beat");
  if (coverInput) {
    coverInput.value = "";
  }
  if (beatInput) {
    beatInput.value = "";
  }

  setStatus("Loaded existing beat for review or update.", "success");
}

function renderBeatRows(beats) {
  if (!uploadedBeatList) {
    return;
  }

  const beatList = Array.isArray(beats) ? beats : [];

  if (beatList.length === 0) {
    uploadedBeatList.innerHTML = "<p style='color: var(--muted); font-size: 13px;'>No matching beats found.</p>";
    return;
  }

  uploadedBeatList.innerHTML = beatList.map((beat) => {
    const cover = beat.cover_url || beat.cover || "assets/image/puzzle.jpg";
    const title = beat.title || "Untitled Beat";
    const genre = beat.genre || "Unknown Genre";
    const price = beat.price || "Price on request";

    return `
      <div class="beat-row" data-beat-id="${beat.id}">
        <img src="${cover}" alt="${title} cover" />
        <div>
          <h4>${title}</h4>
          <p>${genre}</p>
          <p>${price}</p>
        </div>
        <div style="display:flex; flex-direction:column; gap:8px;">
          <button type="button" class="view-btn" data-view-id="${beat.id}">View</button>
          <button type="button" class="delete-btn" data-delete-id="${beat.id}">Delete</button>
        </div>
      </div>
    `;
  }).join("");

  uploadedBeatList.querySelectorAll(".view-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      const beatId = button.getAttribute("data-view-id");
      if (!beatId) {
        return;
      }

      try {
        const response = await fetch(`${BACKEND_BASE_URL}/api/beats`);
        const payload = await response.json();
        const beat = (payload.beats || []).find((item) => String(item.id) === String(beatId));
        if (!beat) {
          throw new Error("Beat not found.");
        }
        fillBeatForm(beat);
      } catch (error) {
        console.error(error);
        setStatus("Could not load selected beat details.", "error");
      }
    });
  });

  uploadedBeatList.querySelectorAll(".delete-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      const beatId = button.getAttribute("data-delete-id");
      if (!beatId) {
        return;
      }

      const password = window.prompt("Type the delete password to remove this beat:", "");
      if (!password) {
        setStatus("Beat deletion cancelled.", "error");
        return;
      }

      if (password !== DELETE_PASSWORD) {
        setStatus("Delete password is incorrect.", "error");
        return;
      }

      try {
        const response = await fetch(`${BACKEND_BASE_URL}/api/beats/${encodeURIComponent(beatId)}`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ deletePassword: password })
        });

        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(payload.error || "Beat could not be deleted.");
        }

        setStatus("Beat deleted successfully.", "success");
        await loadUploadedBeats();
      } catch (error) {
        console.error(error);
        setStatus(error.message || "Could not delete beat.", "error");
      }
    });
  });
}

function applyBeatSearchFilter() {
  if (!beatSearchInput) {
    return;
  }

  const query = beatSearchInput.value.trim().toLowerCase();
  if (!query) {
    renderBeatRows(allBeats);
    return;
  }

  const filteredBeats = allBeats.filter((beat) => {
    const title = String(beat?.title || "").toLowerCase();
    const genre = String(beat?.genre || "").toLowerCase();
    return title.includes(query) || genre.includes(query);
  });

  renderBeatRows(filteredBeats);
}

async function loadUploadedBeats() {
  if (!uploadedBeatList) {
    return;
  }

  try {
    const response = await fetch(`${BACKEND_BASE_URL}/api/beats`);
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error || "Could not load beats.");
    }

    allBeats = Array.isArray(payload.beats) ? payload.beats : [];
    applyBeatSearchFilter();
  } catch (error) {
    allBeats = [];
    uploadedBeatList.innerHTML = `<p style='color: var(--danger); font-size: 13px;'>${error.message || "Unable to load beats."}</p>`;
  }
}

if (beatSearchBtn) {
  beatSearchBtn.addEventListener("click", applyBeatSearchFilter);
}

if (beatSearchInput) {
  beatSearchInput.addEventListener("input", applyBeatSearchFilter);
  beatSearchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      applyBeatSearchFilter();
    }
  });
}

authForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const enteredPassword = document.getElementById("adminPassword").value;

  if (enteredPassword === ADMIN_PASSWORD) {
    unlockAdmin();
    authForm.reset();
    return;
  }

  setAuthStatus("Incorrect password.", "error");
});

logoutBtn.addEventListener("click", () => {
  lockAdmin();
});

if (refreshListBtn) {
  refreshListBtn.addEventListener("click", async () => {
    if (sessionStorage.getItem(ADMIN_UNLOCK_KEY) !== "true") {
      setStatus("Admin page is locked. Enter password to continue.", "error");
      return;
    }

    setStatus("Refreshing beat list...", "");
    await loadUploadedBeats();
  });
}

if (tabButtons.length) {
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.getAttribute("data-tab");

      tabButtons.forEach((btn) => btn.classList.toggle("active", btn === button));
      tabPanels.forEach((panel) => {
        const panelIsActive = panel.id === target;
        panel.classList.toggle("active", panelIsActive);
      });

      if (target === "beatsTab") {
        loadUploadedBeats();
      }
    });
  });
}

if (sessionStorage.getItem(ADMIN_UNLOCK_KEY) === "true") {
  unlockAdmin();
  loadUploadedBeats();
} else {
  lockAdmin();
}

function refreshAdminBeatList() {
  if (sessionStorage.getItem(ADMIN_UNLOCK_KEY) === "true") {
    loadUploadedBeats();
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (sessionStorage.getItem(ADMIN_UNLOCK_KEY) !== "true") {
    setStatus("Admin page is locked. Enter password to continue.", "error");
    return;
  }

  result.style.display = "none";
  setStatus("Uploading assets...", "");
  submitBtn.disabled = true;

  try {
    const beatId = getFieldValue("beatId");
    const title = getFieldValue("title");
    const bpm = Number(document.getElementById("bpm").value);
    const keyValue = getFieldValue("key");
    const genre = getFieldValue("genre");
    const price = getFieldValue("price");
    const featured = document.getElementById("featured").checked;

    const coverFile = document.getElementById("cover").files[0];
    const beatFile = document.getElementById("beat").files[0];

    if (!beatId && (!coverFile || !beatFile)) {
      throw new Error("Select both cover image and beat audio file for new uploads.");
    }

    const formData = new FormData();
    formData.append("beatId", beatId);
    formData.append("title", title);
    formData.append("bpm", String(bpm));
    formData.append("key", keyValue);
    formData.append("genre", genre);
    formData.append("price", price);
    formData.append("featured", String(featured));

    if (coverFile) {
      formData.append("cover", coverFile);
    }

    if (beatFile) {
      formData.append("beat", beatFile);
    }

    setStatus(beatId ? "Updating beat metadata..." : "Saving beat metadata...", "");

    const response = await fetch(`${BACKEND_BASE_URL}/api/beats/upload`, {
      method: "POST",
      body: formData
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || "Upload failed.");
    }

    const coverUrl = payload.coverUrl || "";
    const previewUrl = payload.previewUrl || "";

    document.getElementById("resultTitle").textContent = `Title: ${title}`;
    document.getElementById("resultCover").innerHTML = coverUrl
      ? `Cover URL: <a href="${coverUrl}" target="_blank">${coverUrl}</a>`
      : "Cover URL: unchanged";
    document.getElementById("resultPreview").innerHTML = previewUrl
      ? `Preview URL: <a href="${previewUrl}" target="_blank">${previewUrl}</a>`
      : "Preview URL: unchanged";
    result.style.display = "block";

    setStatus(
      beatId
        ? "Beat updated successfully. Reload the storefront to see changes."
        : "Upload complete. Reload the storefront to see the new card.",
      "success"
    );

    form.reset();
    refreshAdminBeatList();
  } catch (error) {
    console.error(error);
    setStatus(error.message || "Upload failed.", "error");
  } finally {
    submitBtn.disabled = false;
  }
});
