import 'dart:async';
import 'package:flutter/material.dart';
import '../../../data/models/admin_stats_model.dart';
import '../../core/app_state.dart';
import '../../core/theme.dart';
import 'food_inventory_screen.dart';
import 'order_management_screen.dart';
import 'students_settings_screen.dart';

class AdminShell extends StatefulWidget {
  const AdminShell({super.key, required this.appState});

  final AppState appState;

  @override
  State<AdminShell> createState() => _AdminShellState();
}

class _AdminShellState extends State<AdminShell> {
  int _tabIndex = 0;
  AdminStats? _stats;
  Timer? _statsTimer;

  @override
  void initState() {
    super.initState();
    _loadStats();
    _statsTimer =
        Timer.periodic(const Duration(seconds: 10), (_) => _loadStats());
  }

  @override
  void dispose() {
    _statsTimer?.cancel();
    super.dispose();
  }

  Future<void> _loadStats() async {
    try {
      final s = await widget.appState.repo.fetchAdminStats();
      if (mounted) setState(() => _stats = s);
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.appState.user;
    final pages = [
      FoodInventoryScreen(appState: widget.appState, onChanged: _loadStats),
      OrderManagementScreen(appState: widget.appState, onChanged: _loadStats),
      StudentsSettingsScreen(appState: widget.appState, onChanged: _loadStats),
    ];

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'CampusBite Admin',
              style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18),
            ),
            Text(
              '${user?.name ?? ''} • ${user?.registerNumber ?? ''}',
              style: const TextStyle(fontSize: 11, color: Color(0xFFFDE9DC)),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Logout',
            onPressed: widget.appState.logout,
            icon: const Icon(Icons.logout),
          ),
        ],
      ),
      body: Column(
        children: [
          if (_stats != null)
            Container(
              color: CampusTheme.espresso,
              padding: const EdgeInsets.fromLTRB(14, 0, 14, 12),
              child: Row(
                children: [
                  _KpiChip(
                    label: 'Revenue',
                    value: formatCurrency(_stats!.totalRevenue),
                  ),
                  const SizedBox(width: 8),
                  _KpiChip(
                    label: 'Pending',
                    value: '${_stats!.pendingOrders}',
                  ),
                  const SizedBox(width: 8),
                  _KpiChip(
                    label: 'Unpaid',
                    value: '${_stats!.unpaidOfflineCount}',
                  ),
                  const SizedBox(width: 8),
                  _KpiChip(
                    label: 'Low/Out',
                    value: '${_stats!.outOfStockItems + _stats!.lowStockItems}',
                  ),
                ],
              ),
            ),
          Expanded(
            child: IndexedStack(index: _tabIndex, children: pages),
          ),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tabIndex,
        backgroundColor: CampusTheme.cardBg,
        indicatorColor: CampusTheme.emberSoft,
        onDestinationSelected: (idx) => setState(() => _tabIndex = idx),
        destinations: [
          const NavigationDestination(
            icon: Icon(Icons.inventory_2_outlined),
            selectedIcon: Icon(Icons.inventory_2, color: CampusTheme.ember),
            label: 'Inventory',
          ),
          NavigationDestination(
            icon: Badge(
              isLabelVisible: (_stats?.pendingOrders ?? 0) > 0,
              label: Text('${_stats?.pendingOrders ?? 0}'),
              backgroundColor: CampusTheme.ember,
              child: const Icon(Icons.assignment_outlined),
            ),
            selectedIcon: const Icon(Icons.assignment, color: CampusTheme.ember),
            label: 'Orders',
          ),
          const NavigationDestination(
            icon: Icon(Icons.people_outline),
            selectedIcon: Icon(Icons.people, color: CampusTheme.ember),
            label: 'Students',
          ),
        ],
      ),
    );
  }
}

class _KpiChip extends StatelessWidget {
  const _KpiChip({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 7),
        decoration: BoxDecoration(
          color: const Color(0xFF3D2418),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Column(
          children: [
            Text(
              value,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: Color(0xFFFF9B5E),
                fontWeight: FontWeight.w800,
                fontSize: 13,
              ),
            ),
            Text(
              label,
              style: const TextStyle(color: Color(0xFFFDE9DC), fontSize: 10),
            ),
          ],
        ),
      ),
    );
  }
}
