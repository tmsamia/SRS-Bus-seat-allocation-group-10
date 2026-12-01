import 'dart:async';
import 'package:flutter/material.dart';
import '../models/bus_occupancy_model.dart';
import '../services/occupancy_api_service.dart';
import '../widgets/bus_occupancy_card.dart';

class LiveOccupancyScreen extends StatefulWidget {
  const LiveOccupancyScreen({super.key});

  @override
  State<LiveOccupancyScreen> createState() => _LiveOccupancyScreenState();
}

class _LiveOccupancyScreenState extends State<LiveOccupancyScreen> {
  final OccupancyApiService _apiService = OccupancyApiService();

  List<BusLiveStatus> _buses = [];
  final Map<String, String> _previousStatusMap = {};
  final Set<String> _watchedBusIds = {};

  String _selectedStatus = 'ALL';
  String _searchQuery = '';
  bool _isLoading = true;
  bool _isLiveApi = false;

  // Member 5 (Sumaia - 12208030): Configurable 15-30s Auto-Refresh
  bool _autoRefreshEnabled = true;
  int _refreshIntervalSeconds = 15;
  int _secondsRemaining = 15;
  Timer? _autoRefreshTimer;

  @override
  void initState() {
    super.initState();
    _loadOccupancyData();
    _startAutoRefreshTimer();
  }

  @override
  void dispose() {
    _autoRefreshTimer?.cancel();
    super.dispose();
  }

