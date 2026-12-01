# Group 10 - Member 1 (Tasmia) & Member 2 (Mahmuda) Integrated Backend

- **Project:** CoU Bus Seat Allocation System — Live Seat Availability Map & Real-Time Occupancy View
- **Department:** Computer Science & Engineering, Comilla University
- **Members Implemented:**
  - **Member 1:** Tasmia (Student ID: 12208023) — Backend & GPS Data Handling
  - **Member 2:** Mahmuda (Student ID: 12208010) — Seat Occupancy Calculation

## New Features Added for Member 2 (Mahmuda)
1. **`utils/occupancyCalculator.js`**:
   - Computes `total_seats`, `occupied_seats`, `available_seats`, and `occupancy_percentage`.
   - Classifies states: `Available` (`< 80%`), `Nearly Full` (`80% - 99%`), and `Full` (`>= 100%`).
   - Seamlessly handles both `LIVE_BOARDING` and `BOOKING_FALLBACK` (`FR-G10-06`).
2. **Occupancy API Endpoints in `server.js`**:
   - `GET /api/occupancy/:trip_id` — Fetch occupancy metrics for a specific trip.
   - `POST /api/occupancy/update` — Update `boarded_seats` / `booked_seats` for a trip.
   - `POST /api/occupancy/calculate` — Calculate occupancy for any custom sample input.
3. **Automated Unit Tests (`tests/occupancyTest.js`)**:
   - Tests empty, available, boundary (`80%`), nearly full (`98%`), full (`100%`), over-capacity, and fallback cases.

## How to Run & Test
```bash
npm install
npm test
npm start
```
