class AdminStats {
  final int totalOrders;
  final int pendingOrders;
  final int inProgressOrders;
  final int readyOrders;
  final int completedOrders;
  final double totalRevenue;
  final double unpaidOfflineAmount;
  final int unpaidOfflineCount;
  final int totalStudents;
  final int outOfStockItems;
  final int lowStockItems;

  const AdminStats({
    required this.totalOrders,
    required this.pendingOrders,
    required this.inProgressOrders,
    required this.readyOrders,
    required this.completedOrders,
    required this.totalRevenue,
    required this.unpaidOfflineAmount,
    required this.unpaidOfflineCount,
    required this.totalStudents,
    required this.outOfStockItems,
    required this.lowStockItems,
  });

  factory AdminStats.fromJson(Map<String, dynamic> json) {
    return AdminStats(
      totalOrders: (json['total_orders'] as num?)?.toInt() ?? 0,
      pendingOrders: (json['pending_orders'] as num?)?.toInt() ?? 0,
      inProgressOrders: (json['in_progress_orders'] as num?)?.toInt() ?? 0,
      readyOrders: (json['ready_orders'] as num?)?.toInt() ?? 0,
      completedOrders: (json['completed_orders'] as num?)?.toInt() ?? 0,
      totalRevenue: (json['total_revenue'] as num?)?.toDouble() ?? 0.0,
      unpaidOfflineAmount:
          (json['unpaid_offline_amount'] as num?)?.toDouble() ?? 0.0,
      unpaidOfflineCount:
          (json['unpaid_offline_count'] as num?)?.toInt() ?? 0,
      totalStudents: (json['total_students'] as num?)?.toInt() ?? 0,
      outOfStockItems: (json['out_of_stock_items'] as num?)?.toInt() ?? 0,
      lowStockItems: (json['low_stock_items'] as num?)?.toInt() ?? 0,
    );
  }
}
