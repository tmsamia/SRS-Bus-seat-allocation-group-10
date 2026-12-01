// Member 3 (Rima - 12208029): Web-based Live Occupancy Dashboard Logic

const isLocalLiveServer =
  ["localhost", "127.0.0.1"].includes(window.location.hostname) &&
  window.location.port !== "5000";
const API_URL = isLocalLiveServer
  ? "http://localhost:5000/api/buses/live-status"
  : "/api/buses/live-status";

// Fallback sample data in case standalone frontend is opened without backend
const FALLBACK_SAMPLE_BUSES = [
  {
    bus_id: "BUS-01",
    trip_id: "TRIP-101",
    bus_name: "Provati",
    route: "Kandirpar -> Kotbari -> CoU Campus",
    location: {
      status: "LIVE_GPS",
      latitude: 23.4315,
      longitude: 91.1362,
      speed_kmh: 35,
      last_updated: new Date().toISOString()
    },
    occupancy: {
      data_source: "LIVE_BOARDING",
      total_seats: 50,
      occupied_seats: 32,
      available_seats: 18,
      occupancy_percentage: 64,
      status: "Available"
    }
  },
  {
    bus_id: "BUS-02",
    trip_id: "TRIP-102",
    bus_name: "Surjamukhi",
    route: "Tomsom Bridge -> CoU Campus",
    location: {
      status: "LIVE_GPS",
      latitude: 23.4480,
      longitude: 91.1785,
      speed_kmh: 28,
      last_updated: new Date().toISOString()
    },
    occupancy: {
      data_source: "LIVE_BOARDING",
      total_seats: 50,
      occupied_seats: 47,
      available_seats: 3,
      occupancy_percentage: 94,
      status: "Nearly Full"
    }
  },
  {
    bus_id: "BUS-03",
    trip_id: "TRIP-103",
    bus_name: "Banalata",
    route: "Alekharchar -> CoU Campus",
    location: {
      status: "GPS_UNAVAILABLE_FALLBACK",
      latitude: null,
      longitude: null,
      speed_kmh: 0,
      last_updated: "2026-11-30T08:00:00.000Z"
    },
    occupancy: {
      data_source: "BOOKING_FALLBACK",
      total_seats: 45,
      occupied_seats: 40,
      available_seats: 5,
      occupancy_percentage: 89,
      status: "Nearly Full"
    }
  },
  {
    bus_id: "BUS-04",
    trip_id: "TRIP-104",
    bus_name: "Padma",
    route: "Chawk Bazar -> CoU Campus",
    location: {
      status: "LIVE_GPS",
      latitude: 23.4521,
      longitude: 91.1842,
      speed_kmh: 30,
      last_updated: new Date().toISOString()
    },
    occupancy: {
      data_source: "LIVE_BOARDING",
      total_seats: 50,
      occupied_seats: 50,
      available_seats: 0,
      occupancy_percentage: 100,
      status: "Full"
    }
  }
];

let allBuses = [];
let activeFilter = "ALL";
let searchQuery = "";

const busGridEl = document.getElementById("busGrid");
const emptyStateEl = document.getElementById("emptyState");
const searchInputEl = document.getElementById("searchInput");
const refreshBtnEl = document.getElementById("refreshBtn");
const connectionBadgeEl = document.getElementById("connectionBadge");
const lastUpdatedTimeEl = document.getElementById("lastUpdatedTime");

function getStatusClasses(status) {
  if (status === "Full") {
    return {
      badge: "badge-full",
      fill: "fill-full",
      text: "text-full"
    };
  }
  if (status === "Nearly Full") {
    return {
      badge: "badge-nearly",
      fill: "fill-nearly",
      text: "text-nearly"
    };
  }
  return {
    badge: "badge-available",
    fill: "fill-available",
    text: "text-available"
  };
}

function updateSummaryStats(buses) {
  const total = buses.length;
  const available = buses.filter((b) => b.occupancy.status === "Available").length;
  const nearlyFull = buses.filter((b) => b.occupancy.status === "Nearly Full").length;
  const full = buses.filter((b) => b.occupancy.status === "Full").length;

  document.getElementById("statTotalBuses").textContent = total;
  document.getElementById("statAvailableBuses").textContent = available;
  document.getElementById("statNearlyFullBuses").textContent = nearlyFull;
  document.getElementById("statFullBuses").textContent = full;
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
  } catch (err) {
    allBuses = FALLBACK_SAMPLE_BUSES;
    connectionBadgeEl.textContent = "Sample Data Mode";
    connectionBadgeEl.className = "conn-badge conn-fallback";
  }

  lastUpdatedTimeEl.textContent = new Date().toLocaleTimeString();
  updateSummaryStats(allBuses);
  renderBuses();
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

// Initial Load
fetchBusOccupancyData();
