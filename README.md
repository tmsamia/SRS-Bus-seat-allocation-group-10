# Group 10 - Integrated Web & Backend System (Members 1, 2 & 3)

- **Project:** CoU Bus Seat Allocation System — Live Seat Availability Map & Real-Time Occupancy View
- **Department:** Computer Science & Engineering, Comilla University
- **Implemented Modules:**
  - **Member 1 (Tasmia — 12208023):** Backend & GPS Data Handling (`server.js`, `utils/gpsValidator.js`)
  - **Member 2 (Mahmuda — 12208010):** Seat Occupancy Calculation (`utils/occupancyCalculator.js`, `tests/occupancyTest.js`)
  - **Member 3 (Rima — 12208029):** Web-based Live Occupancy Dashboard (`public/index.html`, `public/style.css`, `public/app.js`)

## How to Run
1. Install dependencies:
   ```bash
   npm install
   ```
2. Run occupancy calculation unit tests:
   ```bash
   npm test
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open the Web Dashboard in your browser:
   - **Dashboard UI:** `http://localhost:5000/`
   - **Live JSON API:** `http://localhost:5000/api/buses/live-status`
