import 'dart:async';
import 'package:flutter/material.dart';
import '../../../data/models/order_model.dart';
import '../../core/app_state.dart';
import '../../core/status_widgets.dart';
import '../../core/theme.dart';

class OrderManagementScreen extends StatefulWidget {
  const OrderManagementScreen({
    super.key,
    required this.appState,
    required this.onChanged,
  });

  final AppState appState;
  final VoidCallback onChanged;

  @override
  State<OrderManagementScreen> createState() => _OrderManagementScreenState();
}

class _OrderManagementScreenState extends State<OrderManagementScreen> {
  static const _tabs = [
    'All',
    'Pending',
    'Accepted',
    'Preparing',
    'Ready for Pickup',
    'Completed',
    'Cancelled',
  ];

  List<OrderModel> _orders = [];
  bool _loading = true;
  String _tab = 'All';
  Timer? _pollTimer;

  @override
  void initState() {
    super.initState();
    _loadOrders();
    _pollTimer = Timer.periodic(
      const Duration(seconds: 6),
      (_) => _loadOrders(silent: true),
    );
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
        });
      }
    } catch (e) {
      if (mounted && !silent) {
        setState(() => _loading = false);
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    }
  }

  Future<void> _updateStatus(OrderModel order, String nextStatus) async {
    try {
      final updated =
          await widget.appState.repo.updateOrderStatus(order.orderId, nextStatus);
      setState(() {
        _orders = _orders
            .map((o) => o.orderId == updated.orderId ? updated : o)
            .toList();
      });
      widget.onChanged();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${order.orderCode} -> $nextStatus')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    }
  }

  Future<void> _confirmOfflinePaid(OrderModel order) async {
    bool confirmed = false;
    final proceed = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModal) => AlertDialog(
          title: Text('Confirm Cash Payment (${order.orderCode})'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'Student: ${order.studentName} (${order.studentRegisterNumber})\n'
                'Amount: ${formatCurrency(order.totalAmount)}',
              ),
              const SizedBox(height: 12),
              CheckboxListTile(
                value: confirmed,
                onChanged: (v) => setModal(() => confirmed = v ?? false),
                title: const Text(
                  'Canteen staff confirmed cash/UPI received at counter.',
                  style: TextStyle(fontSize: 12),
                ),
                contentPadding: EdgeInsets.zero,
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: confirmed ? () => Navigator.of(ctx).pop(true) : null,
              child: const Text('Mark Paid'),
            ),
          ],
        ),
      ),
    );
    if (proceed == true) {
      try {
        final updated =
            await widget.appState.repo.markOfflineOrderPaid(order.orderId);
        setState(() {
          _orders = _orders
              .map((o) => o.orderId == updated.orderId ? updated : o)
              .toList();
        });
        widget.onChanged();
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context)
              .showSnackBar(SnackBar(content: Text(e.toString())));
        }
      }
    }
  }

  Future<void> _verifyGateway(OrderModel order) async {
    try {
      final proof = await widget.appState.repo.verifyGatewayPayment(order.orderId);
      if (!mounted) return;
      showDialog<void>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Gateway Verification'),
          content: Text(
            'Order: ${proof['order_code']}\n'
            'Txn ID: ${proof['transaction_id']}\n'
            'Amount: ${formatCurrency((proof['amount'] as num).toDouble())}\n'
            'Gateway Status: ${proof['gateway_status']}\n'
            'Verified By: ${proof['verified_by']}',
          ),
          actions: [
            ElevatedButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('Close'),
            ),
          ],
        ),
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _orders
        .where((o) => _tab == 'All' || o.orderStatus == _tab)
        .toList();

    return RefreshIndicator(
      onRefresh: () => _loadOrders(),
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          SizedBox(
            height: 40,
            child: ListView(
              scrollDirection: Axis.horizontal,
              children: _tabs
                  .map(
                    (t) => Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text(t),
                        selected: _tab == t,
                        selectedColor: CampusTheme.ember,
                        backgroundColor: Colors.white,
                        labelStyle: TextStyle(
                          color: _tab == t ? Colors.white : CampusTheme.espresso,
                          fontWeight: FontWeight.w700,
                          fontSize: 12,
                        ),
                        onSelected: (_) => setState(() => _tab = t),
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
          else if (filtered.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 60),
              child: Center(
                child: Text(
                  'No orders in this status.',
                  style: TextStyle(color: CampusTheme.cocoa),
                ),
              ),
            )
          else
            ...filtered.map((order) {
              final unpaidOffline = order.paymentMethod == 'Pay at Canteen' &&
                  order.paymentStatus == 'Unpaid' &&
                  order.orderStatus != 'Cancelled';
              return Card(
                margin: const EdgeInsets.only(bottom: 14),
                child: Padding(
                  padding: const EdgeInsets.all(14),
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
                        '${order.studentName} (${order.studentRegisterNumber})',
                        style: const TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 13,
                        ),
                      ),
                      Text(
                        '${formatDateTime(order.orderDate)} • ${order.paymentMethod}',
                        style: const TextStyle(
                          fontSize: 11,
                          color: CampusTheme.cocoa,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: [
                          OrderStatusBadge(status: order.orderStatus),
                          PaymentStatusBadge(status: order.paymentStatus),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: order.items
                            .map(
                              (i) => Chip(
                                label: Text(
                                  '${i.quantity}× ${i.foodName}',
                                  style: const TextStyle(fontSize: 11),
                                ),
                                visualDensity: VisualDensity.compact,
                                backgroundColor: CampusTheme.cream,
                              ),
                            )
                            .toList(),
                      ),
                      const Divider(height: 20),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          if (order.orderStatus == 'Pending') ...[
                            ElevatedButton(
                              onPressed: () =>
                                  _updateStatus(order, 'Accepted'),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: const Color(0xFF059669),
                              ),
                              child: const Text('Accept'),
                            ),
                            OutlinedButton(
                              onPressed: () =>
                                  _updateStatus(order, 'Cancelled'),
                              child: const Text(
                                'Reject',
                                style: TextStyle(color: Colors.redAccent),
                              ),
                            ),
                          ],
                          if (order.orderStatus == 'Accepted')
                            ElevatedButton(
                              onPressed: () =>
                                  _updateStatus(order, 'Preparing'),
                              child: const Text('Start Preparing'),
                            ),
                          if (order.orderStatus == 'Preparing')
                            ElevatedButton(
                              onPressed: () =>
                                  _updateStatus(order, 'Ready for Pickup'),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: const Color(0xFF059669),
                              ),
                              child: const Text('Ready for Pickup'),
                            ),
                          if (order.orderStatus == 'Ready for Pickup')
                            ElevatedButton(
                              onPressed: order.paymentStatus == 'Paid'
                                  ? () => _updateStatus(order, 'Completed')
                                  : null,
                              style: ElevatedButton.styleFrom(
                                backgroundColor: CampusTheme.espresso,
                              ),
                              child: const Text('Complete Order'),
                            ),
                          if (unpaidOffline)
                            ElevatedButton.icon(
                              onPressed: () => _confirmOfflinePaid(order),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: const Color(0xFFF59E0B),
                                foregroundColor: CampusTheme.espresso,
                              ),
                              icon: const Icon(Icons.payments_outlined, size: 18),
                              label: const Text('Mark Paid'),
                            ),
                          if (order.paymentMethod == 'Online Payment' &&
                              order.paymentStatus == 'Paid')
                            OutlinedButton.icon(
                              onPressed: () => _verifyGateway(order),
                              icon: const Icon(Icons.verified_outlined, size: 18),
                              label: const Text('Verify Gateway'),
                            ),
                          OutlinedButton.icon(
                            onPressed: () =>
                                showDigitalBillSheet(context, order),
                            icon: const Icon(Icons.receipt_long, size: 18),
                            label: const Text('Bill'),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }
}