  void _startAutoRefreshTimer() {
    _autoRefreshTimer?.cancel();
    _secondsRemaining = _refreshIntervalSeconds;
    _autoRefreshTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!_autoRefreshEnabled || !mounted) return;
      if (_secondsRemaining <= 1) {
        _loadOccupancyData(silent: true);
      } else {
        setState(() => _secondsRemaining--);
      }
    });
  }

  void _evaluateAlertsAndWatchers(List<BusLiveStatus> updatedBuses) {
    for (final bus in updatedBuses) {
      final current = bus.occupancy.status;
      final prev = _previousStatusMap[bus.busId];

      if (prev != null && prev != current) {
        // FR-G10-04: Threshold alert when bus becomes Nearly Full or Full
        if (current == 'Nearly Full' || current == 'Full') {
          _showSnackNotification(
            'Alert: ${bus.busName} (${bus.busId}) is now $current (${bus.occupancy.occupancyPercentage}%).',
            isPositive: false,
          );
        }

        // FR-G10-07: Notify when watched Full bus drops to Nearly Full or Available
        if (prev == 'Full' &&
            (current == 'Nearly Full' || current == 'Available') &&
            _watchedBusIds.contains(bus.busId)) {
          _watchedBusIds.remove(bus.busId);
          _showSnackNotification(
            'Seat Available! Watched bus ${bus.busName} (${bus.busId}) is now $current (${bus.occupancy.availableSeats} free).',
            isPositive: true,
          );
        }
      }

      _previousStatusMap[bus.busId] = current;
    }
  }

  void _showSnackNotification(String message, {required bool isPositive}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor:
            isPositive ? const Color(0xFF15803D) : const Color(0xFFB45309),
        behavior: SnackBarBehavior.floating,
        duration: const Duration(seconds: 5),
      ),
    );
  }

  Future<void> _loadOccupancyData({bool silent = false}) async {
    if (!silent) {
      setState(() => _isLoading = true);
    }
    final result = await _apiService.fetchLiveBusOccupancy();
    if (!mounted) return;
    _evaluateAlertsAndWatchers(result.buses);
    setState(() {
      _buses = result.buses;
      _isLiveApi = result.isLiveApi;
      _isLoading = false;
      _secondsRemaining = _refreshIntervalSeconds;
    });
  }

  void _toggleWatchBus(BusLiveStatus bus) {
    setState(() {
      if (_watchedBusIds.contains(bus.busId)) {
        _watchedBusIds.remove(bus.busId);
        _showSnackNotification(
          'Cancelled seat alert for ${bus.busName}.',
          isPositive: false,
        );
      } else {
        _watchedBusIds.add(bus.busId);
        _showSnackNotification(
          'Watching ${bus.busName}. You will be notified when a seat opens up!',
          isPositive: true,
        );
      }
    });
  }

  List<BusLiveStatus> get _filteredBuses {
    return _buses.where((bus) {
      final matchesStatus =
          _selectedStatus == 'ALL' || bus.occupancy.status == _selectedStatus;
      final q = _searchQuery.trim().toLowerCase();
      final matchesQuery = q.isEmpty ||
          bus.busName.toLowerCase().contains(q) ||
          bus.busId.toLowerCase().contains(q) ||
          bus.route.toLowerCase().contains(q);
      return matchesStatus && matchesQuery;
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final availableCount =
        _buses.where((b) => b.occupancy.status == 'Available').length;
    final nearlyFullCount =
        _buses.where((b) => b.occupancy.status == 'Nearly Full').length;
    final fullCount =
        _buses.where((b) => b.occupancy.status == 'Full').length;

    return Scaffold(
      backgroundColor: const Color(0xFFF4F6F9),
      appBar: AppBar(
        backgroundColor: const Color(0xFF0F4C81),
        foregroundColor: Colors.white,
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'CoU Bus Live Occupancy',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            Text(
              'Group 10 • Auto-Refresh & Seat Alerts',
              style: TextStyle(fontSize: 11, color: Colors.white70),
            ),
          ],
        ),
        actions: [
          Container(
            margin: const EdgeInsets.symmetric(vertical: 12),
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: _isLiveApi
                  ? Colors.green.withValues(alpha: 0.25)
                  : Colors.amber.withValues(alpha: 0.25),
              borderRadius: BorderRadius.circular(999),
            ),
            child: Center(
              child: Text(
                _isLiveApi ? 'LIVE' : 'SAMPLE',
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.bold,
                  color: Colors.white,
                ),
              ),
            ),
          ),
          IconButton(
            icon: const Icon(Icons.refresh),
            tooltip: 'Refresh Occupancy Now',
            onPressed: () => _loadOccupancyData(),
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: () => _loadOccupancyData(),
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  // Member 5: Auto-Refresh Interval Control Bar (15-30s)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    margin: const EdgeInsets.only(bottom: 12),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: Colors.grey.shade200),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            Switch(
                              value: _autoRefreshEnabled,
                              activeThumbColor: const Color(0xFF0F4C81),
                              onChanged: (val) {
                                setState(() => _autoRefreshEnabled = val);
                              },
                            ),
                            Text(
                              _autoRefreshEnabled
                                  ? 'Auto (${_secondsRemaining}s)'
                                  : 'Auto Off',
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                        DropdownButton<int>(
                          value: _refreshIntervalSeconds,
                          underline: const SizedBox.shrink(),
                          items: const [15, 20, 25, 30]
                              .map(
                                (sec) => DropdownMenuItem<int>(
                                  value: sec,
                                  child: Text(
                                    'Every ${sec}s',
                                    style: const TextStyle(fontSize: 12),
                                  ),
                                ),
                              )
                              .toList(),
                          onChanged: (val) {
                            if (val == null) return;
                            setState(() {
                              _refreshIntervalSeconds = val;
                              _secondsRemaining = val;
                            });
                          },
                        ),
                      ],
                    ),
                  ),

                  // Quick Fleet Summary Row
                  Row(
                    children: [
                      _SummaryChip(
                        label: 'Available',
                        count: availableCount,
                        color: const Color(0xFF16A34A),
                      ),
                      const SizedBox(width: 8),
                      _SummaryChip(
                        label: 'Nearly Full',
                        count: nearlyFullCount,
                        color: const Color(0xFFD97706),
                      ),
                      const SizedBox(width: 8),
                      _SummaryChip(
                        label: 'Full',
                        count: fullCount,
                        color: const Color(0xFFDC2626),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),

                  // Search Field
                  TextField(
                    decoration: InputDecoration(
                      hintText: 'Search bus name, ID, or route...',
                      prefixIcon: const Icon(Icons.search),
                      filled: true,
                      fillColor: Colors.white,
                      contentPadding: const EdgeInsets.symmetric(vertical: 0),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: BorderSide(color: Colors.grey.shade300),
                      ),
                    ),
                    onChanged: (val) => setState(() => _searchQuery = val),
                  ),
                  const SizedBox(height: 12),

                  // Filter Chips
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: ['ALL', 'Available', 'Nearly Full', 'Full']
                          .map(
                            (status) => Padding(
                              padding: const EdgeInsets.only(right: 8),
                              child: ChoiceChip(
                                label: Text(status == 'ALL' ? 'All Buses' : status),
                                selected: _selectedStatus == status,
                                selectedColor: const Color(0xFF0F4C81),
                                labelStyle: TextStyle(
                                  color: _selectedStatus == status
                                      ? Colors.white
                                      : Colors.black87,
                                  fontWeight: FontWeight.w600,
                                ),
                                onSelected: (_) {
                                  setState(() => _selectedStatus = status);
                                },
                              ),
                            ),
                          )
                          .toList(),
                    ),
                  ),
                  const SizedBox(height: 14),

                  // Bus Occupancy Cards with Watch Full Bus Button
                  if (_filteredBuses.isEmpty)
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 40),
                      child: Center(
                        child: Text(
                          'No buses found matching your filter.',
                          style: TextStyle(color: Colors.grey),
                        ),
                      ),
                    )
                  else
                    ..._filteredBuses.map(
                      (bus) => BusOccupancyCard(
                        bus: bus,
                        isWatching: _watchedBusIds.contains(bus.busId),
                        onToggleWatch: (bus.occupancy.status == 'Full' ||
                                _watchedBusIds.contains(bus.busId))
                            ? () => _toggleWatchBus(bus)
                            : null,
                      ),
                    ),
                ],
              ),
            ),
    );
  }
}

class _SummaryChip extends StatelessWidget {
  final String label;
  final int count;
  final Color color;

  const _SummaryChip({
    required this.label,
    required this.count,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 10),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border(left: BorderSide(color: color, width: 4)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              label,
              style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
            ),
            const SizedBox(height: 2),
            Text(
              '$count',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
                color: color,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
