import 'package:flutter/material.dart';
import '../../core/app_state.dart';
import '../../core/theme.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, required this.appState});

  final AppState appState;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _regController = TextEditingController();
  final _passController = TextEditingController();
  bool _obscurePassword = true;
  bool _submitting = false;
  String? _error;

  @override
  void dispose() {
    _regController.dispose();
    _passController.dispose();
    super.dispose();
  }

  Future<void> _submitLogin() async {
    final reg = _regController.text.trim();
    final pass = _passController.text;
    if (reg.isEmpty || pass.isEmpty) {
      setState(() => _error = 'Enter both college register number and password.');
      return;
    }
    setState(() {
      _error = null;
      _submitting = true;
    });
    try {
      await widget.appState.login(reg, pass);
    } catch (e) {
      if (mounted) {
        setState(() => _error = e.toString());
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  void _quickFill(String reg, String pass) {
    setState(() {
      _regController.text = reg;
      _passController.text = pass;
      _error = null;
    });
  }

  Future<void> _openForgotPasswordDialog() async {
    final regCtrl = TextEditingController(text: _regController.text.trim());
    final emailCtrl = TextEditingController();
    final newPassCtrl = TextEditingController();
    final confirmCtrl = TextEditingController();
    String? resetToken;
    String? dialogError;
    bool busy = false;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => AlertDialog(
          backgroundColor: CampusTheme.cardBg,
          title: Text(
            resetToken == null ? 'Reset Password' : 'Create New Password',
            style: const TextStyle(fontWeight: FontWeight.w800),
          ),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (dialogError != null)
                  Container(
                    width: double.infinity,
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF2F2),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      dialogError!,
                      style: const TextStyle(fontSize: 12, color: Color(0xFF991B1B)),
                    ),
                  ),
                if (resetToken == null) ...[
                  TextField(
                    controller: regCtrl,
                    decoration: const InputDecoration(
                      labelText: 'College Register Number / Admin ID',
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: emailCtrl,
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(
                      labelText: 'Registered Email Address',
                    ),
                  ),
                ] else ...[
                  TextField(
                    controller: newPassCtrl,
                    obscureText: true,
                    decoration: const InputDecoration(
                      labelText: 'New Password (min 6 chars)',
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: confirmCtrl,
                    obscureText: true,
                    decoration: const InputDecoration(
                      labelText: 'Confirm New Password',
                    ),
                  ),
                ],
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: busy ? null : () => Navigator.of(ctx).pop(),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: busy
                  ? null
                  : () async {
                      setModalState(() {
                        busy = true;
                        dialogError = null;
                      });
                      try {
                        if (resetToken == null) {
                          final tok = await widget.appState.repo
                              .requestPasswordReset(
                            regCtrl.text,
                            emailCtrl.text,
                          );
                          setModalState(() => resetToken = tok);
                        } else {
                          if (newPassCtrl.text.length < 6) {
                            throw Exception('Password must be at least 6 chars.');
                          }
                          if (newPassCtrl.text != confirmCtrl.text) {
                            throw Exception('Passwords do not match.');
                          }
                          await widget.appState.repo.resetPassword(
                            resetToken!,
                            newPassCtrl.text,
                          );
                          if (ctx.mounted) Navigator.of(ctx).pop();
                          if (mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text('Password reset! Please log in.'),
                              ),
                            );
                          }
                        }
                      } catch (e) {
                        setModalState(() => dialogError = e.toString());
                      } finally {
                        setModalState(() => busy = false);
                      }
                    },
              child: Text(
                busy
                    ? 'Please wait...'
                    : resetToken == null
                        ? 'Verify Identity'
                        : 'Update Password',
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _openServerSettingsDialog() async {
    final urlCtrl = TextEditingController(text: widget.appState.repo.api.baseUrl);
    String? statusMsg;
    bool testing = false;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => AlertDialog(
          backgroundColor: CampusTheme.cardBg,
          title: const Text(
            'Backend Server URL',
            style: TextStyle(fontWeight: FontWeight.w800),
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(
                controller: urlCtrl,
                keyboardType: TextInputType.url,
                decoration: const InputDecoration(
                  labelText: 'CampusBite API URL',
                  hintText: 'http://10.0.2.2:8000',
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                '• Android Emulator: http://10.0.2.2:8000\n'
                '• Phone on Wi-Fi: http://<PC-IP>:8000',
                style: TextStyle(fontSize: 11, color: CampusTheme.cocoa),
              ),
              if (statusMsg != null) ...[
                const SizedBox(height: 10),
                Text(
                  statusMsg!,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: statusMsg!.startsWith('Connected')
                        ? const Color(0xFF047857)
                        : const Color(0xFFB91C1C),
                  ),
                ),
              ],
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('Close'),
            ),
            ElevatedButton(
              onPressed: testing
                  ? null
                  : () async {
                      setModalState(() {
                        testing = true;
                        statusMsg = 'Checking...';
                      });
                      widget.appState.repo.api.setBaseUrl(urlCtrl.text);
                      try {
                        await widget.appState.repo.checkHealth();
                        setModalState(
                          () => statusMsg = 'Connected to CampusBite API!',
                        );
                      } catch (e) {
                        setModalState(() => statusMsg = e.toString());
                      } finally {
                        setModalState(() => testing = false);
                      }
                    },
              child: const Text('Save & Test'),
            ),
          ],
        ),
      ),
    );
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: CampusTheme.cream,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 460),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Brand Hero Card
                  Container(
                    padding: const EdgeInsets.all(22),
                    decoration: BoxDecoration(
                      color: CampusTheme.espresso,
                      borderRadius: BorderRadius.circular(24),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Container(
                              width: 44,
                              height: 44,
                              decoration: BoxDecoration(
                                color: CampusTheme.ember,
                                borderRadius: BorderRadius.circular(14),
                              ),
                              child: const Icon(
                                Icons.restaurant_menu,
                                color: Colors.white,
                              ),
                            ),
                            const SizedBox(width: 12),
                            const Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'CampusBite',
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontSize: 20,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                Text(
                                  'College Canteen Pre-Order App',
                                  style: TextStyle(
                                    color: Color(0xFFFDE9DC),
                                    fontSize: 12,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),
                        const Text(
                          'Order fresh campus meals & skip the counter queue.',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.w700,
                            height: 1.25,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),

                  // Login Card
                  Container(
                    padding: const EdgeInsets.all(22),
                    decoration: BoxDecoration(
                      color: CampusTheme.cardBg,
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(color: CampusTheme.border),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Text(
                          'Sign In',
                          style: TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 4),
                        const Text(
                          'Use your College Register Number or Admin ID',
                          style: TextStyle(fontSize: 13, color: CampusTheme.cocoa),
                        ),
                        const SizedBox(height: 18),

                        if (_error != null)
                          Container(
                            margin: const EdgeInsets.only(bottom: 14),
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFEF2F2),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: const Color(0xFFFECACA)),
                            ),
                            child: Text(
                              _error!,
                              style: const TextStyle(
                                color: Color(0xFF991B1B),
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),

                        TextField(
                          controller: _regController,
                          textInputAction: TextInputAction.next,
                          autocorrect: false,
                          decoration: const InputDecoration(
                            labelText: 'College Register Number',
                            hintText: 'e.g. 22CS101 or ADMIN001',
                            prefixIcon: Icon(Icons.badge_outlined),
                          ),
                        ),
                        const SizedBox(height: 14),

                        TextField(
                          controller: _passController,
                          obscureText: _obscurePassword,
                          textInputAction: TextInputAction.done,
                          onSubmitted: (_) => _submitLogin(),
                          decoration: InputDecoration(
                            labelText: 'Password',
                            prefixIcon: const Icon(Icons.lock_outline),
                            suffixIcon: IconButton(
                              tooltip:
                                  _obscurePassword ? 'Show password' : 'Hide password',
                              onPressed: () => setState(
                                () => _obscurePassword = !_obscurePassword,
                              ),
                              icon: Icon(
                                _obscurePassword
                                    ? Icons.visibility_outlined
                                    : Icons.visibility_off_outlined,
                              ),
                            ),
                          ),
                        ),

                        Align(
                          alignment: Alignment.centerRight,
                          child: TextButton(
                            onPressed: _openForgotPasswordDialog,
                            child: const Text(
                              'Forgot Password?',
                              style: TextStyle(fontWeight: FontWeight.w700),
                            ),
                          ),
                        ),

                        ElevatedButton(
                          onPressed: _submitting ? null : _submitLogin,
                          child: _submitting
                              ? const SizedBox(
                                  width: 20,
                                  height: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2.5,
                                    color: Colors.white,
                                  ),
                                )
                              : const Text('Login to Dashboard'),
                        ),

                        const Divider(height: 28),
                        const Text(
                          'QUICK DEMO FILL',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.8,
                            color: CampusTheme.cocoa,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Expanded(
                              child: OutlinedButton(
                                onPressed: () =>
                                    _quickFill('22CS101', 'Student@123'),
                                child: const Text('Student\n22CS101',
                                    textAlign: TextAlign.center,
                                    style: TextStyle(fontSize: 12)),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: OutlinedButton(
                                onPressed: () =>
                                    _quickFill('ADMIN001', 'Admin@123'),
                                child: const Text('Admin\nADMIN001',
                                    textAlign: TextAlign.center,
                                    style: TextStyle(fontSize: 12)),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        InkWell(
                          onTap: _openServerSettingsDialog,
                          borderRadius: BorderRadius.circular(10),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(vertical: 6),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Expanded(
                                  child: Text(
                                    'Server: ${widget.appState.repo.api.baseUrl}',
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 11,
                                      fontFamily: 'monospace',
                                      color: CampusTheme.cocoa,
                                    ),
                                  ),
                                ),
                                const Text(
                                  'Configure',
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w700,
                                    color: CampusTheme.ember,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
