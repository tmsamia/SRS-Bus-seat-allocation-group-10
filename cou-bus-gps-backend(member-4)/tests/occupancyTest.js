const assert = require("assert");
const { calculateSeatOccupancy } = require("../utils/occupancyCalculator");

console.log("Running Member 2 (Mahmuda - 12208010) Seat Occupancy Calculation Tests...
");

const testCases = [
  {
    name: "Empty bus (0 boarded out of 50)",
    input: { totalSeats: 50, boardedSeats: 0, bookedSeats: 10, useBookingFallback: false },
    expected: { occupied_seats: 0, available_seats: 50, occupancy_percentage: 0, status: "Available" }
  },
  {
    name: "Below Nearly Full threshold (39 boarded out of 50 -> 78%)",
    input: { totalSeats: 50, boardedSeats: 39, bookedSeats: 40, useBookingFallback: false },
    expected: { occupied_seats: 39, available_seats: 11, occupancy_percentage: 78, status: "Available" }
  },
  {
    name: "Exact Nearly Full threshold (40 boarded out of 50 -> 80%)",
    input: { totalSeats: 50, boardedSeats: 40, bookedSeats: 42, useBookingFallback: false },
    expected: { occupied_seats: 40, available_seats: 10, occupancy_percentage: 80, status: "Nearly Full" }
  },
  {
    name: "Nearly Full upper bound (49 boarded out of 50 -> 98%)",
    input: { totalSeats: 50, boardedSeats: 49, bookedSeats: 50, useBookingFallback: false },
    expected: { occupied_seats: 49, available_seats: 1, occupancy_percentage: 98, status: "Nearly Full" }
  },
  {
    name: "Exact Full bus (50 boarded out of 50 -> 100%)",
    input: { totalSeats: 50, boardedSeats: 50, bookedSeats: 50, useBookingFallback: false },
    expected: { occupied_seats: 50, available_seats: 0, occupancy_percentage: 100, status: "Full" }
  },
  {
    name: "Over-capacity edge case (53 boarded out of 50 -> capped at 100%, 0 available)",
    input: { totalSeats: 50, boardedSeats: 53, bookedSeats: 50, useBookingFallback: false },
    expected: { occupied_seats: 53, available_seats: 0, occupancy_percentage: 100, status: "Full" }
  },
  {
    name: "GPS unavailable fallback uses bookedSeats (40 booked out of 45 -> 89%)",
    input: { totalSeats: 45, boardedSeats: 0, bookedSeats: 40, useBookingFallback: true },
    expected: { occupied_seats: 40, available_seats: 5, occupancy_percentage: 89, status: "Nearly Full" }
  }
];

testCases.forEach((tc, index) => {
  const result = calculateSeatOccupancy(tc.input);
  assert.strictEqual(result.occupied_seats, tc.expected.occupied_seats);
  assert.strictEqual(result.available_seats, tc.expected.available_seats);
  assert.strictEqual(result.occupancy_percentage, tc.expected.occupancy_percentage);
  assert.strictEqual(result.status, tc.expected.status);
  console.log(`PASS [${index + 1}/${testCases.length}]: ${tc.name} ->`, result);
});

console.log("
All seat occupancy calculation tests passed successfully!");
