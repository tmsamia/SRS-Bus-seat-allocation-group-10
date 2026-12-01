import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/bus_occupancy_model.dart';

class OccupancyApiService {
  // 10.0.2.2 maps to host machine localhost:5000 inside Android Emulator.
  // For a physical Android device on the same Wi-Fi, replace with your PC's LAN IP (e.g., http://192.168.0.105:5000).
  static const String defaultBaseUrl = 'http://10.0.2.2:5000';

  final String baseUrl;
  final http.Client _client;

  OccupancyApiService({
    this.baseUrl = defaultBaseUrl,
    http.Client? client,
  }) : _client = client ?? http.Client();

  Future<({List<BusLiveStatus> buses, bool isLiveApi})> fetchLiveBusOccupancy() async {
    try {
      final uri = Uri.parse('$baseUrl/api/buses/live-status');
      final response = await _client.get(uri).timeout(const Duration(seconds: 5));

      if (response.statusCode == 200) {
        final Map<String, dynamic> decoded = jsonDecode(response.body);
        final List<dynamic> list = decoded['buses'] as List<dynamic>? ?? [];
        final buses = list
            .map((item) => BusLiveStatus.fromJson(item as Map<String, dynamic>))
            .toList();
        return (buses: buses, isLiveApi: true);
      }
    } catch (_) {
      // Falls back to sample dataset when offline or running standalone
    }

    return (buses: getSampleBuses(), isLiveApi: false);
  }

  static List<BusLiveStatus> getSampleBuses() {
    return const [
      BusLiveStatus(
        busId: 'BUS-01',
        tripId: 'TRIP-101',
        busName: 'Provati',
        route: 'Kandirpar -> Kotbari -> CoU Campus',
        location: BusLocation(
          status: 'LIVE_GPS',
          latitude: 23.4315,
          longitude: 91.1362,
          speedKmh: 35,
        ),
        occupancy: SeatOccupancy(
          dataSource: 'LIVE_BOARDING',
          totalSeats: 50,
          occupiedSeats: 32,
          availableSeats: 18,
          occupancyPercentage: 64,
          status: 'Available',
        ),
      ),
      BusLiveStatus(
        busId: 'BUS-02',
        tripId: 'TRIP-102',
        busName: 'Surjamukhi',
        route: 'Tomsom Bridge -> CoU Campus',
        location: BusLocation(
          status: 'LIVE_GPS',
          latitude: 23.4480,
          longitude: 91.1785,
          speedKmh: 28,
        ),
        occupancy: SeatOccupancy(
          dataSource: 'LIVE_BOARDING',
          totalSeats: 50,
          occupiedSeats: 47,
          availableSeats: 3,
          occupancyPercentage: 94,
          status: 'Nearly Full',
        ),
      ),
      BusLiveStatus(
        busId: 'BUS-03',
        tripId: 'TRIP-103',
        busName: 'Banalata',
        route: 'Alekharchar -> CoU Campus',
        location: BusLocation(
          status: 'GPS_UNAVAILABLE_FALLBACK',
          speedKmh: 0,
          fallbackNote: 'Live GPS unavailable. Showing booking-based occupancy.',
        ),
        occupancy: SeatOccupancy(
          dataSource: 'BOOKING_FALLBACK',
          totalSeats: 45,
          occupiedSeats: 40,
          availableSeats: 5,
          occupancyPercentage: 89,
          status: 'Nearly Full',
        ),
      ),
      BusLiveStatus(
        busId: 'BUS-04',
        tripId: 'TRIP-104',
        busName: 'Padma',
        route: 'Chawk Bazar -> CoU Campus',
        location: BusLocation(
          status: 'LIVE_GPS',
          latitude: 23.4521,
          longitude: 91.1842,
          speedKmh: 30,
        ),
        occupancy: SeatOccupancy(
          dataSource: 'LIVE_BOARDING',
          totalSeats: 50,
          occupiedSeats: 50,
          availableSeats: 0,
          occupancyPercentage: 100,
          status: 'Full',
        ),
      ),
    ];
  }
}
