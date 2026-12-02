import 'package:flutter/material.dart';
import '../../data/models/order_model.dart';
import 'theme.dart';

const List<String> orderSteps = [
  'Pending',
  'Accepted',
  'Preparing',
  'Ready for Pickup',
  'Completed',
];

class OrderStatusBadge extends StatelessWidget {
  const OrderStatusBadge({super.key, required this.status});

  final String status;

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color fg;
    switch (status) {
      case 'Pending':
        bg = const Color(0xFFFEF3C7);
        fg = const Color(0xFF92400E);
      case 'Accepted':
        bg = const Color(0xFFE0F2FE);
        fg = const Color(0xFF075985);
      case 'Preparing':
        bg = const Color(0xFFFFEDD5);
        fg = const Color(0xFF9A3412);
      case 'Ready for Pickup':
        bg = const Color(0xFFD1FAE5);
        fg = const Color(0xFF065F46);
      case 'Completed':
        bg = CampusTheme.creamDark;
        fg = CampusTheme.espresso;
      default:
        bg = const Color(0xFFFEE2E2);
        fg = const Color(0xFF991B1B);
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        status,
        style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: fg),
      ),
    );
  }
}

class PaymentStatusBadge extends StatelessWidget {
  const PaymentStatusBadge({super.key, required this.status});

  final String status;

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color fg;
    switch (status) {
      case 'Paid':
        bg = const Color(0xFFD1FAE5);
        fg = const Color(0xFF065F46);
      case 'Unpaid':
        bg = const Color(0xFFFEF3C7);
        fg = const Color(0xFF92400E);
      default:
        bg = const Color(0xFFFEE2E2);
        fg = const Color(0xFF991B1B);
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        status,
        style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: fg),
      ),
    );
  }
}

class OrderProgressStepper extends StatelessWidget {
  const OrderProgressStepper({super.key, required this.status});

  final String status;

  @override
  Widget build(BuildContext context) {
    if (status == 'Cancelled') {
      return Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: const Color(0xFFFEF2F2),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0xFFFECACA)),
        ),
        child: const Row(
          children: [
            Icon(Icons.cancel_outlined, color: Color(0xFFB91C1C), size: 18),
            SizedBox(width: 8),
            Expanded(
              child: Text(
                'Order cancelled. Deducted stock has been restored.',
                style: TextStyle(fontSize: 12, color: Color(0xFF991B1B)),
              ),
            ),
          ],
        ),
      );
    }

    final currentIdx = orderSteps.indexOf(status);
    return Row(
      children: List.generate(orderSteps.length, (i) {
        final done = i <= currentIdx;
        final isCurrent = i == currentIdx;
        return Expanded(
          child: Column(
            children: [
              Row(
                children: [
                  Expanded(
                    child: Container(
                      height: 3,
                      color: i == 0
                          ? Colors.transparent
                          : done
                              ? CampusTheme.ember
                              : CampusTheme.border,
                    ),
                  ),
                  Container(
                    width: 22,
                    height: 22,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: isCurrent
                          ? CampusTheme.ember
                          : done
                              ? CampusTheme.espresso
                              : Colors.white,
                      border: Border.all(
                        color: done ? CampusTheme.ember : CampusTheme.border,
                        width: 2,
                      ),
                    ),
                    child: Text(
                      '${i + 1}',
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        color: done ? Colors.white : CampusTheme.cocoa,
                      ),
                    ),
                  ),
                  Expanded(
                    child: Container(
                      height: 3,
                      color: i == orderSteps.length - 1
                          ? Colors.transparent
                          : i < currentIdx
                              ? CampusTheme.ember
                              : CampusTheme.border,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                orderSteps[i].replaceAll(' for Pickup', ''),
                textAlign: TextAlign.center,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: isCurrent ? FontWeight.w800 : FontWeight.w500,
                  color: isCurrent ? CampusTheme.ember : CampusTheme.cocoa,
                ),
              ),
            ],
          ),
        );
      }),
    );
  }
}

void showDigitalBillSheet(BuildContext context, OrderModel order) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: CampusTheme.cardBg,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
    ),
    builder: (ctx) => DraggableScrollableSheet(
      initialChildSize: 0.78,
      maxChildSize: 0.94,
      minChildSize: 0.5,
      expand: false,
      builder: (_, scrollController) => ListView(
        controller: scrollController,
        padding: const EdgeInsets.all(20),
        children: [
          Center(
            child: Container(
              width: 44,
              height: 4,
              margin: const EdgeInsets.only(bottom: 16),
              decoration: BoxDecoration(
                color: CampusTheme.border,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'CampusBite Receipt',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      color: CampusTheme.ember,
                    ),
                  ),
                  Text(
                    'Digital Canteen Pre-Order Bill',
                    style: TextStyle(fontSize: 12, color: CampusTheme.cocoa),
                  ),
                ],
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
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
                    formatDateTime(order.orderDate),
                    style: const TextStyle(fontSize: 11, color: CampusTheme.cocoa),
                  ),
                ],
              ),
            ],
          ),
          const Divider(height: 24),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: CampusTheme.cream,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: CampusTheme.border),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${order.studentName} (${order.studentRegisterNumber})',
                  style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
                ),
                const SizedBox(height: 4),
                Text(
                  [order.studentDepartment, order.studentYear]
                      .where((e) => e != null && e.isNotEmpty)
                      .join(' • '),
                  style: const TextStyle(fontSize: 12, color: CampusTheme.cocoa),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    OrderStatusBadge(status: order.orderStatus),
                    PaymentStatusBadge(status: order.paymentStatus),
                    Chip(
                      label: Text(
                        order.paymentMethod,
                        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
                      ),
                      visualDensity: VisualDensity.compact,
                      backgroundColor: Colors.white,
                    ),
                  ],
                ),
                if (order.payment?.transactionId != null) ...[
                  const SizedBox(height: 6),
                  Text(
                    'Txn ID: ${order.payment!.transactionId}',
                    style: const TextStyle(
                      fontFamily: 'monospace',
                      fontSize: 11,
                      color: CampusTheme.cocoa,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 16),
          const Text(
            'Ordered Items',
            style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14),
          ),
          const SizedBox(height: 8),
          ...order.items.map(
            (item) => Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: CampusTheme.border),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: CampusTheme.emberSoft,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      '${item.quantity}×',
                      style: const TextStyle(
                        fontWeight: FontWeight.w800,
                        color: CampusTheme.ember,
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.foodName,
                          style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                        ),
                        Text(
                          '${formatCurrency(item.unitPrice)} each',
                          style: const TextStyle(fontSize: 11, color: CampusTheme.cocoa),
                        ),
                      ],
                    ),
                  ),
                  Text(
                    formatCurrency(item.subtotal),
                    style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14),
                  ),
                ],
              ),
            ),
          ),
          if (order.notes != null && order.notes!.isNotEmpty) ...[
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: const Color(0xFFFEF3C7),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                'Note: ${order.notes}',
                style: const TextStyle(fontSize: 12),
              ),
            ),
          ],
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: CampusTheme.espresso,
              borderRadius: BorderRadius.circular(16),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Total Bill Amount',
                  style: TextStyle(color: CampusTheme.cream, fontWeight: FontWeight.w700),
                ),
                Text(
                  formatCurrency(order.totalAmount),
                  style: const TextStyle(
                    color: Color(0xFFFF9B5E),
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          ElevatedButton(
            onPressed: () => Navigator.of(ctx).pop(),
            style: ElevatedButton.styleFrom(backgroundColor: CampusTheme.espresso),
            child: const Text('Done'),
          ),
        ],
      ),
    ),
  );
}
