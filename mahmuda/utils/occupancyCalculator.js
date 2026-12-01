const DEFAULT_NEARLY_FULL_THRESHOLD = 80;
const DEFAULT_FULL_THRESHOLD = 100;

/**
 * Member 2 (Mahmuda - 12208010): Seat Occupancy Calculation Module
 * Calculates total seats, occupied seats, available seats, occupancy percentage,
 * and occupancy state (Available, Nearly Full, Full).
 */
function calculateSeatOccupancy({
  totalSeats,
  boardedSeats = 0,
  bookedSeats = 0,
  useBookingFallback = false,
  nearlyFullThreshold = DEFAULT_NEARLY_FULL_THRESHOLD,
  fullThreshold = DEFAULT_FULL_THRESHOLD
}) {
  const safeTotalSeats =
    typeof totalSeats === "number" && !Number.isNaN(totalSeats) && totalSeats > 0
      ? Math.floor(totalSeats)
      : 0;

  const rawOccupied = useBookingFallback ? bookedSeats : boardedSeats;
  const safeOccupiedSeats =
    typeof rawOccupied === "number" && !Number.isNaN(rawOccupied) && rawOccupied >= 0
      ? Math.floor(rawOccupied)
      : 0;

  const availableSeats = Math.max(0, safeTotalSeats - safeOccupiedSeats);

  const occupancyPercentage =
    safeTotalSeats > 0
      ? Math.min(100, Math.round((safeOccupiedSeats / safeTotalSeats) * 100))
      : 0;

  let status = "Available";
  if (occupancyPercentage >= fullThreshold) {
    status = "Full";
  } else if (occupancyPercentage >= nearlyFullThreshold) {
    status = "Nearly Full";
  }

  return {
    data_source: useBookingFallback ? "BOOKING_FALLBACK" : "LIVE_BOARDING",
    total_seats: safeTotalSeats,
    occupied_seats: safeOccupiedSeats,
    available_seats: availableSeats,
    occupancy_percentage: occupancyPercentage,
    status
  };
}

module.exports = {
  DEFAULT_NEARLY_FULL_THRESHOLD,
  DEFAULT_FULL_THRESHOLD,
  calculateSeatOccupancy
};
