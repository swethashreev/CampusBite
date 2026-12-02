import 'dart:async';
import 'package:flutter/material.dart';
import '../../../data/models/food_model.dart';
import '../../core/app_state.dart';
import '../../core/theme.dart';

class FoodMenuScreen extends StatefulWidget {
  const FoodMenuScreen({
    super.key,
    required this.appState,
    required this.refreshToken,
    required this.onOpenCart,
  });

  final AppState appState;
  final int refreshToken;
  final VoidCallback onOpenCart;

  @override
  State<FoodMenuScreen> createState() => _FoodMenuScreenState();
}

class _FoodMenuScreenState extends State<FoodMenuScreen> {
  static const _categories = [
    'All',
    'Breakfast',
    'Lunch',
    'Snacks',
    'Beverages',
    'Desserts',
    'Combos',
  ];

  List<FoodItem> _foods = [];
  bool _loading = true;
  String? _error;
  String _search = '';
  String _category = 'All';
  final Map<int, int> _cardQty = {};
  Timer? _pollTimer;

  @override
  void initState() {
    super.initState();
    _loadMenu();
    _pollTimer = Timer.periodic(const Duration(seconds: 10), (_) => _loadMenu(silent: true));
  }

  @override
  void didUpdateWidget(covariant FoodMenuScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.refreshToken != widget.refreshToken) {
      _loadMenu(silent: true);
    }
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }

  Future<void> _loadMenu({bool silent = false}) async {
    if (!silent) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }
    try {
      final list = await widget.appState.repo.fetchFoods();
      widget.appState.syncCartWithMenu(list);
      if (mounted) {
        setState(() {
          _foods = list;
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

  int _qtyFor(int foodId) => _cardQty[foodId] ?? 1;

  @override
  Widget build(BuildContext context) {
    final filtered = _foods.where((f) {
      final matchCat = _category == 'All' || f.category == _category;
      final q = _search.trim().toLowerCase();
      final matchSearch = q.isEmpty ||
          f.foodName.toLowerCase().contains(q) ||
          f.description.toLowerCase().contains(q);
      return matchCat && matchSearch;
    }).toList();

    return Stack(
      children: [
        RefreshIndicator(
          onRefresh: () => _loadMenu(),
          child: ListView(
            padding: EdgeInsets.fromLTRB(
              16,
              16,
              16,
              widget.appState.cartCount > 0 ? 96 : 24,
            ),
            children: [
              // Search Input
              TextField(
                onChanged: (v) => setState(() => _search = v),
                decoration: const InputDecoration(
                  hintText: 'Search dosa, biryani, samosa, chai...',
                  prefixIcon: Icon(Icons.search),
                ),
              ),
              const SizedBox(height: 12),

              // Category Chips
              SizedBox(
                height: 40,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: _categories.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 8),
                  itemBuilder: (_, idx) {
                    final cat = _categories[idx];
                    final selected = _category == cat;
                    return ChoiceChip(
                      label: Text(cat),
                      selected: selected,
                      selectedColor: CampusTheme.ember,
                      backgroundColor: Colors.white,
                      labelStyle: TextStyle(
                        color: selected ? Colors.white : CampusTheme.espresso,
                        fontWeight: FontWeight.w700,
                        fontSize: 12,
                      ),
                      onSelected: (_) => setState(() => _category = cat),
                    );
                  },
                ),
              ),
              const SizedBox(height: 16),

              if (_loading)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 60),
                  child: Center(child: CircularProgressIndicator()),
                )
              else if (_error != null)
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      children: [
                        Text(_error!, style: const TextStyle(color: Colors.red)),
                        const SizedBox(height: 12),
                        ElevatedButton(
                          onPressed: _loadMenu,
                          child: const Text('Retry'),
                        ),
                      ],
                    ),
                  ),
                )
              else if (filtered.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 48),
                  child: Center(
                    child: Text(
                      'No matching food items found.',
                      style: TextStyle(color: CampusTheme.cocoa),
                    ),
                  ),
                )
              else
                ...filtered.map((food) {
                  final available = food.isAvailable;
                  final qty = _qtyFor(food.foodId).clamp(
                    1,
                    food.availableQuantity > 0 ? food.availableQuantity : 1,
                  );
                  final imgUrl =
                      widget.appState.repo.api.resolveUrl(food.image);

                  return Opacity(
                    opacity: available ? 1.0 : 0.65,
                    child: Card(
                      margin: const EdgeInsets.only(bottom: 14),
                      clipBehavior: Clip.antiAlias,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Stack(
                            children: [
                              SizedBox(
                                height: 165,
                                width: double.infinity,
                                child: imgUrl.isNotEmpty
                                    ? Image.network(
                                        imgUrl,
                                        fit: BoxFit.cover,
                                        errorBuilder: (_, _, _) => Container(
                                          color: CampusTheme.creamDark,
                                          child: const Icon(
                                            Icons.fastfood,
                                            size: 48,
                                            color: CampusTheme.cocoa,
                                          ),
                                        ),
                                      )
                                    : Container(
                                        color: CampusTheme.creamDark,
                                        child: const Icon(
                                          Icons.fastfood,
                                          size: 48,
                                          color: CampusTheme.cocoa,
                                        ),
                                      ),
                              ),
                              Positioned(
                                top: 10,
                                left: 10,
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 4,
                                  ),
                                  decoration: BoxDecoration(
                                    color: CampusTheme.espresso.withAlpha(220),
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: Text(
                                    food.category,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 11,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              ),
                              Positioned(
                                top: 10,
                                right: 10,
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 4,
                                  ),
                                  decoration: BoxDecoration(
                                    color: !available
                                        ? const Color(0xFFDC2626)
                                        : food.availableQuantity <= 5
                                            ? const Color(0xFFF59E0B)
                                            : const Color(0xFF059669),
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: Text(
                                    !available
                                        ? food.availabilityStatus
                                        : '${food.availableQuantity} left',
                                    style: TextStyle(
                                      color: available && food.availableQuantity <= 5
                                          ? CampusTheme.espresso
                                          : Colors.white,
                                      fontSize: 11,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          Padding(
                            padding: const EdgeInsets.all(14),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(
                                      child: Text(
                                        food.foodName,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w800,
                                          fontSize: 16,
                                        ),
                                      ),
                                    ),
                                    Text(
                                      formatCurrency(food.price),
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w800,
                                        fontSize: 18,
                                        color: CampusTheme.ember,
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  food.description,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: CampusTheme.cocoa,
                                  ),
                                ),
                                const SizedBox(height: 12),
                                Row(
                                  children: [
                                    Container(
                                      decoration: BoxDecoration(
                                        color: Colors.white,
                                        borderRadius: BorderRadius.circular(12),
                                        border: Border.all(
                                          color: const Color(0xFFDFC9B2),
                                        ),
                                      ),
                                      child: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          IconButton(
                                            onPressed: available && qty > 1
                                                ? () => setState(
                                                      () => _cardQty[food.foodId] =
                                                          qty - 1,
                                                    )
                                                : null,
                                            icon: const Icon(Icons.remove, size: 18),
                                          ),
                                          Text(
                                            '$qty',
                                            style: const TextStyle(
                                              fontWeight: FontWeight.w800,
                                            ),
                                          ),
                                          IconButton(
                                            onPressed: available &&
                                                    qty < food.availableQuantity
                                                ? () => setState(
                                                      () => _cardQty[food.foodId] =
                                                          qty + 1,
                                                    )
                                                : null,
                                            icon: const Icon(Icons.add, size: 18),
                                          ),
                                        ],
                                      ),
                                    ),
                                    const SizedBox(width: 10),
                                    Expanded(
                                      child: ElevatedButton.icon(
                                        onPressed: available
                                            ? () {
                                                final msg = widget.appState
                                                    .addToCart(food, qty);
                                                setState(
                                                  () => _cardQty[food.foodId] = 1,
                                                );
                                                ScaffoldMessenger.of(context)
                                                    .showSnackBar(
                                                  SnackBar(content: Text(msg)),
                                                );
                                              }
                                            : null,
                                        icon: const Icon(
                                          Icons.add_shopping_cart,
                                          size: 18,
                                        ),
                                        label: Text(
                                          available
                                              ? 'Add to Cart'
                                              : 'Out of Stock',
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                }),
            ],
          ),
        ),
        if (widget.appState.cartCount > 0)
          Positioned(
            left: 16,
            right: 16,
            bottom: 12,
            child: Material(
              elevation: 8,
              borderRadius: BorderRadius.circular(18),
              color: CampusTheme.espresso,
              child: Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${widget.appState.cartCount} item(s) in cart',
                          style: const TextStyle(
                            color: Color(0xFFFDE9DC),
                            fontSize: 11,
                          ),
                        ),
                        Text(
                          formatCurrency(widget.appState.cartTotal),
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w800,
                            fontSize: 17,
                          ),
                        ),
                      ],
                    ),
                    ElevatedButton.icon(
                      onPressed: widget.onOpenCart,
                      icon: const Icon(Icons.shopping_bag, size: 18),
                      label: const Text('Checkout'),
                    ),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }
}
