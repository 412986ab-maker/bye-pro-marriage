import 'package:material_ui/material_ui.dart';

import '../core/theme/app_theme.dart';
import '../features/auth/presentation/auth_gate.dart';
import '../features/landing/presentation/landing_screen.dart';

class MarriageApp extends StatelessWidget {
  const MarriageApp({
    super.key,
    this.supabaseConfigured = false,
  });

  final bool supabaseConfigured;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'منصة الزواج الجاد',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      themeMode: ThemeMode.system,
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      home: supabaseConfigured ? const AuthGate() : const LandingScreen(),
    );
  }
}
