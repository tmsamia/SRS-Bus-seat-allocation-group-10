// Member 3 (Rima - 12208029) & Member 5 (Sumaia - 12208030)
// Web Dashboard + Automatic Refresh (15-30s) + Occupancy Alerts + Watched-Bus Notifications

const API_URL = "/api/buses/live-status";

let allBuses = [];
let previousStatuses = {};
let watchedBusIds = new Set(); // Local + backend synced watched buses
let activeAlerts = [];
let activeFilter = "ALL";
let searchQuery = "";

// Auto-Refresh State (FR-G10-03: Configurable 15-30s)
let refreshIntervalSeconds = 15;
let countdownRemaining = 15;
let autoRefreshEnabled = true;
let countdownTimerId = null;

const busGridEl = document.getElementById("busGrid");
const emptyStateEl = document.getElementById("emptyState");
const searchInputEl = document.getElementById("searchInput");
const refreshBtnEl = document.getElementById("refreshBtn");
const simulateBtnEl = document.getElementById("simulateBtn");
const connectionBadgeEl = document.getElementById("connectionBadge");
const lastUpdatedTimeEl = document.getElementById("lastUpdatedTime");

const autoRefreshToggleEl = document.getElementById("autoRefreshToggle");
const refreshIntervalSelectEl = document.getElementById("refreshIntervalSelect");
const countdownSecondsEl = document.getElementById("countdownSeconds");
const activeWatchCountEl = document.getElementById("activeWatchCount");
const alertPanelEl = document.getElementById("alertPanel");
const alertListEl = document.getElementById("alertList");
const clearAlertsBtnEl = document.getElementById("clearAlertsBtn");
const toastContainerEl = document.getElementById("toastContainer");

function showToast(message, variant = "info") {
  const toast = document.createElement("div");
  toast.className = `toast toast-${variant}`;
  toast.textContent = message;
  toastContainerEl.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 6000);
}

function addAlertBanner(message, severity = "WARNING") {
  activeAlerts.unshift({
    message,
    severity,
    time: new Date().toLocaleTimeString()
  });
  if (activeAlerts.length > 6) {
    activeAlerts.length = 6;
  }
  renderAlerts();
}

function renderAlerts() {
  if (activeAlerts.length === 0) {
    alertPanelEl.classList.add("hidden");
    alertListEl.innerHTML = "";
    return;
  }

  alertPanelEl.classList.remove("hidden");
  alertListEl.innerHTML = activeAlerts
    .map((a) => {
      const cls =
        a.severity === "CRITICAL"
          ? "alert-critical"
          : a.severity === "INFO"
          ? "alert-info"
          : "alert-warning";
      return `
        <li class="alert-item ${cls}">
          <span>${a.message}</span>
          <small>${a.time}</small>
        </li>
      `;
    })
    .join("");
}

function getStatusClasses(status) {
  if (status === "Full") {
    return { badge: "badge-full", fill: "fill-full", text: "text-full" };
  }
  if (status === "Nearly Full") {
    return { badge: "badge-nearly", fill: "fill-nearly", text: "text-nearly" };
  }
  return { badge: "badge-available", fill: "fill-available", text: "text-available" };
}

function updateSummaryStats(buses) {
  document.getElementById("statTotalBuses").textContent = buses.length;
  document.getElementById("statAvailableBuses").textContent = buses.filter(
    (b) => b.occupancy.status === "Available"
  ).length;
  document.getElementById("statNearlyFullBuses").textContent = buses.filter(
    (b) => b.occupancy.status === "Nearly Full"
  ).length;
  document.getElementById("statFullBuses").textContent = buses.filter(
    (b) => b.occupancy.status === "Full"
  ).length;
  activeWatchCountEl.textContent = watchedBusIds.size;
}

function formatLocationText(location) {
  if (
    location &&
    typeof location.latitude === "number" &&
    typeof location.longitude === "number"
  ) {
    return `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)} (${location.speed_kmh} km/h)`;
  }
  return "GPS Signal Offline";
}

