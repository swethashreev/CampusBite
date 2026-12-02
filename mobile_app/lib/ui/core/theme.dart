import 'package:flutter/material.dart';

class CampusTheme {
  static const Color cream = Color(0xFFFDF7F0);
  static const Color cardBg = Color(0xFFFFFBF6);
  static const Color creamDark = Color(0xFFF5E9DA);
  static const Color border = Color(0xFFEEDFCC);
  static const Color espresso = Color(0xFF2A1810);
  static const Color espressoLight = Color(0xFF4A2E20);
  static const Color cocoa = Color(0xFF6B4C3B);
  static const Color ember = Color(0xFFE8601C);
  static const Color emberDark = Color(0xFFC84B0E);
  static const Color emberSoft = Color(0xFFFDE9DC);

  static ThemeData get light {
    final scheme = ColorScheme.fromSeed(
      seedColor: ember,
      primary: ember,
      onPrimary: Colors.white,
      secondary: espresso,
      onSecondary: cream,
      surface: cardBg,
      onSurface: espresso,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: cream,
      appBarTheme: const AppBarTheme(
        backgroundColor: espresso,
        foregroundColor: cream,
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardThemeData(
        color: cardBg,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: border),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: Color(0xFFDFC9B2)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: ember, width: 2),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: ember,
          foregroundColor: Colors.white,
          minimumSize: const Size(48, 48),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
          textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
        ),
      ),
    );
  }
}

String formatCurrency(num amount) {
  final d = amount.toDouble();
  if (d == d.roundToDouble()) {
    return '₹${d.toInt()}';
  }
  return '₹${d.toStringAsFixed(2)}';
}

String formatDateTime(String? iso) {
  if (iso == null || iso.isEmpty) return '';
  final normalized = iso.endsWith('Z') ? iso : '${iso}Z';
  final dt = DateTime.tryParse(normalized)?.toLocal();
  if (dt == null) return iso;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  final hour12 = dt.hour % 12 == 0 ? 12 : dt.hour % 12;
  final ampm = dt.hour >= 12 ? 'PM' : 'AM';
  final min = dt.minute.toString().padLeft(2, '0');
  return '${dt.day.toString().padLeft(2, '0')} ${months[dt.month - 1]} ${dt.year}, $hour12:$min $ampm';
}
