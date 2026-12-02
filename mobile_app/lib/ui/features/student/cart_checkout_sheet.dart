import 'package:flutter/material.dart';
import '../../../data/models/order_model.dart';
import '../../core/app_state.dart';
import '../../core/status_widgets.dart';
import '../../core/theme.dart';

Future<void> showCartCheckoutSheet({
  required BuildContext context,
  required AppState appState,
  required VoidCallback onOrderSuccess,
}) async {
  final notesCtrl = TextEditingController();
  String paymentMethod = 'Online Payment';
  bool busy = false;

  await showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: CampusTheme.cardBg,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
    ),
    builder: (sheetCtx) => StatefulBuilder(
      builder: (sheetCtx, setSheetState) {
        final items = appState.cart;
        return DraggableScrollableSheet(
          initialChildSize: 0.82,
          maxChildSize: 0.95,
          minChildSize: 0.5,
          expand: false,
          builder: (_, scrollController) => ListView(
            controller: scrollController,
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
            children: [
              Center(
                child: Container(
                  width: 44,
                  height: 4,
                  margin: const EdgeInsets.only(bottom: 14),
                  decoration: BoxDecoration(
                    color: CampusTheme.border,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const Text(
                'Shopping Cart & Checkout',
                style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 12),
              if (items.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 40),
                  child: Column(
                    children: [
                      Icon(Icons.shopping_bag_outlined,
                          size: 48, color: CampusTheme.cocoa),
                      SizedBox(height: 10),
                      Text(
                        'Your cart is empty',
                        style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16),
                      ),
                      SizedBox(height: 4),
                      Text(
                        'Add dishes from the Food Menu to pre-order.',
                        style: TextStyle(color: CampusTheme.cocoa, fontSize: 13),
                      ),
                    ],
                  ),
                )
              else ...[
                ...items.map(
                  (cartItem) => Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: CampusTheme.border),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                cartItem.food.foodName,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                  fontSize: 14,
                                ),
                              ),
                              Text(
                                '${formatCurrency(cartItem.food.price)} each • ${cartItem.food.availableQuantity} left',
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: CampusTheme.cocoa,
                                ),
                              ),
                            ],
                          ),
                        ),
                        IconButton(
                          onPressed: () {
                            appState.updateCartQuantity(
                              cartItem.food.foodId,
                              cartItem.quantity - 1,
                            );
                            setSheetState(() {});
                          },
                          icon: const Icon(Icons.remove_circle_outline, size: 20),
                        ),
                        Text(
                          '${cartItem.quantity}',
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                        IconButton(
                          onPressed:
                              cartItem.quantity >= cartItem.food.availableQuantity
                                  ? null
                                  : () {
                                      appState.updateCartQuantity(
                                        cartItem.food.foodId,
                                        cartItem.quantity + 1,
                                      );
                                      setSheetState(() {});
                                    },
                          icon: const Icon(Icons.add_circle_outline, size: 20),
                        ),
                        Text(
                          formatCurrency(cartItem.subtotal),
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            color: CampusTheme.ember,
                          ),
                        ),
                        IconButton(
                          onPressed: () {
                            appState.removeFromCart(cartItem.food.foodId);
                            setSheetState(() {});
                          },
                          icon: const Icon(
                            Icons.delete_outline,
                            color: Colors.redAccent,
                            size: 20,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: notesCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Kitchen / Pickup Note (Optional)',
                    hintText: 'e.g. Collecting at 1:15 PM break',
                  ),
                ),
                const SizedBox(height: 14),
                const Text(
                  'Payment Option',
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                ),
                const SizedBox(height: 8),
                RadioGroup<String>(
                  groupValue: paymentMethod,
                  onChanged: (v) {
                    if (v != null) setSheetState(() => paymentMethod = v);
                  },
                  child: Column(
                    children: [
                      RadioListTile<String>(
                        value: 'Online Payment',
                        title: const Text(
                          'Online Payment (Razorpay Test)',
                          style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
                        ),
                        subtitle: const Text(
                          'Instant UPI / Card / Netbanking with paid digital bill',
                          style: TextStyle(fontSize: 12),
                        ),
                        tileColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                          side: const BorderSide(color: CampusTheme.border),
                        ),
                      ),
                      const SizedBox(height: 8),
                      RadioListTile<String>(
                        value: 'Pay at Canteen',
                        title: const Text(
                          'Pay at Canteen (Offline)',
                          style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
                        ),
                        subtitle: const Text(
                          'Pay cash or counter UPI when picking up your meal',
                          style: TextStyle(fontSize: 12),
                        ),
                        tileColor: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                          side: const BorderSide(color: CampusTheme.border),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: CampusTheme.espresso,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Total Payable',
                            style: TextStyle(color: Color(0xFFFDE9DC), fontSize: 12),
                          ),
                          Text(
                            formatCurrency(appState.cartTotal),
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 22,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                      ElevatedButton(
                        onPressed: busy
                            ? null
                            : () async {
                                setSheetState(() => busy = true);
                                try {
                                  OrderModel? createdOrder;
                                  if (paymentMethod == 'Pay at Canteen') {
                                    createdOrder =
                                        await appState.repo.placeOfflineOrder(
                                      appState.cart,
                                      notes: notesCtrl.text,
                                    );
                                  } else {
                                    final gw = await appState.repo
                                        .createRazorpayOrder(appState.cart);
                                    if (!sheetCtx.mounted) return;
                                    final channel =
                                        await _showRazorpayTestDialog(
                                      sheetCtx,
                                      (gw['amount'] as num).toDouble(),
                                      gw['gateway_order_id'] as String,
                                    );
                                    if (channel == null) {
                                      setSheetState(() => busy = false);
                                      return;
                                    }
                                    final fakePayId =
                                        'pay_rzp_test_${DateTime.now().millisecondsSinceEpoch}';
                                    createdOrder =
                                        await appState.repo.verifyRazorpayOrder(
                                      gatewayOrderId:
                                          gw['gateway_order_id'] as String,
                                      razorpayPaymentId: fakePayId,
                                      paymentChannel: channel,
                                      items: appState.cart,
                                      notes: notesCtrl.text,
                                    );
                                  }
                                  appState.clearCart();
                                  onOrderSuccess();
                                  if (sheetCtx.mounted) {
                                    Navigator.of(sheetCtx).pop();
                                  }
                                  if (context.mounted) {
                                    showDigitalBillSheet(context, createdOrder);
                                  }
                                } catch (e) {
                                  if (sheetCtx.mounted) {
                                    ScaffoldMessenger.of(sheetCtx).showSnackBar(
                                      SnackBar(content: Text(e.toString())),
                                    );
                                  }
                                } finally {
                                  if (sheetCtx.mounted) {
                                    setSheetState(() => busy = false);
                                  }
                                }
                              },
                        child: Text(
                          busy
                              ? 'Processing...'
                              : paymentMethod == 'Online Payment'
                                  ? 'Pay Online'
                                  : 'Place Order',
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        );
      },
    ),
  );
}

Future<String?> _showRazorpayTestDialog(
  BuildContext context,
  double amount,
  String gatewayOrderId,
) {
  String selectedChannel = 'UPI (GPay / PhonePe)';
  return showDialog<String>(
    context: context,
    barrierDismissible: false,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setState) => AlertDialog(
        backgroundColor: CampusTheme.cardBg,
        title: const Text(
          'Razorpay Test Checkout',
          style: TextStyle(fontWeight: FontWeight.w800),
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: CampusTheme.espresso,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      gatewayOrderId,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Color(0xFFFDE9DC),
                        fontSize: 11,
                        fontFamily: 'monospace',
                      ),
                    ),
                  ),
                  Text(
                    formatCurrency(amount),
                    style: const TextStyle(
                      color: Color(0xFFFF9B5E),
                      fontWeight: FontWeight.w800,
                      fontSize: 18,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            RadioGroup<String>(
              groupValue: selectedChannel,
              onChanged: (v) {
                if (v != null) setState(() => selectedChannel = v);
              },
              child: Column(
                children: [
                  'UPI (GPay / PhonePe)',
                  'Debit / Credit Card',
                  'Netbanking',
                ]
                    .map(
                      (ch) => RadioListTile<String>(
                        value: ch,
                        title: Text(ch, style: const TextStyle(fontSize: 13)),
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                      ),
                    )
                    .toList(),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(null),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.of(ctx).pop(selectedChannel),
            child: Text('Pay ${formatCurrency(amount)}'),
          ),
        ],
      ),
    ),
  );
}
