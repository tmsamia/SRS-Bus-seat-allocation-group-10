const express = require("express");
const cors = require("cors");
const path = require("path");
const { gpsStore, sampleOccupancyStore } = require("./data/sampleData");
const { isValidCoordinates, buildBusLiveStatus } = require("./utils/gpsValidator");
const { calculateSeatOccupancy } = require("./utils/occupancyCalculator");
const {
  refreshConfig,
  watchSubscriptions,
  alertFeed,
  evaluateBusTransitions,
  addBusWatch,
  removeBusWatch,
  simulateLiveTick
} = require("./utils/alertManager");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Initialize baseline state tracking
evaluateBusTransitions(gpsStore, sampleOccupancyStore);

// Member 3 (Rima - 12208029) & Member 5 (Sumaia - 12208030): Web Dashboard
app.use(express.static(path.join(__dirname, "public")));

// API Health Check
app.get("/api/health", (req, res) => {
  res.json({
    service: "CoU Bus Seat Allocation - Group 10 Live Occupancy System",
    members: [
      "Member 1: Tasmia (12208023) - Backend & GPS Data Handling",
      "Member 2: Mahmuda (12208010) - Seat Occupancy Calculation",
      "Member 3: Rima (12208029) - Web-based Live Occupancy Dashboard",
      "Member 4: Mimo (12208028) - Flutter Android Live Occupancy Interface",
      "Member 5: Sumaia (12208030) - Automatic Refresh & Occupancy Alerts"
    ],
    status: "Running"
  });
});

// Member 1: Receive & Validate Live GPS Data
app.post("/api/gps/update", (req, res) => {
  const { bus_id, trip_id, latitude, longitude, speed_kmh } = req.body;

  if (!bus_id || !trip_id) {
    return res.status(400).json({
      success: false,
      message: "bus_id and trip_id are required."
    });
  }

  if (!isValidCoordinates(latitude, longitude)) {
    return res.status(400).json({
      success: false,
      message: "Invalid GPS latitude or longitude values."
    });
  }

  const existingBus = gpsStore[bus_id] || {
    bus_id,
    bus_name: `CoU Bus (${bus_id})`,
    route: "Assigned Route"
  };

  gpsStore[bus_id] = {
    ...existingBus,
    trip_id,
    latitude,
    longitude,
    speed_kmh: typeof speed_kmh === "number" ? speed_kmh : 0,
    last_updated: new Date().toISOString(),
    gps_active: true
  };

  const { newAlerts } = evaluateBusTransitions(gpsStore, sampleOccupancyStore);

  return res.status(200).json({
    success: true,
    message: "GPS location updated successfully.",
    data: gpsStore[bus_id],
    triggered_alerts: newAlerts
  });
});

// Member 2: Update Passenger Counts (Boarded / Booked) for a Trip
app.post("/api/occupancy/update", (req, res) => {
  const { trip_id, total_seats, boarded_seats, booked_seats } = req.body;

  if (!trip_id || typeof total_seats !== "number" || total_seats <= 0) {
    return res.status(400).json({
      success: false,
      message: "Valid trip_id and positive total_seats are required."
    });
  }

  const existing = sampleOccupancyStore[trip_id] || {
    total_seats,
    boarded_seats: 0,
    booked_seats: 0
  };

  sampleOccupancyStore[trip_id] = {
    total_seats,
    boarded_seats: typeof boarded_seats === "number" ? boarded_seats : existing.boarded_seats,
    booked_seats: typeof booked_seats === "number" ? booked_seats : existing.booked_seats
  };

  const { newAlerts } = evaluateBusTransitions(gpsStore, sampleOccupancyStore);

  const calculated = calculateSeatOccupancy({
    totalSeats: sampleOccupancyStore[trip_id].total_seats,
    boardedSeats: sampleOccupancyStore[trip_id].boarded_seats,
    bookedSeats: sampleOccupancyStore[trip_id].booked_seats,
    useBookingFallback: false
  });

  return res.status(200).json({
    success: true,
    trip_id,
    occupancy: calculated,
    triggered_alerts: newAlerts
  });
});

// Member 2: Standalone Occupancy Calculation Endpoint
app.post("/api/occupancy/calculate", (req, res) => {
  const {
    total_seats,
    boarded_seats = 0,
    booked_seats = 0,
    use_booking_fallback = false
  } = req.body;

  if (typeof total_seats !== "number" || total_seats <= 0) {
    return res.status(400).json({
      success: false,
      message: "total_seats must be a positive number."
    });
  }

  const result = calculateSeatOccupancy({
    totalSeats: total_seats,
    boardedSeats: boarded_seats,
    bookedSeats: booked_seats,
    useBookingFallback: Boolean(use_booking_fallback)
  });

  return res.status(200).json({
    success: true,
    occupancy: result
  });
});

