import 'package:flutter/material.dart';
import 'screens/live_occupancy_screen.dart';

void main() {
  runApp(const CoUBusOccupancyApp());
}

class CoUBusOccupancyApp extends StatelessWidget {
  const CoUBusOccupancyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'CoU Bus Live Occupancy',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF0F4C81)),
        useMaterial3: true,
      ),
      home: const LiveOccupancyScreen(),
    );
  }
}
