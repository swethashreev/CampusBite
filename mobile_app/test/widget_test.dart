import 'package:campusbite/data/models/food_model.dart';
import 'package:campusbite/main.dart';
import 'package:campusbite/ui/core/app_state.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('Login screen renders, toggles password visibility, and quick-fills demo credentials',
      (WidgetTester tester) async {
    await tester.pumpWidget(const CampusBiteApp());

    expect(find.text('CampusBite'), findsOneWidget);
    expect(find.text('Login to Dashboard'), findsOneWidget);
    expect(find.text('Forgot Password?'), findsOneWidget);

    // Scroll to and tap Student demo fill button
    final studentDemoBtn = find.text('Student\n22CS101');
    await tester.ensureVisible(studentDemoBtn);
    await tester.pumpAndSettle();
    await tester.tap(studentDemoBtn);
    await tester.pump();

    final textFields = tester.widgetList<TextField>(find.byType(TextField)).toList();
    expect(textFields[0].controller?.text, '22CS101');
    expect(textFields[1].controller?.text, 'Student@123');
    expect(textFields[1].obscureText, isTrue);

    // Toggle show/hide password
    await tester.tap(find.byIcon(Icons.visibility_outlined));
    await tester.pump();
    final updatedFields = tester.widgetList<TextField>(find.byType(TextField)).toList();
    expect(updatedFields[1].obscureText, isFalse);
  });

  test('AppState clamps cart quantities to available stock and blocks out-of-stock items', () {
    final state = AppState();
    const availableFood = FoodItem(
      foodId: 1,
      foodName: 'Crispy Masala Dosa',
      description: 'Hot dosa',
      category: 'Breakfast',
      price: 55.0,
      availableQuantity: 3,
      availabilityStatus: 'Available',
    );
    const outOfStockFood = FoodItem(
      foodId: 2,
      foodName: 'Grilled Sandwich',
      description: 'Sold out',
      category: 'Snacks',
      price: 70.0,
      availableQuantity: 0,
      availabilityStatus: 'Out of Stock',
    );

    final oosMsg = state.addToCart(outOfStockFood, 1);
    expect(oosMsg, contains('out of stock'));
    expect(state.cartCount, 0);

    state.addToCart(availableFood, 2);
    expect(state.cartCount, 2);
    expect(state.cartTotal, 110.0);

    // Adding 5 more clamps to max available stock (3)
    state.addToCart(availableFood, 5);
    expect(state.cartCount, 3);
    expect(state.cartTotal, 165.0);
  });
}
