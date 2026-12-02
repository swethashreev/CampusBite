class OrderItemModel {
  final int orderItemId;
  final int? foodId;
  final String foodName;
  final String? category;
  final int quantity;
  final double unitPrice;
  final double subtotal;

  const OrderItemModel({
    required this.orderItemId,
    this.foodId,
    required this.foodName,
    this.category,
    required this.quantity,
    required this.unitPrice,
    required this.subtotal,
  });

  factory OrderItemModel.fromJson(Map<String, dynamic> json) {
    return OrderItemModel(
      orderItemId: (json['order_item_id'] as num).toInt(),
      foodId: (json['food_id'] as num?)?.toInt(),
      foodName: json['food_name'] as String,
      category: json['category'] as String?,
      quantity: (json['quantity'] as num).toInt(),
      unitPrice: (json['unit_price'] as num).toDouble(),
      subtotal: (json['subtotal'] as num).toDouble(),
    );
  }
}

class PaymentModel {
  final int paymentId;
  final int orderId;
  final String paymentMethod;
  final String? transactionId;
  final String? gatewayOrderId;
  final double amount;
  final String paymentStatus;
  final String paymentDate;
  final String? verifiedBy;

  const PaymentModel({
    required this.paymentId,
    required this.orderId,
    required this.paymentMethod,
    this.transactionId,
    this.gatewayOrderId,
    required this.amount,
    required this.paymentStatus,
    required this.paymentDate,
    this.verifiedBy,
  });

  factory PaymentModel.fromJson(Map<String, dynamic> json) {
    return PaymentModel(
      paymentId: (json['payment_id'] as num).toInt(),
      orderId: (json['order_id'] as num).toInt(),
      paymentMethod: json['payment_method'] as String,
      transactionId: json['transaction_id'] as String?,
      gatewayOrderId: json['gateway_order_id'] as String?,
      amount: (json['amount'] as num).toDouble(),
      paymentStatus: json['payment_status'] as String,
      paymentDate: json['payment_date'] as String,
      verifiedBy: json['verified_by'] as String?,
    );
  }
}

class OrderModel {
  final int orderId;
  final String orderCode;
  final int userId;
  final String studentName;
  final String studentRegisterNumber;
  final String? studentDepartment;
  final String? studentYear;
  final String? studentPhone;
  final String studentEmail;
  final String orderDate;
  final double totalAmount;
  final String paymentMethod;
  final String paymentStatus;
  final String orderStatus;
  final String? notes;
  final List<OrderItemModel> items;
  final PaymentModel? payment;

  const OrderModel({
    required this.orderId,
    required this.orderCode,
    required this.userId,
    required this.studentName,
    required this.studentRegisterNumber,
    this.studentDepartment,
    this.studentYear,
    this.studentPhone,
    required this.studentEmail,
    required this.orderDate,
    required this.totalAmount,
    required this.paymentMethod,
    required this.paymentStatus,
    required this.orderStatus,
    this.notes,
    required this.items,
    this.payment,
  });

  factory OrderModel.fromJson(Map<String, dynamic> json) {
    final rawItems = (json['items'] as List<dynamic>? ?? [])
        .cast<Map<String, dynamic>>();
    final rawPayment = json['payment'] as Map<String, dynamic>?;
    return OrderModel(
      orderId: (json['order_id'] as num).toInt(),
      orderCode: json['order_code'] as String,
      userId: (json['user_id'] as num).toInt(),
      studentName: json['student_name'] as String,
      studentRegisterNumber: json['student_register_number'] as String,
      studentDepartment: json['student_department'] as String?,
      studentYear: json['student_year'] as String?,
      studentPhone: json['student_phone'] as String?,
      studentEmail: json['student_email'] as String,
      orderDate: json['order_date'] as String,
      totalAmount: (json['total_amount'] as num).toDouble(),
      paymentMethod: json['payment_method'] as String,
      paymentStatus: json['payment_status'] as String,
      orderStatus: json['order_status'] as String,
      notes: json['notes'] as String?,
      items: rawItems.map(OrderItemModel.fromJson).toList(),
      payment: rawPayment != null ? PaymentModel.fromJson(rawPayment) : null,
    );
  }
}
