# CoU Bus Live GPS and Occupancy View

Project stack: **Node.js backend + React frontend**. The backend implements Tasmia Mahbub's
Group 10 SRS work: receive and validate GPS coordinates, organize them by bus and trip, join
them with occupancy data, and request booking-based occupancy when tracker GPS is missing or
stale. The React page is a lightweight integration view with 20-second refresh; the full
occupancy dashboard belongs to the dashboard member and can build on this API.

## Start the backend

Install Node.js 18 or newer, then in one terminal:

```powershell
cd backend
npm start
```

The server listens on `http://localhost:4000`. It starts with sample bus data so the React
page can be viewed before the CoU tracker or other groups' APIs are connected.

## Start the React frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The page refreshes bus
information every 20 seconds. To use a different API host, set `VITE_API_URL` before starting
Vite.

## API for integration

- `GET /api/health` — backend status.
- `GET /api/buses` — combined views for known bus/trip pairs.
- `GET /api/buses/:busId/trips/:tripId` — one combined view.
- `POST /api/gps` — GPS update: `{ "busId", "tripId", "latitude", "longitude", "recordedAt?", "source?": "sample" }`. Set `source` to `sample` for a simulated update.
- `POST /api/occupancy` — occupancy module update: `{ "busId", "tripId", "source": "live" | "booking", "totalSeats", "occupiedSeats", "availableSeats", "occupancyPercent", "status" }`.

GPS coordinates and seat totals are validated. Older GPS updates do not replace newer ones.
GPS older than `GPS_MAX_AGE_SECONDS` (default 90) is treated as unavailable; the view then
selects booking occupancy. Occupancy counts, percentage, and status are supplied by the
occupancy module rather than calculated here.
# SRS-Bus-seat-allocation-group-10
