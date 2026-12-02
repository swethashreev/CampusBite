import 'package:flutter/material.dart';
import '../../../data/models/user_model.dart';
import '../../core/app_state.dart';
import '../../core/status_widgets.dart';
import '../../core/theme.dart';

class StudentsSettingsScreen extends StatefulWidget {
  const StudentsSettingsScreen({
    super.key,
    required this.appState,
    required this.onChanged,
  });

  final AppState appState;
  final VoidCallback onChanged;

  @override
  State<StudentsSettingsScreen> createState() => _StudentsSettingsScreenState();
}

class _StudentsSettingsScreenState extends State<StudentsSettingsScreen> {
  List<AppUser> _students = [];
  bool _loading = true;
  String _search = '';

  final _curPassCtrl = TextEditingController();
  final _newPassCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _loadStudents();
  }

  @override
  void dispose() {
    _curPassCtrl.dispose();
    _newPassCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadStudents() async {
    setState(() => _loading = true);
    try {
      final list = await widget.appState.repo.fetchStudents(search: _search);
      if (mounted) {
        setState(() {
          _students = list;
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

  Future<void> _showStudentOrders(AppUser student) async {
    try {
      final orders =
          await widget.appState.repo.fetchStudentOrders(student.userId);
      if (!mounted) return;
      showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        backgroundColor: CampusTheme.cardBg,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        builder: (ctx) => DraggableScrollableSheet(
          initialChildSize: 0.72,
          expand: false,
          builder: (_, sc) => ListView(
            controller: sc,
            padding: const EdgeInsets.all(20),
            children: [
              Text(
                '${student.name} (${student.registerNumber})',
                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18),
              ),
              const SizedBox(height: 12),
              if (orders.isEmpty)
                const Text('No orders placed yet.')
              else
                ...orders.map(
                  (o) => Card(
                    margin: const EdgeInsets.only(bottom: 10),
                    child: ListTile(
                      title: Text(
                        '${o.orderCode} • ${formatCurrency(o.totalAmount)}',
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Text(
                        '${o.orderStatus} • ${o.paymentStatus}\n${formatDateTime(o.orderDate)}',
                      ),
                      trailing: IconButton(
                        icon: const Icon(Icons.receipt_long),
                        onPressed: () => showDigitalBillSheet(context, o),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      );
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    }
  }

  Future<void> _openStudentForm({AppUser? existing}) async {
    final regCtrl =
        TextEditingController(text: existing?.registerNumber ?? '');
    final nameCtrl = TextEditingController(text: existing?.name ?? '');
    final deptCtrl =
        TextEditingController(text: existing?.department ?? 'Computer Science');
    final yearCtrl =
        TextEditingController(text: existing?.year ?? '1st Year');
    final emailCtrl = TextEditingController(text: existing?.email ?? '');
    final phoneCtrl = TextEditingController(text: existing?.phone ?? '');
    final passCtrl = TextEditingController();
    bool active = existing?.isActive ?? true;
    bool saving = false;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModal) => AlertDialog(
          backgroundColor: CampusTheme.cardBg,
          title: Text(
            existing == null
                ? 'Register Student'
                : 'Manage ${existing.registerNumber}',
            style: const TextStyle(fontWeight: FontWeight.w800),
          ),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: regCtrl,
                  enabled: existing == null,
                  decoration: const InputDecoration(labelText: 'Register Number *'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Full Name *'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: deptCtrl,
                  decoration: const InputDecoration(labelText: 'Department *'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: yearCtrl,
                  decoration: const InputDecoration(labelText: 'Year *'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: emailCtrl,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(labelText: 'Email *'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: phoneCtrl,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(labelText: 'Phone'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: passCtrl,
                  obscureText: true,
                  decoration: InputDecoration(
                    labelText: existing == null
                        ? 'Password (min 6) *'
                        : 'Reset Password (optional)',
                  ),
                ),
                if (existing != null)
                  SwitchListTile(
                    value: active,
                    onChanged: (v) => setModal(() => active = v),
                    title: const Text('Account Active',
                        style: TextStyle(fontSize: 13)),
                    contentPadding: EdgeInsets.zero,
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
                      setModal(() => saving = true);
                      try {
                        if (existing == null) {
                          await widget.appState.repo.createStudent({
                            'register_number': regCtrl.text.trim(),
                            'name': nameCtrl.text.trim(),
                            'department': deptCtrl.text.trim(),
                            'year': yearCtrl.text.trim(),
                            'email': emailCtrl.text.trim(),
                            'phone': phoneCtrl.text.trim(),
                            'password': passCtrl.text,
                          });
                        } else {
                          await widget.appState.repo.updateStudent(
                            existing.userId,
                            {
                              'name': nameCtrl.text.trim(),
                              'department': deptCtrl.text.trim(),
                              'year': yearCtrl.text.trim(),
                              'email': emailCtrl.text.trim(),
                              'phone': phoneCtrl.text.trim(),
                              'is_active': active,
                              if (passCtrl.text.isNotEmpty)
                                'new_password': passCtrl.text,
                            },
                          );
                        }
                        if (ctx.mounted) Navigator.of(ctx).pop();
                        await _loadStudents();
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: CampusTheme.cream,
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: CampusTheme.ember,
        foregroundColor: Colors.white,
        onPressed: () => _openStudentForm(),
        icon: const Icon(Icons.person_add),
        label: const Text('Add Student',
            style: TextStyle(fontWeight: FontWeight.w700)),
      ),
      body: RefreshIndicator(
        onRefresh: _loadStudents,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 88),
          children: [
            TextField(
              onChanged: (v) {
                _search = v;
                _loadStudents();
              },
              decoration: const InputDecoration(
                hintText: 'Search students by register number or name...',
                prefixIcon: Icon(Icons.search),
              ),
            ),
            const SizedBox(height: 14),
            if (_loading)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 40),
                child: Center(child: CircularProgressIndicator()),
              )
            else
              ..._students.map(
                (s) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    s.name,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 15,
                                    ),
                                  ),
                                  Text(
                                    '${s.registerNumber} • ${s.department ?? ''} (${s.year ?? ''})',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: CampusTheme.ember,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  Text(
                                    s.email,
                                    style: const TextStyle(
                                      fontSize: 11,
                                      color: CampusTheme.cocoa,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              children: [
                                Text(
                                  '${s.totalOrders} orders',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                Text(
                                  formatCurrency(s.totalSpent),
                                  style: const TextStyle(
                                    fontSize: 11,
                                    color: CampusTheme.cocoa,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Row(
                          children: [
                            OutlinedButton.icon(
                              onPressed: () => _showStudentOrders(s),
                              icon: const Icon(Icons.history, size: 16),
                              label: const Text('Order History'),
                            ),
                            const SizedBox(width: 8),
                            ElevatedButton.icon(
                              onPressed: () => _openStudentForm(existing: s),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: CampusTheme.espresso,
                              ),
                              icon: const Icon(Icons.manage_accounts, size: 16),
                              label: const Text('Manage'),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            const SizedBox(height: 16),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'Admin Security Settings',
                      style:
                          TextStyle(fontWeight: FontWeight.w800, fontSize: 16),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _curPassCtrl,
                      obscureText: true,
                      decoration: const InputDecoration(
                        labelText: 'Current Admin Password',
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _newPassCtrl,
                      obscureText: true,
                      decoration: const InputDecoration(
                        labelText: 'New Password (min 6)',
                      ),
                    ),
                    const SizedBox(height: 12),
                    ElevatedButton(
                      onPressed: () async {
                        try {
                          await widget.appState.repo.changePassword(
                            _curPassCtrl.text,
                            _newPassCtrl.text,
                          );
                          _curPassCtrl.clear();
                          _newPassCtrl.clear();
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('Admin password updated!'),
                              ),
                            );
                          }
                        } catch (e) {
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(content: Text(e.toString())),
                            );
                          }
                        }
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: CampusTheme.espresso,
                      ),
                      child: const Text('Update Admin Password'),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
