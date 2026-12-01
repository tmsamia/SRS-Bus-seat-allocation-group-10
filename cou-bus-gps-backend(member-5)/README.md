# Group 10 - Integrated System (Members 1, 2, 3, 4 & 5)

- **Project:** CoU Bus Seat Allocation System — Live Seat Availability Map & Real-Time Occupancy View
- **Department:** Computer Science & Engineering, Comilla University
- **Implemented Modules:**
  - **Member 1 (Tasmia — 12208023):** Backend & GPS Data Handling (`server.js`, `utils/gpsValidator.js`)
  - **Member 2 (Mahmuda — 12208010):** Seat Occupancy Calculation (`utils/occupancyCalculator.js`, `tests/occupancyTest.js`)
  - **Member 3 (Rima — 12208029):** Web-based Live Occupancy Dashboard (`public/`)
  - **Member 4 (Mimo — 12208028):** Flutter Android Live Occupancy Interface (`flutter_android_app/`)
  - **Member 5 (Sumaia — 12208030):** Automatic Refresh (15–30s), Occupancy Threshold Alerts & Watched-Bus Notifications (`utils/alertManager.js`, `public/app.js`, `flutter_android_app/`)

## Quick Start & Testing Member 5 Features
1. Start the server:
   ```bash
   npm install
   npm start
   ```
2. Open **`http://localhost:5000/`**:
   - Adjust the **Auto-Refresh** interval (`15s`, `20s`, `25s`, `30s`) in the top control bar.
   - Click **Notify Me** on `BUS-04 (Padma)` (which starts as `Full`), then click **Simulate Change** in the top-right header to see the watched-bus seat-available alert trigger immediately!
