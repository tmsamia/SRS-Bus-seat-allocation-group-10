const { buildBusLiveStatus } = require("./gpsValidator");

/**
 * Member 5 (Sumaia - 12208030): Automatic Refresh Config, Occupancy Alerts & Watched Bus Notifications
 * Implements FR-G10-03 (15-30s refresh config), FR-G10-04 (Nearly Full/Full alerts),
 * and FR-G10-07 (Notification when a watched bus changes from Full to a lower occupancy state).
 */
const refreshConfig = {
  interval_seconds: 15,
  min_seconds: 15,
  max_seconds: 30,
  auto_refresh_enabled: true
};

// Track previous occupancy states per bus_id to detect transitions
const previousBusStates = {};

// Active watch subscriptions: [{ watch_id, rider_id, bus_id, created_at, active }]
const watchSubscriptions = [];

// Generated alerts & rider notifications log
const alertFeed = [];

function recordAlert(alertObj) {
  const entry = {
    alert_id: `ALT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    ...alertObj
  };
  alertFeed.unshift(entry);
  if (alertFeed.length > 50) {
    alertFeed.length = 50;
  }
  return entry;
}

function evaluateBusTransitions(gpsStore, sampleOccupancyStore) {
  const newAlerts = [];

  const buses = Object.values(gpsStore).map((bus) => {
    const occupancy = sampleOccupancyStore[bus.trip_id] || {
      total_seats: 50,
      boarded_seats: 0,
      booked_seats: 0
    };
    const liveStatus = buildBusLiveStatus(bus, occupancy);
    const currentStatus = liveStatus.occupancy.status;
    const prevStatus = previousBusStates[bus.bus_id];

    if (prevStatus && prevStatus !== currentStatus) {
      // FR-G10-04: Alert when a bus transitions into Nearly Full or Full
      if (currentStatus === "Nearly Full" || currentStatus === "Full") {
        const alert = recordAlert({
          type: "THRESHOLD_ALERT",
          severity: currentStatus === "Full" ? "CRITICAL" : "WARNING",
          bus_id: liveStatus.bus_id,
          bus_name: liveStatus.bus_name,
          trip_id: liveStatus.trip_id,
          previous_status: prevStatus,
          current_status: currentStatus,
          occupancy_percentage: liveStatus.occupancy.occupancy_percentage,
          available_seats: liveStatus.occupancy.available_seats,
          message: `${liveStatus.bus_name} (${liveStatus.bus_id}) is now ${currentStatus} (${liveStatus.occupancy.occupancy_percentage}% occupied, ${liveStatus.occupancy.available_seats} seats left).`
        });
        newAlerts.push(alert);
      }

      // FR-G10-07: Notify riders watching a bus that drops from Full to Nearly Full or Available
      if (
        prevStatus === "Full" &&
        (currentStatus === "Nearly Full" || currentStatus === "Available")
      ) {
        const matchingWatches = watchSubscriptions.filter(
          (w) => w.active && w.bus_id === liveStatus.bus_id
        );

        matchingWatches.forEach((watch) => {
          watch.active = false;
          watch.triggered_at = new Date().toISOString();

          const notif = recordAlert({
            type: "WATCHED_BUS_SEAT_FREED",
            severity: "INFO",
            watch_id: watch.watch_id,
            rider_id: watch.rider_id,
            bus_id: liveStatus.bus_id,
            bus_name: liveStatus.bus_name,
            trip_id: liveStatus.trip_id,
            previous_status: prevStatus,
            current_status: currentStatus,
            available_seats: liveStatus.occupancy.available_seats,
            message: `Seat Alert for ${watch.rider_id}: Watched bus ${liveStatus.bus_name} (${liveStatus.bus_id}) changed from Full to ${currentStatus} (${liveStatus.occupancy.available_seats} seat(s) available now).`
          });
          newAlerts.push(notif);
        });
      }
    }

    previousBusStates[bus.bus_id] = currentStatus;
    return liveStatus;
  });

  return { buses, newAlerts };
}

function addBusWatch({ bus_id, rider_id = "Student-Rider" }) {
  const existing = watchSubscriptions.find(
    (w) => w.active && w.bus_id === bus_id && w.rider_id === rider_id
  );
  if (existing) {
    return existing;
  }

  const watch = {
    watch_id: `WATCH-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    bus_id,
    rider_id,
    created_at: new Date().toISOString(),
    active: true
  };
  watchSubscriptions.push(watch);
  return watch;
}

function removeBusWatch(watch_id) {
  const idx = watchSubscriptions.findIndex((w) => w.watch_id === watch_id);
  if (idx === -1) return false;
  watchSubscriptions.splice(idx, 1);
  return true;
}

function simulateLiveTick(gpsStore, sampleOccupancyStore) {
  // Simulates realistic passenger boarding/deboarding changes for testing auto-refresh & alerts
  const tripIds = Object.keys(sampleOccupancyStore);
  if (tripIds.length === 0) return null;

  // Toggle TRIP-104 (Padma) between Full (50) and Nearly Full (48) so watched-bus notification can be demonstrated easily
  if (sampleOccupancyStore["TRIP-104"]) {
    const padma = sampleOccupancyStore["TRIP-104"];
    if (padma.boarded_seats >= padma.total_seats) {
      padma.boarded_seats = 48;
      padma.booked_seats = 48;
    } else {
      padma.boarded_seats = 50;
      padma.booked_seats = 50;
    }
  }

  // Slightly vary TRIP-101 (Provati) passenger count between 30 and 42 (crosses 80% threshold)
  if (sampleOccupancyStore["TRIP-101"]) {
    const provati = sampleOccupancyStore["TRIP-101"];
    provati.boarded_seats = provati.boarded_seats >= 41 ? 32 : provati.boarded_seats + 3;
    provati.booked_seats = Math.max(provati.booked_seats, provati.boarded_seats);
  }

  // Refresh GPS timestamps for active buses so they stay LIVE_GPS during simulation
  ["BUS-01", "BUS-02", "BUS-04"].forEach((id) => {
    if (gpsStore[id]) {
      gpsStore[id].last_updated = new Date().toISOString();
      gpsStore[id].gps_active = true;
    }
  });

  return evaluateBusTransitions(gpsStore, sampleOccupancyStore);
}

module.exports = {
  refreshConfig,
  watchSubscriptions,
  alertFeed,
  evaluateBusTransitions,
  addBusWatch,
  removeBusWatch,
  simulateLiveTick
};
