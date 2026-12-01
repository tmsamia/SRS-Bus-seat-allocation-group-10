# Member 4 (Mimo — Student ID: 12208028): Flutter Android Live Occupancy Interface

## Overview
This Flutter module implements the **Live Occupancy Screen** for the existing CoU Bus Tracker Android application (`FR-G10-05`). It connects directly to Group 10's backend endpoint (`GET /api/buses/live-status`) and gracefully falls back to sample data if offline.

## Folder Structure
- `lib/main.dart` — Standalone entry point to preview/run the Live Occupancy screen.
- `lib/models/bus_occupancy_model.dart` — Data models matching the Group 10 JSON contract (`bus_id`, `trip_id`, `total_seats`, `occupied_seats`, `available_seats`, `occupancy_percentage`, `status`).
- `lib/services/occupancy_api_service.dart` — HTTP client fetching live occupancy data from `http://10.0.2.2:5000/api/buses/live-status` (Android Emulator) or your PC's LAN IP.
- `lib/screens/live_occupancy_screen.dart` — Main rider screen with summary cards, search bar, status filter chips, and pull-to-refresh.
- `lib/widgets/bus_occupancy_card.dart` — Color-coded bus card (`Available` = Green, `Nearly Full` = Amber, `Full` = Red).

## How to Run in Flutter
1. Ensure the Node.js backend is running (`npm start` in the root folder).
2. Inside `flutter_android_app/`, run:
   ```bash
   flutter pub get
   flutter run
   ```
3. To integrate into the existing CoU Bus Tracker Flutter app, copy `lib/models/`, `lib/services/`, `lib/widgets/`, and `lib/screens/live_occupancy_screen.dart` into the existing app and navigate to `LiveOccupancyScreen()`.
