import 'package:flutter/material.dart';
import 'ui/core/app_state.dart';
import 'ui/core/theme.dart';
import 'ui/features/admin/admin_shell.dart';
import 'ui/features/auth/login_screen.dart';
import 'ui/features/student/student_shell.dart';

void main() {
  runApp(const CampusBiteApp());
}

class CampusBiteApp extends StatefulWidget {
  const CampusBiteApp({super.key, this.appState});

  final AppState? appState;

  @override
  State<CampusBiteApp> createState() => _CampusBiteAppState();
}

class _CampusBiteAppState extends State<CampusBiteApp> {
  late final AppState _appState;

  @override
  void initState() {
    super.initState();
    _appState = widget.appState ?? AppState();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'CampusBite',
      debugShowCheckedModeBanner: false,
      theme: CampusTheme.light,
      home: ListenableBuilder(
        listenable: _appState,
        builder: (context, _) {
          final user = _appState.user;
          if (user == null) {
            return LoginScreen(appState: _appState);
          }
          if (user.role == 'admin') {
            return AdminShell(appState: _appState);
          }
          return StudentShell(appState: _appState);
        },
      ),
    );
  }
}
