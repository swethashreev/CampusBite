import 'package:flutter/material.dart';
import '../../core/app_state.dart';
import '../../core/theme.dart';
import 'cart_checkout_sheet.dart';
import 'food_menu_screen.dart';
import 'order_history_screen.dart';
import 'student_account_screen.dart';

class StudentShell extends StatefulWidget {
  const StudentShell({super.key, required this.appState});

  final AppState appState;

  @override
  State<StudentShell> createState() => _StudentShellState();
}

class _StudentShellState extends State<StudentShell> {
  int _tabIndex = 0;
  int _refreshToken = 0;

  void _triggerRefresh() {
    setState(() => _refreshToken++);
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.appState.user;
    return ListenableBuilder(
      listenable: widget.appState,
      builder: (context, _) {
        final cartCount = widget.appState.cartCount;
        final pages = [
          FoodMenuScreen(
            appState: widget.appState,
            refreshToken: _refreshToken,
            onOpenCart: () => showCartCheckoutSheet(
              context: context,
              appState: widget.appState,
              onOrderSuccess: () {
                _triggerRefresh();
                setState(() => _tabIndex = 1);
              },
            ),
          ),
          OrderHistoryScreen(
            appState: widget.appState,
            refreshToken: _refreshToken,
          ),
          StudentAccountScreen(appState: widget.appState),
        ];

        return Scaffold(
          appBar: AppBar(
            title: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'CampusBite',
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18),
                ),
                Text(
                  '${user?.name ?? ''} • ${user?.registerNumber ?? ''}',
                  style: const TextStyle(
                    fontSize: 11,
                    color: Color(0xFFFDE9DC),
                  ),
                ),
              ],
            ),
            actions: [
              IconButton(
                tooltip: 'Shopping Cart',
                onPressed: () => showCartCheckoutSheet(
                  context: context,
                  appState: widget.appState,
                  onOrderSuccess: () {
                    _triggerRefresh();
                    setState(() => _tabIndex = 1);
                  },
                ),
                icon: Badge(
                  isLabelVisible: cartCount > 0,
                  label: Text('$cartCount'),
                  backgroundColor: CampusTheme.ember,
                  child: const Icon(Icons.shopping_bag_outlined),
                ),
              ),
              IconButton(
                tooltip: 'Logout',
                onPressed: widget.appState.logout,
                icon: const Icon(Icons.logout),
              ),
            ],
          ),
          body: IndexedStack(index: _tabIndex, children: pages),
          bottomNavigationBar: NavigationBar(
            selectedIndex: _tabIndex,
            backgroundColor: CampusTheme.cardBg,
            indicatorColor: CampusTheme.emberSoft,
            onDestinationSelected: (idx) => setState(() => _tabIndex = idx),
            destinations: const [
              NavigationDestination(
                icon: Icon(Icons.restaurant_menu_outlined),
                selectedIcon: Icon(Icons.restaurant_menu, color: CampusTheme.ember),
                label: 'Food Menu',
              ),
              NavigationDestination(
                icon: Icon(Icons.receipt_long_outlined),
                selectedIcon: Icon(Icons.receipt_long, color: CampusTheme.ember),
                label: 'Orders',
              ),
              NavigationDestination(
                icon: Icon(Icons.person_outline),
                selectedIcon: Icon(Icons.person, color: CampusTheme.ember),
                label: 'My Account',
              ),
            ],
          ),
        );
      },
    );
  }
}
