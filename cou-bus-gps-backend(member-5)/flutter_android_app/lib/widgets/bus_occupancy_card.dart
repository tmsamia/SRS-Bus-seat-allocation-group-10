import 'package:flutter/material.dart';
import '../models/bus_occupancy_model.dart';

class BusOccupancyCard extends StatelessWidget {
  final BusLiveStatus bus;
  final bool isWatching;
  final VoidCallback? onToggleWatch;

  const BusOccupancyCard({
    super.key,
    required this.bus,
    this.isWatching = false,
    this.onToggleWatch,
  });

  Color _statusPrimaryColor(String status) {
    switch (status) {
      case 'Full':
        return const Color(0xFFDC2626);
      case 'Nearly Full':
        return const Color(0xFFD97706);
      default:
        return const Color(0xFF16A34A);
    }
  }

  Color _statusBgColor(String status) {
    switch (status) {
      case 'Full':
        return const Color(0xFFFEE2E2);
      case 'Nearly Full':
        return const Color(0xFFFEF3C7);
      default:
        return const Color(0xFFDCFCE7);
    }
  }

  @override
  Widget build(BuildContext context) {
    final occ = bus.occupancy;
    final loc = bus.location;
    final primaryColor = _statusPrimaryColor(occ.status);
    final bgColor = _statusBgColor(occ.status);

    return Card(
      elevation: 1.5,
      margin: const EdgeInsets.only(bottom: 14),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: Colors.grey.shade200),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${bus.busId} • ${bus.tripId}',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF0F4C81),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        bus.busName,
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                          color: Color(0xFF1E293B),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        bus.route,
                        style: TextStyle(
                          fontSize: 13,
                          color: Colors.grey.shade600,
                        ),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: bgColor,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    occ.status,
                    style: TextStyle(
                      color: primaryColor,
                      fontWeight: FontWeight.bold,
                      fontSize: 12,
                    ),
                  ),
                ),
              ],
            ),

            const SizedBox(height: 14),

            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Seat Occupancy',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF334155),
                  ),
                ),
                Text(
                  '${occ.occupancyPercentage}%',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                    color: primaryColor,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            ClipRRect(
              borderRadius: BorderRadius.circular(999),
              child: LinearProgressIndicator(
                value: (occ.occupancyPercentage.clamp(0, 100)) / 100.0,
                minHeight: 10,
                backgroundColor: Colors.grey.shade200,
                valueColor: AlwaysStoppedAnimation<Color>(primaryColor),
              ),
            ),

            const SizedBox(height: 14),

            Container(
              padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
              decoration: BoxDecoration(
                color: const Color(0xFFF8FAFC),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: Colors.grey.shade200),
              ),
              child: Row(
                children: [
                  _SeatMetric(
                    label: 'Total Seats',
                    value: '${occ.totalSeats}',
                    valueColor: const Color(0xFF1E293B),
                  ),
                  _SeatMetric(
                    label: 'Occupied',
                    value: '${occ.occupiedSeats}',
                    valueColor: const Color(0xFF1E293B),
                  ),
                  _SeatMetric(
                    label: 'Available',
                    value: '${occ.availableSeats}',
                    valueColor: primaryColor,
                  ),
                ],
              ),
            ),

            // Member 5 (Sumaia - FR-G10-07): Watch Full Bus Notification Action
            if (onToggleWatch != null) ...[
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: isWatching
                      ? const Color(0xFFEFF6FF)
                      : const Color(0xFFFEF2F2),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(
                    color: isWatching
                        ? const Color(0xFFBFDBFE)
                        : const Color(0xFFFECACA),
                  ),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        isWatching
                            ? 'Watching: Alert enabled if seat opens'
                            : 'Bus Full — get alerted if seat frees up',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w500,
                          color: isWatching
                              ? const Color(0xFF1E40AF)
                              : const Color(0xFF7F1D1D),
                        ),
                      ),
                    ),
                    TextButton(
                      onPressed: onToggleWatch,
                      style: TextButton.styleFrom(
                        backgroundColor: isWatching
                            ? const Color(0xFF1D4ED8)
                            : const Color(0xFFDC2626),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 6,
                        ),
                      ),
                      child: Text(
                        isWatching ? 'Watching' : 'Notify Me',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],

            const SizedBox(height: 12),

            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Icon(
                      loc.isLiveGps ? Icons.gps_fixed : Icons.gps_off,
                      size: 15,
                      color: loc.isLiveGps
                          ? const Color(0xFF0369A1)
                          : const Color(0xFFB45309),
                    ),
                    const SizedBox(width: 6),
                    Text(
                      loc.isLiveGps && loc.latitude != null && loc.longitude != null
                          ? '${loc.latitude!.toStringAsFixed(4)}, ${loc.longitude!.toStringAsFixed(4)}'
                          : 'GPS Offline',
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.grey.shade700,
                      ),
                    ),
                  ],
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: loc.isLiveGps
                        ? const Color(0xFFE0F2FE)
                        : const Color(0xFFFEF3C7),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Text(
                    loc.isLiveGps ? 'LIVE BOARDING' : 'BOOKING FALLBACK',
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
                      color: loc.isLiveGps
                          ? const Color(0xFF0369A1)
                          : const Color(0xFF92400E),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _SeatMetric extends StatelessWidget {
  final String label;
  final String value;
  final Color valueColor;

  const _SeatMetric({
    required this.label,
    required this.value,
    required this.valueColor,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 11,
              color: Colors.grey.shade600,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            value,
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.bold,
              color: valueColor,
            ),
          ),
        ],
      ),
    );
  }
}
