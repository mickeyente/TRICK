const fallbackBeats = [
  {
    id: 1,
    title: "I KNOW",
    bpm: 140,
    key: "F Minor",
    genre: "Trap",
    price: "$20 / ₦15,000",
    cover: "assets/image/puzzle.jpg",
    preview: "assets/music/i-know.mp3",
    featured: false
  },
  {
    id: 2,
    title: "BABA MI",
    bpm: 120,
    key: "C Minor",
    genre: "Spoken Word",
    price: "$25 / ₦18,000",
    cover: "assets/image/sheet.jpg",
    preview: "assets/music/BABA MI BY VICTORY.mp3",
    featured: false
  },
  {
    id: 3,
    title: "LCFA ABROAD",
    bpm: 140,
    key: "F Minor",
    genre: "Trap",
    price: "$20 / ₦15,000",
    cover: "assets/image/brown.jpeg",
    preview: "assets/music/lcfa-abroad.mp3",
    featured: false
  },
  {
    id: 4,
    title: "LION OF JUDAH",
    bpm: 120,
    key: "C Minor",
    genre: "Afrobeats",
    price: "$25 / ₦18,000",
    cover: "assets/image/book.jpg",
    preview: "assets/music/LION OF JUDAH.mp3",
    featured: false
  },
  {
    id: 5,
    title: "22 YEARS",
    bpm: 128,
    key: "A Minor",
    genre: "Afrobeats",
    price: "$30 / ₦22,000",
    cover: "assets/image/note.jpg",
    preview: "assets/music/22 YEARS.mp3",
    featured: false
  },
  {
    id: 6,
    title: "BIGGY CONCERT01",
    bpm: 120,
    key: "C Minor",
    genre: "Afrobeats",
    price: "$25 / ₦18,000",
    cover: "assets/image/music.jpg",
    preview: "assets/music/BIGGY CONCERT01.mp3",
    featured: false
  },
  {
    id: 7,
    title: "Tales",
    bpm: 140,
    key: "F Minor",
    genre: "Trap",
    price: "$20 / ₦15,000",
    cover: "assets/image/piano.jpg",
    preview: "assets/music/Tales.mp3",
    featured: false
  },
  {
    id: 8,
    title: "LCFA ABROAD Alt",
    bpm: 120,
    key: "C Minor",
    genre: "Afrobeats",
    price: "$25 / ₦18,000",
    cover:  "assets/image/puzzle.jpg",
    preview: "assets/music/LCFA ABROAD.mp3",
    featured: false
  }
];

const beatsGrid = document.getElementById("beatsGrid");
const modal = document.getElementById("buyModal");
const modalTitle = document.getElementById("modalTitle");
const modalPrice = document.getElementById("modalPrice");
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
const beatStore = new Map();

