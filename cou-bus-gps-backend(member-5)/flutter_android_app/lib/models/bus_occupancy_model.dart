class BusLocation {
  final String status;
  final double? latitude;
  final double? longitude;
  final int speedKmh;
  final String? lastUpdated;
  final String? fallbackNote;

  const BusLocation({
    required this.status,
    this.latitude,
    this.longitude,
    required this.speedKmh,
    this.lastUpdated,
    this.fallbackNote,
  });

  bool get isLiveGps => status == 'LIVE_GPS';

  factory BusLocation.fromJson(Map<String, dynamic> json) {
    return BusLocation(
      status: json['status'] as String? ?? 'GPS_UNAVAILABLE_FALLBACK',
      latitude: (json['latitude'] as num?)?.toDouble(),
      longitude: (json['longitude'] as num?)?.toDouble(),
      speedKmh: (json['speed_kmh'] as num?)?.toInt() ?? 0,
      lastUpdated: json['last_updated'] as String?,
      fallbackNote: json['fallback_note'] as String?,
    );
  }
}

class SeatOccupancy {
  final String dataSource;
  final int totalSeats;
  final int occupiedSeats;
  final int availableSeats;
  final int occupancyPercentage;
  final String status;

  const SeatOccupancy({
    required this.dataSource,
    required this.totalSeats,
    required this.occupiedSeats,
    required this.availableSeats,
    required this.occupancyPercentage,
    required this.status,
  });

  factory SeatOccupancy.fromJson(Map<String, dynamic> json) {
    return SeatOccupancy(
      dataSource: json['data_source'] as String? ?? 'LIVE_BOARDING',
      totalSeats: (json['total_seats'] as num?)?.toInt() ?? 50,
      occupiedSeats: (json['occupied_seats'] as num?)?.toInt() ?? 0,
      availableSeats: (json['available_seats'] as num?)?.toInt() ?? 50,
      occupancyPercentage: (json['occupancy_percentage'] as num?)?.toInt() ?? 0,
      status: json['status'] as String? ?? 'Available',
    );
  }
}

class BusLiveStatus {
  final String busId;
  final String tripId;
  final String busName;
  final String route;
  final BusLocation location;
  final SeatOccupancy occupancy;

  const BusLiveStatus({
    required this.busId,
    required this.tripId,
    required this.busName,
    required this.route,
    required this.location,
    required this.occupancy,
  });

  factory BusLiveStatus.fromJson(Map<String, dynamic> json) {
    return BusLiveStatus(
      busId: json['bus_id'] as String? ?? '',
      tripId: json['trip_id'] as String? ?? '',
      busName: json['bus_name'] as String? ?? 'CoU Bus',
      route: json['route'] as String? ?? 'CoU Route',
      location: BusLocation.fromJson(
        (json['location'] as Map<String, dynamic>?) ?? {},
      ),
      occupancy: SeatOccupancy.fromJson(
        (json['occupancy'] as Map<String, dynamic>?) ?? {},
      ),
    );
  }
}
