const express = require("express");
const cors = require("cors");
const path = require("path");
const { gpsStore, sampleOccupancyStore } = require("./data/sampleData");
const { isValidCoordinates, buildBusLiveStatus } = require("./utils/gpsValidator");
const { calculateSeatOccupancy } = require("./utils/occupancyCalculator");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Member 3 (Rima - 12208029): Serve Web-based Live Occupancy Dashboard
app.use(express.static(path.join(__dirname, "public")));

// API Status Check
app.get("/api/health", (req, res) => {
  res.json({
    service: "CoU Bus Seat Allocation - Group 10 Live Occupancy System",
    members: [
      "Member 1: Tasmia (12208023) - Backend & GPS Data Handling",
      "Member 2: Mahmuda (12208010) - Seat Occupancy Calculation",
      "Member 3: Rima (12208029) - Web-based Live Occupancy Dashboard",
      "Member 4: Mimo (12208028) - Flutter Android Live Occupancy Interface"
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

  return res.status(200).json({
    success: true,
    message: "GPS location updated successfully.",
    data: gpsStore[bus_id]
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

  const calculated = calculateSeatOccupancy({
    totalSeats: sampleOccupancyStore[trip_id].total_seats,
    boardedSeats: sampleOccupancyStore[trip_id].boarded_seats,
    bookedSeats: sampleOccupancyStore[trip_id].booked_seats,
    useBookingFallback: false
  });

  return res.status(200).json({
    success: true,
    trip_id,
    occupancy: calculated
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

// Combined Live GPS + Seat Occupancy for ALL Buses (Web & Flutter Android)
app.get("/api/buses/live-status", (req, res) => {
  const results = Object.values(gpsStore).map((bus) => {
    const occupancy = sampleOccupancyStore[bus.trip_id] || {
      total_seats: 50,
      boarded_seats: 0,
      booked_seats: 0
    };
    return buildBusLiveStatus(bus, occupancy);
  });

  res.status(200).json({
    success: true,
    timestamp: new Date().toISOString(),
    total_buses: results.length,
    buses: results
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
