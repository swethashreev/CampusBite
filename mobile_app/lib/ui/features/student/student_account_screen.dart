import 'package:flutter/material.dart';
import '../../core/app_state.dart';
import '../../core/theme.dart';

class StudentAccountScreen extends StatefulWidget {
  const StudentAccountScreen({super.key, required this.appState});

  final AppState appState;

  @override
  State<StudentAccountScreen> createState() => _StudentAccountScreenState();
}

class _StudentAccountScreenState extends State<StudentAccountScreen> {
  late final TextEditingController _nameCtrl;
  late final TextEditingController _deptCtrl;
  late final TextEditingController _yearCtrl;
  late final TextEditingController _emailCtrl;
  late final TextEditingController _phoneCtrl;

  final _curPassCtrl = TextEditingController();
  final _newPassCtrl = TextEditingController();

  bool _notifyUpdates = true;
  bool _notifyReady = true;
  bool _notifyPromos = false;
  bool _savingProfile = false;
  bool _savingPass = false;

  @override
  void initState() {
    super.initState();
    final u = widget.appState.user;
    _nameCtrl = TextEditingController(text: u?.name ?? '');
    _deptCtrl = TextEditingController(text: u?.department ?? '');
    _yearCtrl = TextEditingController(text: u?.year ?? '');
    _emailCtrl = TextEditingController(text: u?.email ?? '');
    _phoneCtrl = TextEditingController(text: u?.phone ?? '');
    _notifyUpdates = u?.notifyOrderUpdates ?? true;
    _notifyReady = u?.notifyReadyAlert ?? true;
    _notifyPromos = u?.notifyPromos ?? false;
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _deptCtrl.dispose();
    _yearCtrl.dispose();
    _emailCtrl.dispose();
    _phoneCtrl.dispose();
    _curPassCtrl.dispose();
    _newPassCtrl.dispose();
    super.dispose();
  }

  Future<void> _saveProfile() async {
    setState(() => _savingProfile = true);
    try {
      final updated = await widget.appState.repo.updateMyProfile({
        'name': _nameCtrl.text.trim(),
        'department': _deptCtrl.text.trim(),
        'year': _yearCtrl.text.trim(),
        'email': _emailCtrl.text.trim(),
        'phone': _phoneCtrl.text.trim(),
        'notify_order_updates': _notifyUpdates,
        'notify_ready_alert': _notifyReady,
        'notify_promos': _notifyPromos,
      });
      widget.appState.updateUser(updated);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Profile & preferences saved!')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _savingProfile = false);
    }
  }

  Future<void> _changePassword() async {
    if (_newPassCtrl.text.length < 6) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('New password must be at least 6 chars.')),
      );
      return;
    }
    setState(() => _savingPass = true);
    try {
      await widget.appState.repo
          .changePassword(_curPassCtrl.text, _newPassCtrl.text);
      _curPassCtrl.clear();
      _newPassCtrl.clear();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Password changed successfully!')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _savingPass = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.appState.user;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Identity Card
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: CampusTheme.espresso,
            borderRadius: BorderRadius.circular(20),
          ),
          child: Row(
            children: [
              CircleAvatar(
                radius: 28,
                backgroundColor: CampusTheme.ember,
                child: Text(
                  (user?.name.isNotEmpty ?? false)
                      ? user!.name[0].toUpperCase()
                      : 'S',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      user?.name ?? '',
                      style: const TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.w800,
                        fontSize: 17,
                      ),
                    ),
                    Text(
                      '${user?.registerNumber ?? ''} • ${user?.department ?? ''}',
                      style: const TextStyle(
                        color: Color(0xFFFDE9DC),
                        fontSize: 12,
                      ),
                    ),
                    Text(
                      '${user?.year ?? ''} • ${user?.email ?? ''}',
                      style: const TextStyle(
                        color: Color(0xFFD6B9A6),
                        fontSize: 11,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // Edit Profile & Notifications
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'Account Details & Preferences',
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _nameCtrl,
                  decoration: const InputDecoration(labelText: 'Full Name'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _deptCtrl,
                  decoration: const InputDecoration(labelText: 'Department'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _yearCtrl,
                  decoration: const InputDecoration(labelText: 'Year of Study'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _emailCtrl,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(labelText: 'Email Address'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _phoneCtrl,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(labelText: 'Phone Number'),
                ),
                const SizedBox(height: 12),
                SwitchListTile(
                  value: _notifyUpdates,
                  onChanged: (v) => setState(() => _notifyUpdates = v),
                  title: const Text('Order Status Updates',
                      style: TextStyle(fontSize: 13)),
                  contentPadding: EdgeInsets.zero,
                ),
                SwitchListTile(
                  value: _notifyReady,
                  onChanged: (v) => setState(() => _notifyReady = v),
                  title: const Text('Ready for Pickup Alerts',
                      style: TextStyle(fontSize: 13)),
                  contentPadding: EdgeInsets.zero,
                ),
                SwitchListTile(
                  value: _notifyPromos,
                  onChanged: (v) => setState(() => _notifyPromos = v),
                  title: const Text('Canteen Specials & Combos',
                      style: TextStyle(fontSize: 13)),
                  contentPadding: EdgeInsets.zero,
                ),
                const SizedBox(height: 8),
                ElevatedButton(
                  onPressed: _savingProfile ? null : _saveProfile,
                  child: Text(_savingProfile ? 'Saving...' : 'Save Profile'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),

        // Change Password
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'Change Password',
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _curPassCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(labelText: 'Current Password'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _newPassCtrl,
                  obscureText: true,
                  decoration:
                      const InputDecoration(labelText: 'New Password (min 6)'),
                ),
                const SizedBox(height: 12),
                ElevatedButton(
                  onPressed: _savingPass ? null : _changePassword,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: CampusTheme.espresso,
                  ),
                  child:
                      Text(_savingPass ? 'Updating...' : 'Update Password'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),

        OutlinedButton.icon(
          onPressed: widget.appState.logout,
          icon: const Icon(Icons.logout, color: Colors.redAccent),
          label: const Text(
            'Logout',
            style: TextStyle(color: Colors.redAccent, fontWeight: FontWeight.w700),
          ),
        ),
      ],
    );
  }
}