// Member 5: Detect state transitions (FR-G10-04 & FR-G10-07)
function evaluateClientTransitions(buses) {
  buses.forEach((bus) => {
    const currStatus = bus.occupancy.status;
    const prevStatus = previousStatuses[bus.bus_id];

    if (prevStatus && prevStatus !== currStatus) {
      // FR-G10-04: Warn when bus becomes Nearly Full or Full
      if (currStatus === "Nearly Full" || currStatus === "Full") {
        const msg = `Alert: ${bus.bus_name} (${bus.bus_id}) is now ${currStatus} (${bus.occupancy.occupancy_percentage}% full).`;
        addAlertBanner(msg, currStatus === "Full" ? "CRITICAL" : "WARNING");
        showToast(msg, "warning");
      }

      // FR-G10-07: Notify rider when watched Full bus drops to Nearly Full or Available
      if (
        prevStatus === "Full" &&
        (currStatus === "Nearly Full" || currStatus === "Available") &&
        watchedBusIds.has(bus.bus_id)
      ) {
        watchedBusIds.delete(bus.bus_id);
        const msg = `Seat Available! Watched bus ${bus.bus_name} (${bus.bus_id}) changed from Full to ${currStatus} (${bus.occupancy.available_seats} seat(s) free).`;
        addAlertBanner(msg, "INFO");
        showToast(msg, "success");
      }
    }

    previousStatuses[bus.bus_id] = currStatus;
  });
}

async function toggleWatchBus(busId, busName) {
  if (watchedBusIds.has(busId)) {
    watchedBusIds.delete(busId);
    showToast(`Stopped watching ${busName} (${busId}).`, "info");
  } else {
    watchedBusIds.add(busId);
    try {
      await fetch("/api/alerts/watch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bus_id: busId, rider_id: "Web-Rider" })
      });
    } catch (_) {}
    showToast(
      `Watching ${busName} (${busId}). You will be alerted if a seat opens up!`,
      "success"
    );
  }
  updateSummaryStats(allBuses);
  renderBuses();
}

