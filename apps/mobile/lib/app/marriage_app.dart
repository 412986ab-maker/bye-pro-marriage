import 'package:material_ui/material_ui.dart';

import '../core/theme/app_theme.dart';
import '../features/landing/presentation/landing_screen.dart';

class MarriageApp extends StatelessWidget {
  const MarriageApp({super.key});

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
      home: const LandingScreen(),
    );
  }
}
