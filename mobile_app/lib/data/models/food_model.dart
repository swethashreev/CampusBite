class FoodItem {
  final int foodId;
  final String foodName;
  final String description;
  final String? image;
  final String category;
  final double price;
  final int availableQuantity;
  final String availabilityStatus;

  const FoodItem({
    required this.foodId,
    required this.foodName,
    required this.description,
    this.image,
    required this.category,
    required this.price,
    required this.availableQuantity,
    required this.availabilityStatus,
  });

  bool get isAvailable =>
      availabilityStatus == 'Available' && availableQuantity > 0;

  factory FoodItem.fromJson(Map<String, dynamic> json) {
    return FoodItem(
      foodId: (json['food_id'] as num).toInt(),
      foodName: json['food_name'] as String,
      description: (json['description'] as String?) ?? '',
      image: json['image'] as String?,
      category: json['category'] as String,
      price: (json['price'] as num).toDouble(),
      availableQuantity: (json['available_quantity'] as num).toInt(),
      availabilityStatus: json['availability_status'] as String,
    );
  }
}

class CartItem {
  final FoodItem food;
  int quantity;

  CartItem({required this.food, required this.quantity});

  double get subtotal => food.price * quantity;
}
