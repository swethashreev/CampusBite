class AppUser {
  final int userId;
  final String registerNumber;
  final String name;
  final String role;
  final String? department;
  final String? year;
  final String email;
  final String? phone;
  final bool isActive;
  final bool notifyOrderUpdates;
  final bool notifyReadyAlert;
  final bool notifyPromos;
  final int totalOrders;
  final double totalSpent;

  const AppUser({
    required this.userId,
    required this.registerNumber,
    required this.name,
    required this.role,
    this.department,
    this.year,
    required this.email,
    this.phone,
    this.isActive = true,
    this.notifyOrderUpdates = true,
    this.notifyReadyAlert = true,
    this.notifyPromos = false,
    this.totalOrders = 0,
    this.totalSpent = 0.0,
  });

  factory AppUser.fromJson(Map<String, dynamic> json) {
    return AppUser(
      userId: (json['user_id'] as num).toInt(),
      registerNumber: json['register_number'] as String,
      name: json['name'] as String,
      role: json['role'] as String,
      department: json['department'] as String?,
      year: json['year'] as String?,
      email: json['email'] as String,
      phone: json['phone'] as String?,
      isActive: (json['is_active'] as bool?) ?? true,
      notifyOrderUpdates: (json['notify_order_updates'] as bool?) ?? true,
      notifyReadyAlert: (json['notify_ready_alert'] as bool?) ?? true,
      notifyPromos: (json['notify_promos'] as bool?) ?? false,
      totalOrders: (json['total_orders'] as num?)?.toInt() ?? 0,
      totalSpent: (json['total_spent'] as num?)?.toDouble() ?? 0.0,
    );
  }
}