// Member 2: Get Occupancy for a Specific Trip
app.get("/api/occupancy/:trip_id", (req, res) => {
  const { trip_id } = req.params;
  const record = sampleOccupancyStore[trip_id];

  if (!record) {
    return res.status(404).json({
      success: false,
      message: `Occupancy data for trip '${trip_id}' not found.`
    });
  }

  const result = calculateSeatOccupancy({
    totalSeats: record.total_seats,
    boardedSeats: record.boarded_seats,
    bookedSeats: record.booked_seats,
    useBookingFallback: false
  });

  return res.status(200).json({
    success: true,
    trip_id,
    occupancy: result
  });
});

// Member 5 (Sumaia - 12208030): Get & Update Configurable Refresh Interval (FR-G10-03: 15-30s)
app.get("/api/refresh-config", (req, res) => {
  res.status(200).json({
    success: true,
    config: refreshConfig
  });
});

app.post("/api/refresh-config", (req, res) => {
  const { interval_seconds, auto_refresh_enabled } = req.body;

  if (typeof interval_seconds === "number") {
    if (interval_seconds < refreshConfig.min_seconds || interval_seconds > refreshConfig.max_seconds) {
      return res.status(400).json({
        success: false,
        message: `interval_seconds must be between ${refreshConfig.min_seconds} and ${refreshConfig.max_seconds} seconds.`
      });
    }
    refreshConfig.interval_seconds = interval_seconds;
  }

  if (typeof auto_refresh_enabled === "boolean") {
    refreshConfig.auto_refresh_enabled = auto_refresh_enabled;
  }

  return res.status(200).json({
    success: true,
    config: refreshConfig
  });
});

// Member 5 (Sumaia): Watch a Full Bus & Request Notification when Seat Becomes Available (FR-G10-07)
app.get("/api/alerts/watches", (req, res) => {
  res.status(200).json({
    success: true,
    watches: watchSubscriptions.filter((w) => w.active)
  });
});

app.post("/api/alerts/watch", (req, res) => {
  const { bus_id, rider_id } = req.body;

  if (!bus_id || !gpsStore[bus_id]) {
    return res.status(404).json({
      success: false,
      message: `Valid bus_id is required. Bus '${bus_id}' not found.`
    });
  }

  const watch = addBusWatch({
    bus_id,
    rider_id: rider_id || "Student-Rider"
  });

  return res.status(201).json({
    success: true,
    message: `Watching ${bus_id}. You will be notified when occupancy drops from Full to a lower state.`,
    watch
  });
});

app.delete("/api/alerts/watch/:watch_id", (req, res) => {
  const removed = removeBusWatch(req.params.watch_id);
  if (!removed) {
    return res.status(404).json({
      success: false,
      message: "Watch subscription not found."
    });
  }
  return res.status(200).json({
    success: true,
    message: "Watch cancelled."
  });
});

// Member 5 (Sumaia): Get Recent Occupancy Alerts & Triggered Watch Notifications (FR-G10-04 & FR-G10-07)
app.get("/api/alerts", (req, res) => {
  res.status(200).json({
    success: true,
    alerts: alertFeed
  });
});

// Member 5 (Sumaia): Simulate Live Passenger Changes to Test Auto-Refresh & Watch Notifications
app.post("/api/simulate/tick", (req, res) => {
  const outcome = simulateLiveTick(gpsStore, sampleOccupancyStore);
  res.status(200).json({
    success: true,
    timestamp: new Date().toISOString(),
    triggered_alerts: outcome ? outcome.newAlerts : [],
    buses: outcome ? outcome.buses : []
  });
});

// Combined Live GPS + Seat Occupancy for ALL Buses (Includes Alerts & Watches)
app.get("/api/buses/live-status", (req, res) => {
  const { buses, newAlerts } = evaluateBusTransitions(gpsStore, sampleOccupancyStore);

  res.status(200).json({
    success: true,
    timestamp: new Date().toISOString(),
    refresh_config: refreshConfig,
    active_watches: watchSubscriptions.filter((w) => w.active),
    recent_alerts: alertFeed.slice(0, 10),
    newly_triggered_alerts: newAlerts,
    total_buses: buses.length,
    buses
  });
});

// Combined Live GPS + Seat Occupancy for a Single Bus
app.get("/api/buses/:bus_id/live-status", (req, res) => {
  const { bus_id } = req.params;
  const bus = gpsStore[bus_id];

  if (!bus) {
    return res.status(404).json({
      success: false,
      message: `Bus with ID '${bus_id}' not found.`
    });
  }

  const occupancy = sampleOccupancyStore[bus.trip_id] || {
    total_seats: 50,
    boarded_seats: 0,
    booked_seats: 0
  };

  const combinedData = buildBusLiveStatus(bus, occupancy);
  res.status(200).json({
    success: true,
    data: combinedData
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Web Dashboard available at http://localhost:${PORT}/`);
  console.log(`Android Emulator API URL: http://10.0.2.2:${PORT}/api/buses/live-status`);
});
