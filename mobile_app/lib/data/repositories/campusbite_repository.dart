import '../models/admin_stats_model.dart';
import '../models/food_model.dart';
import '../models/order_model.dart';
import '../models/user_model.dart';
import '../services/api_client.dart';

class CampusBiteRepository {
  CampusBiteRepository({required this.api});

  final ApiClient api;

  Future<void> checkHealth() async {
    await api.get('/api/health');
  }

  // --- Auth & Account ---
  Future<AppUser> login(String registerNumber, String password) async {
    final data = await api.post('/api/auth/login', {
      'register_number': registerNumber.trim(),
      'password': password,
    }) as Map<String, dynamic>;
    api.setToken(data['access_token'] as String);
    return AppUser.fromJson(data['user'] as Map<String, dynamic>);
  }

  Future<String> requestPasswordReset(String reg, String email) async {
    final data = await api.post('/api/auth/forgot-password', {
      'register_number': reg.trim(),
      'email': email.trim(),
    }) as Map<String, dynamic>;
    return data['reset_token'] as String;
  }

  Future<void> resetPassword(String resetToken, String newPassword) async {
    await api.post('/api/auth/reset-password', {
      'reset_token': resetToken,
      'new_password': newPassword,
    });
  }

  Future<void> changePassword(String currentPassword, String newPassword) async {
    await api.post('/api/auth/change-password', {
      'current_password': currentPassword,
      'new_password': newPassword,
    });
  }

  Future<AppUser> updateMyProfile(Map<String, dynamic> updates) async {
    final data = await api.put('/api/users/me', updates) as Map<String, dynamic>;
    return AppUser.fromJson(data);
  }

  // --- Foods & Inventory ---
  Future<List<FoodItem>> fetchFoods() async {
    final list = await api.get('/api/foods') as List<dynamic>;
    return list
        .cast<Map<String, dynamic>>()
        .map(FoodItem.fromJson)
        .toList();
  }

  Future<FoodItem> saveFood({
    int? foodId,
    required String foodName,
    required String description,
    required String category,
    required double price,
    required int availableQuantity,
    required String availabilityStatus,
    String? imageUrl,
  }) async {
    final fields = <String, String>{
      'food_name': foodName.trim(),
      'description': description.trim(),
      'category': category,
      'price': price.toString(),
      'available_quantity': availableQuantity.toString(),
      'availability_status': availabilityStatus,
      if (imageUrl != null && imageUrl.trim().isNotEmpty)
        'image_url': imageUrl.trim(),
    };

    final data = (foodId == null
        ? await api.sendMultipart('POST', '/api/foods', fields)
        : await api.sendMultipart('PUT', '/api/foods/$foodId', fields))
        as Map<String, dynamic>;
    return FoodItem.fromJson(data);
  }

  Future<FoodItem> adjustStock(
    int foodId, {
    int? delta,
    int? availableQuantity,
    String? availabilityStatus,
  }) async {
    final payload = <String, dynamic>{};
    if (delta != null) payload['delta'] = delta;
    if (availableQuantity != null) {
      payload['available_quantity'] = availableQuantity;
    }
    if (availabilityStatus != null) {
      payload['availability_status'] = availabilityStatus;
    }
    final data = await api.patch('/api/foods/$foodId/stock', payload)
        as Map<String, dynamic>;
    return FoodItem.fromJson(data);
  }

  Future<void> deleteFood(int foodId) async {
    await api.delete('/api/foods/$foodId');
  }

  // --- Orders & Payments ---
  Future<List<OrderModel>> fetchOrders() async {
    final list = await api.get('/api/orders') as List<dynamic>;
    return list
        .cast<Map<String, dynamic>>()
        .map(OrderModel.fromJson)
        .toList();
  }

  Future<OrderModel> placeOfflineOrder(
    List<CartItem> items, {
    String? notes,
  }) async {
    final data = await api.post('/api/orders/offline', {
      'items': items
          .map((i) => {'food_id': i.food.foodId, 'quantity': i.quantity})
          .toList(),
      if (notes != null && notes.trim().isNotEmpty) 'notes': notes.trim(),
    }) as Map<String, dynamic>;
    return OrderModel.fromJson(data);
  }

  Future<Map<String, dynamic>> createRazorpayOrder(List<CartItem> items) async {
    final data = await api.post('/api/payments/razorpay/create-order', {
      'items': items
          .map((i) => {'food_id': i.food.foodId, 'quantity': i.quantity})
          .toList(),
    }) as Map<String, dynamic>;
    return data;
  }

  Future<OrderModel> verifyRazorpayOrder({
    required String gatewayOrderId,
    required String razorpayPaymentId,
    required String paymentChannel,
    required List<CartItem> items,
    String? notes,
  }) async {
    final data = await api.post('/api/payments/razorpay/verify', {
      'gateway_order_id': gatewayOrderId,
      'razorpay_payment_id': razorpayPaymentId,
      'razorpay_signature': 'test_mode_signature',
      'payment_channel': paymentChannel,
      'items': items
          .map((i) => {'food_id': i.food.foodId, 'quantity': i.quantity})
          .toList(),
      if (notes != null && notes.trim().isNotEmpty) 'notes': notes.trim(),
    }) as Map<String, dynamic>;
    return OrderModel.fromJson(data);
  }

  Future<OrderModel> updateOrderStatus(int orderId, String status) async {
    final data = await api.patch('/api/orders/$orderId/status', {
      'order_status': status,
    }) as Map<String, dynamic>;
    return OrderModel.fromJson(data);
  }

  Future<OrderModel> markOfflineOrderPaid(int orderId) async {
    final data = await api.post('/api/payments/offline/$orderId/mark-paid', {
      'staff_confirmed': true,
    }) as Map<String, dynamic>;
    return OrderModel.fromJson(data);
  }

  Future<Map<String, dynamic>> verifyGatewayPayment(int orderId) async {
    return await api.post('/api/payments/verify-gateway/$orderId')
        as Map<String, dynamic>;
  }

  // --- Admin Students & Analytics ---
  Future<AdminStats> fetchAdminStats() async {
    final data = await api.get('/api/admin/stats') as Map<String, dynamic>;
    return AdminStats.fromJson(data);
  }

  Future<List<AppUser>> fetchStudents({String search = ''}) async {
    final path = search.trim().isEmpty
        ? '/api/admin/students'
        : '/api/admin/students?search=${Uri.encodeQueryComponent(search.trim())}';
    final list = await api.get(path) as List<dynamic>;
    return list
        .cast<Map<String, dynamic>>()
        .map(AppUser.fromJson)
        .toList();
  }

  Future<List<OrderModel>> fetchStudentOrders(int userId) async {
    final list =
        await api.get('/api/admin/students/$userId/orders') as List<dynamic>;
    return list
        .cast<Map<String, dynamic>>()
        .map(OrderModel.fromJson)
        .toList();
  }

  Future<AppUser> createStudent(Map<String, dynamic> payload) async {
    final data =
        await api.post('/api/admin/students', payload) as Map<String, dynamic>;
    return AppUser.fromJson(data);
  }

  Future<AppUser> updateStudent(
    int userId,
    Map<String, dynamic> payload,
  ) async {
    final data = await api.put('/api/admin/students/$userId', payload)
        as Map<String, dynamic>;
    return AppUser.fromJson(data);
  }
}
