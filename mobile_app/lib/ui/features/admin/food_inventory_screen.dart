import 'package:flutter/material.dart';
import '../../../data/models/food_model.dart';
import '../../core/app_state.dart';
import '../../core/theme.dart';

class FoodInventoryScreen extends StatefulWidget {
  const FoodInventoryScreen({
    super.key,
    required this.appState,
    required this.onChanged,
  });

  final AppState appState;
  final VoidCallback onChanged;

  @override
  State<FoodInventoryScreen> createState() => _FoodInventoryScreenState();
}

class _FoodInventoryScreenState extends State<FoodInventoryScreen> {
  static const _categories = [
    'Breakfast',
    'Lunch',
    'Snacks',
    'Beverages',
    'Desserts',
    'Combos',
  ];

  List<FoodItem> _foods = [];
  bool _loading = true;
  String _search = '';

  @override
  void initState() {
    super.initState();
    _loadFoods();
  }

  Future<void> _loadFoods() async {
    setState(() => _loading = true);
    try {
      final data = await widget.appState.repo.fetchFoods();
      if (mounted) {
        setState(() {
          _foods = data;
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _loading = false);
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    }
  }

  Future<void> _adjustStock(
    FoodItem food, {
    int? delta,
    String? status,
  }) async {
    try {
      final updated = await widget.appState.repo.adjustStock(
        food.foodId,
        delta: delta,
        availabilityStatus: status,
      );
      setState(() {
        _foods = _foods
            .map((f) => f.foodId == updated.foodId ? updated : f)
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

  Future<void> _openFoodEditor({FoodItem? existing}) async {
    final nameCtrl = TextEditingController(text: existing?.foodName ?? '');
    final descCtrl = TextEditingController(text: existing?.description ?? '');
    final priceCtrl = TextEditingController(
      text: existing != null ? existing.price.toString() : '',
    );
    final qtyCtrl = TextEditingController(
      text: existing != null ? existing.availableQuantity.toString() : '20',
    );
    final imgCtrl = TextEditingController(
      text: existing?.image ?? '/uploads/foods/samosa_plate.jpg',
    );
    String category = existing?.category ?? 'Breakfast';
    String status = existing?.availabilityStatus == 'Unavailable'
        ? 'Unavailable'
        : 'Available';
    bool saving = false;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModal) => AlertDialog(
          backgroundColor: CampusTheme.cardBg,
          title: Text(
            existing == null ? 'Add Food Item' : 'Edit ${existing.foodName}',
            style: const TextStyle(fontWeight: FontWeight.w800),
          ),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Food Name *'),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: category,
                  decoration: const InputDecoration(labelText: 'Category'),
                  items: _categories
                      .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setModal(() => category = v);
                  },
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: priceCtrl,
                        keyboardType: const TextInputType.numberWithOptions(
                          decimal: true,
                        ),
                        decoration: const InputDecoration(labelText: 'Price (₹) *'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: qtyCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'Stock Qty *'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: status,
                  decoration: const InputDecoration(labelText: 'Status'),
                  items: const [
                    DropdownMenuItem(value: 'Available', child: Text('Available')),
                    DropdownMenuItem(
                        value: 'Unavailable', child: Text('Unavailable')),
                  ],
                  onChanged: (v) {
                    if (v != null) setModal(() => status = v);
                  },
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: descCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(labelText: 'Description'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: imgCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Image URL / Server Path',
                  ),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: saving ? null : () => Navigator.of(ctx).pop(),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: saving
                  ? null
                  : () async {
                      final price = double.tryParse(priceCtrl.text.trim());
                      final qty = int.tryParse(qtyCtrl.text.trim());
                      if (nameCtrl.text.trim().length < 2 ||
                          price == null ||
                          price <= 0 ||
                          qty == null ||
                          qty < 0) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text('Please enter valid name, price, and stock.'),
                          ),
                        );
                        return;
                      }
                      setModal(() => saving = true);
                      try {
                        await widget.appState.repo.saveFood(
                          foodId: existing?.foodId,
                          foodName: nameCtrl.text,
                          description: descCtrl.text,
                          category: category,
                          price: price,
                          availableQuantity: qty,
                          availabilityStatus: status,
                          imageUrl: imgCtrl.text,
                        );
                        if (ctx.mounted) Navigator.of(ctx).pop();
                        await _loadFoods();
                        widget.onChanged();
                      } catch (e) {
                        setModal(() => saving = false);
                        if (mounted) {
                          ScaffoldMessenger.of(context)
                              .showSnackBar(SnackBar(content: Text(e.toString())));
                        }
                      }
                    },
              child: Text(saving ? 'Saving...' : 'Save'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _confirmDelete(FoodItem food) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Food Item?'),
        content: Text('Permanently delete "${food.foodName}" from active menu?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: Colors.redAccent),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (ok == true) {
      await widget.appState.repo.deleteFood(food.foodId);
      await _loadFoods();
      widget.onChanged();
    }
  }

  @override
  Widget build(BuildContext context) {
    final q = _search.trim().toLowerCase();
    final filtered = _foods
        .where(
          (f) =>
              q.isEmpty ||
              f.foodName.toLowerCase().contains(q) ||
              f.category.toLowerCase().contains(q),
        )
        .toList();

    return Scaffold(
      backgroundColor: CampusTheme.cream,
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: CampusTheme.ember,
        foregroundColor: Colors.white,
        onPressed: () => _openFoodEditor(),
        icon: const Icon(Icons.add),
        label: const Text('Add Food', style: TextStyle(fontWeight: FontWeight.w700)),
      ),
      body: RefreshIndicator(
        onRefresh: _loadFoods,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 88),
          children: [
            TextField(
              onChanged: (v) => setState(() => _search = v),
              decoration: const InputDecoration(
                hintText: 'Search inventory items...',
                prefixIcon: Icon(Icons.search),
              ),
            ),
            const SizedBox(height: 14),
            if (_loading)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 60),
                child: Center(child: CircularProgressIndicator()),
              )
            else
              ...filtered.map((food) {
                final imgUrl = widget.appState.repo.api.resolveUrl(food.image);
                final isDisabled = food.availabilityStatus == 'Unavailable';
                return Card(
                  margin: const EdgeInsets.only(bottom: 12),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      children: [
                        Row(
                          children: [
                            ClipRRect(
                              borderRadius: BorderRadius.circular(12),
                              child: SizedBox(
                                width: 64,
                                height: 56,
                                child: imgUrl.isNotEmpty
                                    ? Image.network(
                                        imgUrl,
                                        fit: BoxFit.cover,
                                        errorBuilder: (_, _, _) => Container(
                                          color: CampusTheme.creamDark,
                                          child: const Icon(Icons.fastfood),
                                        ),
                                      )
                                    : Container(
                                        color: CampusTheme.creamDark,
                                        child: const Icon(Icons.fastfood),
                                      ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    food.foodName,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 15,
                                    ),
                                  ),
                                  Text(
                                    '${food.category} • ${formatCurrency(food.price)}',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: CampusTheme.ember,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    'Status: ${food.availabilityStatus}',
                                    style: TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w700,
                                      color: food.isAvailable
                                          ? const Color(0xFF047857)
                                          : const Color(0xFFB91C1C),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            IconButton(
                              onPressed: () => _openFoodEditor(existing: food),
                              icon: const Icon(Icons.edit_outlined),
                            ),
                            IconButton(
                              onPressed: () => _confirmDelete(food),
                              icon: const Icon(
                                Icons.delete_outline,
                                color: Colors.redAccent,
                              ),
                            ),
                          ],
                        ),
                        const Divider(height: 20),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Row(
                              children: [
                                IconButton(
                                  onPressed: food.availableQuantity > 0
                                      ? () => _adjustStock(food, delta: -1)
                                      : null,
                                  icon: const Icon(Icons.remove_circle_outline),
                                ),
                                Text(
                                  '${food.availableQuantity}',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w800,
                                    fontSize: 16,
                                  ),
                                ),
                                IconButton(
                                  onPressed: () => _adjustStock(food, delta: 1),
                                  icon: const Icon(Icons.add_circle_outline),
                                ),
                                TextButton(
                                  onPressed: () => _adjustStock(food, delta: 10),
                                  child: const Text('+10'),
                                ),
                              ],
                            ),
                            if (food.availableQuantity > 0)
                              TextButton.icon(
                                onPressed: () => _adjustStock(
                                  food,
                                  status: isDisabled ? 'Available' : 'Unavailable',
                                ),
                                icon: Icon(
                                  isDisabled
                                      ? Icons.visibility_outlined
                                      : Icons.visibility_off_outlined,
                                  size: 18,
                                ),
                                label: Text(isDisabled ? 'Enable' : 'Disable'),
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
      ),
    );
  }
}
