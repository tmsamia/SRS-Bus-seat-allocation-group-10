# Group 10 - Integrated Backend, Web Dashboard & Flutter Android App (Members 1–4)

- **Project:** CoU Bus Seat Allocation System — Live Seat Availability Map & Real-Time Occupancy View
- **Department:** Computer Science & Engineering, Comilla University
- **Implemented Modules:**
  - **Member 1 (Tasmia — 12208023):** Backend & GPS Data Handling (`server.js`, `utils/gpsValidator.js`)
  - **Member 2 (Mahmuda — 12208010):** Seat Occupancy Calculation (`utils/occupancyCalculator.js`, `tests/occupancyTest.js`)
  - **Member 3 (Rima — 12208029):** Web-based Live Occupancy Dashboard (`public/`)
  - **Member 4 (Mimo — 12208028):** Flutter Android Live Occupancy Interface (`flutter_android_app/`)

## Quick Start
1. **Start Backend + Web Dashboard:**
   ```bash
   npm install
   npm start
   ```
   - In Windows PowerShell, use `npm.cmd install` and `npm.cmd start` if script execution blocks `npm`.
   - Web Dashboard: `http://localhost:5000/`
   - Live API: `http://localhost:5000/api/buses/live-status`
2. **Open the Web Dashboard with VS Code Live Server:**
   - Open this repository as the VS Code workspace and start the backend with `npm start`.
   - Open `public/index.html` and select **Go Live**. The workspace Live Server root is configured to `public/`.
   - Live Server connects to the backend at `http://localhost:5000`; without the backend it displays sample data.
3. **Run Flutter Android App (Member 4):**
   ```bash
   cd flutter_android_app
   flutter pub get
   flutter run
   ```
