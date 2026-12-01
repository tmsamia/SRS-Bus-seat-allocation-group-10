const express = require("express");
const cors = require("cors");
const { gpsStore, sampleOccupancyStore } = require("./data/sampleData");
const { isValidCoordinates, buildBusLiveStatus } = require("./utils/gpsValidator");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    service: "CoU Bus Seat Allocation - Group 10 GPS & Occupancy Backend",
    status: "Running"
  });
});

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

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