function renderBuses() {
  const filtered = allBuses.filter((bus) => {
    const matchesStatus =
      activeFilter === "ALL" || bus.occupancy.status === activeFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      bus.bus_name.toLowerCase().includes(q) ||
      bus.bus_id.toLowerCase().includes(q) ||
      bus.trip_id.toLowerCase().includes(q) ||
      bus.route.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  if (filtered.length === 0) {
    busGridEl.innerHTML = "";
    emptyStateEl.classList.remove("hidden");
    return;
  }

  emptyStateEl.classList.add("hidden");

  busGridEl.innerHTML = filtered
    .map((bus) => {
      const occ = bus.occupancy;
      const loc = bus.location;
      const cls = getStatusClasses(occ.status);
      const isLiveGps = loc.status === "LIVE_GPS";
      const isFull = occ.status === "Full";
      const isWatching = watchedBusIds.has(bus.bus_id);

      const watchHtml =
        isFull || isWatching
          ? `
            <div class="watch-action-box ${isWatching ? "watching" : ""}">
              <span class="watch-hint">
                ${
                  isWatching
                    ? "Watching: Will alert when a seat opens"
                    : "Bus is Full — get notified if a seat frees up"
                }
              </span>
              <button
                type="button"
                class="btn-watch ${isWatching ? "watching" : ""}"
                onclick="toggleWatchBus('${bus.bus_id}', '${bus.bus_name}')"
              >
                ${isWatching ? "Watching" : "Notify Me"}
              </button>
            </div>
          `
          : "";

      return `
        <article class="bus-card">
          <div class="card-header">
            <div>
              <div class="bus-ids">${bus.bus_id} • ${bus.trip_id}</div>
              <h2 class="bus-name">${bus.bus_name}</h2>
              <p class="bus-route">${bus.route}</p>
            </div>
            <span class="status-badge ${cls.badge}">${occ.status}</span>
          </div>

          <div class="progress-section">
            <div class="progress-header">
              <span>Seat Occupancy</span>
              <span class="${cls.text}">${occ.occupancy_percentage}%</span>
            </div>
            <div class="progress-track">
              <div
                class="progress-fill ${cls.fill}"
                style="width: ${Math.min(100, occ.occupancy_percentage)}%"
              ></div>
            </div>
          </div>

          <div class="seat-stats">
            <div class="seat-stat-item">
              <span>Total Seats</span>
              <strong>${occ.total_seats}</strong>
            </div>
            <div class="seat-stat-item">
              <span>Occupied</span>
              <strong>${occ.occupied_seats}</strong>
            </div>
            <div class="seat-stat-item">
              <span>Available</span>
              <strong class="${cls.text}">${occ.available_seats}</strong>
            </div>
          </div>

          ${watchHtml}

          <div class="card-meta">
            <div class="meta-row">
              <span>Location:</span>
              <strong>${formatLocationText(loc)}</strong>
            </div>
            <div class="meta-row">
              <span>Data Source:</span>
              <span class="source-pill ${isLiveGps ? "source-live" : "source-fallback"}">
                ${isLiveGps ? "LIVE GPS + BOARDING" : "BOOKING FALLBACK"}
              </span>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

async function fetchBusOccupancyData() {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error("API unavailable");
    const payload = await response.json();

    allBuses = Array.isArray(payload.buses) ? payload.buses : [];
    connectionBadgeEl.textContent = "Live Backend API";
    connectionBadgeEl.className = "conn-badge conn-live";
  } catch (_) {
    connectionBadgeEl.textContent = "Offline / Retry";
    connectionBadgeEl.className = "conn-badge conn-fallback";
  }

  evaluateClientTransitions(allBuses);
  lastUpdatedTimeEl.textContent = new Date().toLocaleTimeString();
  countdownRemaining = refreshIntervalSeconds;
  countdownSecondsEl.textContent = countdownRemaining;
  updateSummaryStats(allBuses);
  renderBuses();
}

async function triggerSimulatedPassengerChange() {
  try {
    await fetch("/api/simulate/tick", { method: "POST" });
    await fetchBusOccupancyData();
  } catch (_) {
    showToast("Could not reach backend simulation endpoint.", "warning");
  }
}

function startAutoRefreshLoop() {
  if (countdownTimerId) {
    clearInterval(countdownTimerId);
  }
  countdownRemaining = refreshIntervalSeconds;
  countdownSecondsEl.textContent = countdownRemaining;

  countdownTimerId = setInterval(() => {
    if (!autoRefreshEnabled) return;
    countdownRemaining -= 1;
    if (countdownRemaining <= 0) {
      fetchBusOccupancyData();
    } else {
      countdownSecondsEl.textContent = countdownRemaining;
    }
  }, 1000);
}

// Event Listeners
searchInputEl.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  renderBuses();
});

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    renderBuses();
  });
});

refreshBtnEl.addEventListener("click", fetchBusOccupancyData);
simulateBtnEl.addEventListener("click", triggerSimulatedPassengerChange);

clearAlertsBtnEl.addEventListener("click", () => {
  activeAlerts = [];
  renderAlerts();
});

autoRefreshToggleEl.addEventListener("change", async (e) => {
  autoRefreshEnabled = e.target.checked;
  try {
    await fetch("/api/refresh-config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auto_refresh_enabled: autoRefreshEnabled })
    });
  } catch (_) {}
});

refreshIntervalSelectEl.addEventListener("change", async (e) => {
  refreshIntervalSeconds = Number(e.target.value) || 15;
  countdownRemaining = refreshIntervalSeconds;
  countdownSecondsEl.textContent = countdownRemaining;
  try {
    await fetch("/api/refresh-config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interval_seconds: refreshIntervalSeconds })
    });
  } catch (_) {}
});

// Expose toggleWatchBus globally for card buttons
window.toggleWatchBus = toggleWatchBus;

// Initial Load + Start Configurable 15-30s Auto-Refresh Loop
fetchBusOccupancyData();
startAutoRefreshLoop();
