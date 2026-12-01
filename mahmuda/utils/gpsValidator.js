const { calculateSeatOccupancy } = require("./occupancyCalculator");

const GPS_TIMEOUT_SECONDS = 60;

function isValidCoordinates(lat, lng) {
  if (typeof lat !== "number" || typeof lng !== "number") return false;
  if (Number.isNaN(lat) || Number.isNaN(lng)) return false;
  if (lat < -90 || lat > 90) return false;
  if (lng < -180 || lng > 180) return false;
  if (lat === 0 && lng === 0) return false;
  return true;
}

function isGpsFresh(lastUpdatedIso) {
  if (!lastUpdatedIso) return false;
  const lastTime = new Date(lastUpdatedIso).getTime();
  if (Number.isNaN(lastTime)) return false;
  const diffSeconds = (Date.now() - lastTime) / 1000;
  return diffSeconds <= GPS_TIMEOUT_SECONDS;
}

function buildBusLiveStatus(gpsRecord, occupancyRecord) {
  const validCoords = isValidCoordinates(gpsRecord.latitude, gpsRecord.longitude);
  const freshSignal = isGpsFresh(gpsRecord.last_updated);
  const isLiveGpsAvailable = gpsRecord.gps_active && validCoords && freshSignal;

  // Integrated with Member 2 (Mahmuda) Seat Occupancy Calculation
  const occupancyData = calculateSeatOccupancy({
    totalSeats: occupancyRecord.total_seats,
    boardedSeats: occupancyRecord.boarded_seats,
    bookedSeats: occupancyRecord.booked_seats,
    useBookingFallback: !isLiveGpsAvailable
  });

  return {
    bus_id: gpsRecord.bus_id,
    trip_id: gpsRecord.trip_id,
    bus_name: gpsRecord.bus_name,
    route: gpsRecord.route,
    location: {
      status: isLiveGpsAvailable ? "LIVE_GPS" : "GPS_UNAVAILABLE_FALLBACK",
      latitude: validCoords ? gpsRecord.latitude : null,
      longitude: validCoords ? gpsRecord.longitude : null,
      speed_kmh: isLiveGpsAvailable ? gpsRecord.speed_kmh : 0,
      last_updated: gpsRecord.last_updated,
      fallback_note: isLiveGpsAvailable
        ? null
        : "Live GPS unavailable. Showing booking-based occupancy."
    },
    occupancy: occupancyData
  };
}

module.exports = {
  isValidCoordinates,
  isGpsFresh,
  buildBusLiveStatus
};