const COUNTER_CANDIDATES = {
  plays: ["plays", "play_count", "plays_count", "playCount"],
  downloads: ["downloads", "download_count", "downloads_count", "downloadCount"],
  buyClicks: ["buy_clicks", "buy_click_count", "buyClicks", "buy_clicks_count"]
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizeBeat(beat, index) {
  const domId = String(beat.id ?? `beat-${index}`).replace(/[^a-zA-Z0-9_-]/g, "-");
  const metricFields = {
    plays: COUNTER_CANDIDATES.plays.find((name) => Object.prototype.hasOwnProperty.call(beat, name)),
    downloads: COUNTER_CANDIDATES.downloads.find((name) => Object.prototype.hasOwnProperty.call(beat, name)),
    buyClicks: COUNTER_CANDIDATES.buyClicks.find((name) => Object.prototype.hasOwnProperty.call(beat, name))
  };

  const playValue = Number(beat[metricFields.plays] ?? beat.plays ?? 0);
  const downloadValue = Number(beat[metricFields.downloads] ?? beat.downloads ?? 0);
  const buyClickValue = Number(beat[metricFields.buyClicks] ?? beat.buy_clicks ?? 0);

  return {
    id: beat.id ?? `beat-${index}`,
    dbId: beat.id ?? null,
    domId,
    title: beat.title ?? "Untitled Beat",
    bpm: beat.bpm ?? beat.bmp ?? "--",
    key: beat.key ?? beat.music_key ?? "Unknown Key",
    genre: beat.genre ?? "Unknown Genre",
    price: beat.price ?? beat.prize ?? "Price on request",
    cover: beat.cover_url || beat.cover || "assets/image/puzzle.jpg",
    preview: beat.preview_url || beat.audio_url || beat.preview || "",
    featured: Boolean(beat.featured),
    createdAt: beat.created_at || null,
    plays: Number.isFinite(playValue) ? playValue : 0,
    downloads: Number.isFinite(downloadValue) ? downloadValue : 0,
    buyClicks: Number.isFinite(buyClickValue) ? buyClickValue : 0,
    metricFields
  };
}

function beatSignature(beat) {
  return `${beat.title}|${beat.preview}`.toLowerCase();
}

function mergeBeats(localBeats, remoteBeats) {
  const normalizedRemote = (remoteBeats || []).map((beat, index) => normalizeBeat(beat, index));
  const normalizedLocal = (localBeats || []).map((beat, index) => normalizeBeat(beat, index + normalizedRemote.length));

  if (normalizedRemote.length === 0) {
    return normalizedLocal;
  }

  const seen = new Set(normalizedRemote.map(beatSignature));
  const localWithoutDuplicates = normalizedLocal.filter((beat) => !seen.has(beatSignature(beat)));
  return [...normalizedRemote, ...localWithoutDuplicates].sort((a, b) => {
    if (a.featured !== b.featured) {
      return a.featured ? -1 : 1;
    }

    if (a.createdAt && b.createdAt) {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }

    if (a.createdAt) {
      return -1;
    }

    if (b.createdAt) {
      return 1;
    }

    return 0;
  });
}

async function incrementMetric(domId, metricKey) {
  const beat = beatStore.get(domId);
  if (!beat || !window.db || !beat.dbId) {
    return;
  }

  const fieldName = beat.metricFields?.[metricKey];
  if (!fieldName) {
    return;
  }

  const nextValue = Number(beat[metricKey] || 0) + 1;
  beat[metricKey] = nextValue;

  const { error } = await window.db
    .from("beats")
    .update({ [fieldName]: nextValue })
    .eq("id", beat.dbId);

  if (error) {
    console.error(`Could not increment ${metricKey}:`, error);
  }
}

async function handlePlay(domId, previewUrl) {
  window.playBeat(domId, previewUrl);
  await incrementMetric(domId, "plays");
}

async function trackDownload(domId) {
  await incrementMetric(domId, "downloads");
}

function displayBeats(beats) {
  if (!Array.isArray(beats) || beats.length === 0) {
    beatsGrid.innerHTML = "<p>No beats available yet.</p>";
    return;
  }

  beatStore.clear();

  beatsGrid.innerHTML = beats
    .map((beat) => {
      beatStore.set(beat.domId, beat);

      const previewButton = beat.preview
        ? `<button onclick="handlePlay('${escapeHtml(beat.domId)}', '${escapeHtml(beat.preview)}')">▶ Play</button>`
        : `<button disabled>No Preview</button>`;

      const downloadButton = beat.preview
        ? `<a href="${escapeHtml(beat.preview)}" download onclick="trackDownload('${escapeHtml(beat.domId)}')"><button>⬇ Download</button></a>`
        : `<button disabled>No Download</button>`;

      const featuredBadge = beat.featured ? `<span style="display:inline-block;margin-bottom:8px;padding:2px 8px;border-radius:999px;background:#ffe08a;color:#2c2400;font-size:11px;font-weight:700;">FEATURED</span>` : "";

      return `
        <div class="beat-card">
          <div class="cover">
            <img src="${escapeHtml(beat.cover)}" alt="${escapeHtml(beat.title)} cover art">
          </div>

          ${featuredBadge}
          <h3>${escapeHtml(beat.title)}</h3>
          <p>${escapeHtml(beat.genre)} • ${escapeHtml(beat.bpm)} BPM • ${escapeHtml(beat.key)}</p>
          <p style="font-size:12px; opacity:.8;">▶ ${escapeHtml(beat.plays)} plays • ⬇ ${escapeHtml(beat.downloads)} downloads</p>

          <div class="waveform" id="wave-${escapeHtml(beat.domId)}"></div>

          <div class="controls">
            ${previewButton}
            ${downloadButton}
          </div>

          <div class="beat-footer">
            <span class="price">${escapeHtml(beat.price)}</span>
            <button class="buy-btn" onclick="openModal('${escapeHtml(beat.domId)}', '${escapeHtml(beat.title)}', '${escapeHtml(beat.price)}')">Buy</button>
          </div>
        </div>
      `;
    })
    .join("");
}

async function loadBeats() {
  const fallbackNormalized = fallbackBeats.map((beat, index) => normalizeBeat(beat, index));
  displayBeats(fallbackNormalized);

  try {
    const response = await fetch(`${BACKEND_BASE_URL}/api/beats`);
    const payload = await response.json();

    if (response.ok && Array.isArray(payload.beats)) {
      const allBeats = mergeBeats(fallbackBeats, payload.beats);
      displayBeats(allBeats);
      return;
    }
  } catch (error) {
    console.error("Could not load beats from backend:", error);
  }

  if (!window.db) {
    return;
  }

  try {
    let { data, error } = await window.db
      .from("beats")
      .select("*")
      .order("created_at", { ascending: false });

    if (error && String(error.message || "").toLowerCase().includes("created_at")) {
      const retryResult = await window.db.from("beats").select("*");
      data = retryResult.data;
      error = retryResult.error;
    }

    if (error) {
      console.error("Could not load Supabase beats:", error);
      return;
    }

    const allBeats = mergeBeats(fallbackBeats, data || []);
    displayBeats(allBeats);
  } catch (error) {
    console.error("Could not load Supabase beats:", error);
  }
}

function openModal(domId, title, price) {
  modalTitle.textContent = title;
  modalPrice.textContent = price;
  modal.style.display = "flex";
  incrementMetric(domId, "buyClicks");
}

function closeModal() {
  modal.style.display = "none";
}

window.openModal = openModal;
window.closeModal = closeModal;
window.handlePlay = handlePlay;
window.trackDownload = trackDownload;

loadBeats();
