const gpsStore = {
  "BUS-01": {
    bus_id: "BUS-01",
    trip_id: "TRIP-101",
    bus_name: "Provati",
    route: "Kandirpar -> Kotbari -> CoU Campus",
    latitude: 23.4315,
    longitude: 91.1362,
    speed_kmh: 35,
    last_updated: new Date().toISOString(),
    gps_active: true
  },
  "BUS-02": {
    bus_id: "BUS-02",
    trip_id: "TRIP-102",
    bus_name: "Surjamukhi",
    route: "Tomsom Bridge -> CoU Campus",
    latitude: 23.4480,
    longitude: 91.1785,
    speed_kmh: 28,
    last_updated: new Date().toISOString(),
    gps_active: true
  },
  "BUS-03": {
    bus_id: "BUS-03",
    trip_id: "TRIP-103",
    bus_name: "Banalata",
    route: "Alekharchar -> CoU Campus",
    latitude: null,
    longitude: null,
    speed_kmh: 0,
    last_updated: "2026-11-30T08:00:00.000Z",
    gps_active: false
  },
  "BUS-04": {
    bus_id: "BUS-04",
    trip_id: "TRIP-104",
    bus_name: "Padma",
    route: "Chawk Bazar -> CoU Campus",
    latitude: 23.4521,
    longitude: 91.1842,
    speed_kmh: 30,
    last_updated: new Date().toISOString(),
    gps_active: true
  }
};

const sampleOccupancyStore = {
  "TRIP-101": {
    total_seats: 50,
    boarded_seats: 32,
    booked_seats: 35
  },
  "TRIP-102": {
    total_seats: 50,
    boarded_seats: 47,
    booked_seats: 48
  },
  "TRIP-103": {
    total_seats: 45,
    boarded_seats: 0,
    booked_seats: 40
  },
  "TRIP-104": {
    total_seats: 50,
    boarded_seats: 50,
    booked_seats: 50
  }
};

module.exports = { gpsStore, sampleOccupancyStore };
