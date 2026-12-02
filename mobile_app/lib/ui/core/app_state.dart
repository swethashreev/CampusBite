import 'package:flutter/foundation.dart';
import '../../data/models/food_model.dart';
import '../../data/models/user_model.dart';
import '../../data/repositories/campusbite_repository.dart';
import '../../data/services/api_client.dart';

class AppState extends ChangeNotifier {
  AppState({CampusBiteRepository? repository})
      : repo = repository ?? CampusBiteRepository(api: ApiClient());

  final CampusBiteRepository repo;

  AppUser? _user;
  AppUser? get user => _user;

  final List<CartItem> _cart = [];
  List<CartItem> get cart => List.unmodifiable(_cart);

  int get cartCount => _cart.fold(0, (sum, i) => sum + i.quantity);
  double get cartTotal =>
      _cart.fold(0.0, (sum, i) => sum + i.subtotal);

  Future<AppUser> login(String registerNumber, String password) async {
    final loggedIn = await repo.login(registerNumber, password);
    _user = loggedIn;
    _cart.clear();
    notifyListeners();
    return loggedIn;
  }

  void updateUser(AppUser updated) {
    _user = updated;
    notifyListeners();
  }

  void logout() {
    repo.api.setToken(null);
    _user = null;
    _cart.clear();
    notifyListeners();
  }

  String addToCart(FoodItem food, int qty) {
    if (!food.isAvailable) {
      return '${food.foodName} is out of stock.';
    }
    final idx = _cart.indexWhere((c) => c.food.foodId == food.foodId);
    final existingQty = idx >= 0 ? _cart[idx].quantity : 0;
    final desired = existingQty + qty;
    final clampedQty = desired.clamp(1, food.availableQuantity);

    if (idx >= 0) {
      _cart[idx] = CartItem(food: food, quantity: clampedQty);
    } else {
      _cart.add(CartItem(food: food, quantity: clampedQty));
    }
    notifyListeners();
    if (desired > food.availableQuantity) {
      return 'Added max available stock (${food.availableQuantity}) for ${food.foodName}.';
    }
    return 'Added $qty × ${food.foodName} to cart.';
  }

  void updateCartQuantity(int foodId, int newQty) {
    final idx = _cart.indexWhere((c) => c.food.foodId == foodId);
    if (idx < 0) return;
    if (newQty <= 0) {
      _cart.removeAt(idx);
    } else {
      final limit = _cart[idx].food.availableQuantity;
      _cart[idx].quantity = newQty.clamp(1, limit);
    }
    notifyListeners();
  }

  void removeFromCart(int foodId) {
    _cart.removeWhere((c) => c.food.foodId == foodId);
    notifyListeners();
  }

  void clearCart() {
    _cart.clear();
    notifyListeners();
  }

  void syncCartWithMenu(List<FoodItem> menu) {
    final byId = {for (final f in menu) f.foodId: f};
    bool changed = false;
    for (int i = _cart.length - 1; i >= 0; i--) {
      final fresh = byId[_cart[i].food.foodId];
      if (fresh == null || !fresh.isAvailable) {
        _cart.removeAt(i);
        changed = true;
      } else {
        final clamped = _cart[i].quantity.clamp(1, fresh.availableQuantity);
        if (clamped != _cart[i].quantity ||
            fresh.price != _cart[i].food.price ||
            fresh.availableQuantity != _cart[i].food.availableQuantity) {
          _cart[i] = CartItem(food: fresh, quantity: clamped);
          changed = true;
        }
      }
    }
    if (changed) notifyListeners();
  }
}
