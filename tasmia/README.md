# Group 10 - Member 1: Backend & GPS Data Handling Module

- **Course / System:** CoU Bus Seat Allocation System — Live Seat Availability Map & Real-Time Occupancy View
- **Department:** Computer Science & Engineering, Comilla University
- **Member:** Tasmia (Student ID: 12208023)

## Features Implemented
1. Receives and organizes live GPS coordinates by `bus_id` and `trip_id`.
2. Validates `latitude` (`-90` to `90`) and `longitude` (`-180` to `180`), filtering `NaN`, non-numbers, and `(0, 0)`.
3. Merges GPS data with occupancy data for Web (Rima) and Android (Mimo) modules.
4. Implements automatic fallback (`FR-G10-06`): when live GPS is missing, inactive, or stale (>60s), switches to booking-based occupancy (`booked_seats`).

## How to Run
```bash
npm install
npm start
```

## Endpoints
- `POST /api/gps/update` — Submit live GPS payload (`bus_id`, `trip_id`, `latitude`, `longitude`, `speed_kmh`).
- `GET /api/buses/live-status` — Fetch combined GPS and occupancy status for all buses.
- `GET /api/buses/:bus_id/live-status` — Fetch combined status for a specific bus.
