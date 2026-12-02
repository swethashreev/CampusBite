import 'dart:async';
import 'package:flutter/material.dart';
import '../../../data/models/order_model.dart';
import '../../core/app_state.dart';
import '../../core/status_widgets.dart';
import '../../core/theme.dart';

class OrderHistoryScreen extends StatefulWidget {
  const OrderHistoryScreen({
    super.key,
    required this.appState,
    required this.refreshToken,
  });

  final AppState appState;
  final int refreshToken;

  @override
  State<OrderHistoryScreen> createState() => _OrderHistoryScreenState();
}

class _OrderHistoryScreenState extends State<OrderHistoryScreen> {
  List<OrderModel> _orders = [];
  bool _loading = true;
  String? _error;
  String _filter = 'All';
  Timer? _pollTimer;

  @override
  void initState() {
    super.initState();
    _loadOrders();
    _pollTimer = Timer.periodic(
      const Duration(seconds: 8),
      (_) => _loadOrders(silent: true),
    );
  }

  @override
  void didUpdateWidget(covariant OrderHistoryScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.refreshToken != widget.refreshToken) {
      _loadOrders(silent: true);
    }
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }

  Future<void> _loadOrders({bool silent = false}) async {
    if (!silent) setState(() => _loading = true);
    try {
      final list = await widget.appState.repo.fetchOrders();
      if (mounted) {
        setState(() {
          _orders = list;
          _loading = false;
          _error = null;
        });
      }
    } catch (e) {
      if (mounted && !silent) {
        setState(() {
          _error = e.toString();
          _loading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _orders.where((o) {
      if (_filter == 'All') return true;
      if (_filter == 'Active') {
        return o.orderStatus != 'Completed' && o.orderStatus != 'Cancelled';
      }
      return o.orderStatus == _filter;
    }).toList();

    return RefreshIndicator(
      onRefresh: () => _loadOrders(),
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          SizedBox(
            height: 40,
            child: ListView(
              scrollDirection: Axis.horizontal,
              children: ['All', 'Active', 'Completed', 'Cancelled']
                  .map(
                    (tab) => Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text(tab),
                        selected: _filter == tab,
                        selectedColor: CampusTheme.espresso,
                        backgroundColor: Colors.white,
                        labelStyle: TextStyle(
                          color: _filter == tab
                              ? Colors.white
                              : CampusTheme.espresso,
                          fontWeight: FontWeight.w700,
                          fontSize: 12,
                        ),
                        onSelected: (_) => setState(() => _filter = tab),
                      ),
                    ),
                  )
                  .toList(),
            ),
          ),
          const SizedBox(height: 14),
          if (_loading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 60),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_error != null)
            Center(child: Text(_error!))
          else if (filtered.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 60),
              child: Center(
                child: Text(
                  'No orders found.',
                  style: TextStyle(color: CampusTheme.cocoa),
                ),
              ),
            )
          else
            ...filtered.map(
              (order) => Card(
                margin: const EdgeInsets.only(bottom: 14),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            order.orderCode,
                            style: const TextStyle(
                              fontFamily: 'monospace',
                              fontWeight: FontWeight.w800,
                              fontSize: 16,
                            ),
                          ),
                          Text(
                            formatCurrency(order.totalAmount),
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 18,
                              color: CampusTheme.ember,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${formatDateTime(order.orderDate)} • ${order.paymentMethod}',
                        style: const TextStyle(
                          fontSize: 11,
                          color: CampusTheme.cocoa,
                        ),
                      ),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: [
                          OrderStatusBadge(status: order.orderStatus),
                          PaymentStatusBadge(status: order.paymentStatus),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: order.items
                            .map(
                              (item) => Chip(
                                label: Text(
                                  '${item.quantity}× ${item.foodName}',
                                  style: const TextStyle(fontSize: 11),
                                ),
                                visualDensity: VisualDensity.compact,
                                backgroundColor: CampusTheme.cream,
                              ),
                            )
                            .toList(),
                      ),
                      const SizedBox(height: 14),
                      OrderProgressStepper(status: order.orderStatus),
                      const SizedBox(height: 14),
                      SizedBox(
                        width: double.infinity,
                        child: OutlinedButton.icon(
                          onPressed: () =>
                              showDigitalBillSheet(context, order),
                          icon: const Icon(Icons.receipt_long, size: 18),
                          label: const Text('View Digital Bill'),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
