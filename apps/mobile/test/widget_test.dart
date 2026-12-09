import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import 'package:marriage_mobile/app/marriage_app.dart';
import 'package:marriage_mobile/features/auth/presentation/auth_screen.dart';

void main() {
  testWidgets('Arabic landing screen shows the ميثاق identity and trust principles', (
    tester,
  ) async {
    await tester.pumpWidget(const ProviderScope(child: MarriageApp()));

    expect(find.text('ميثاق للزواج'), findsOneWidget);
    expect(find.text('مساحة عربية للزواج الجاد'), findsOneWidget);
    expect(find.text('الوضوح من البداية'), findsOneWidget);
    expect(find.text('خصوصية بقرارك'), findsOneWidget);
    expect(find.text('قبول متبادل'), findsOneWidget);
    expect(find.textContaining('وَمِنْ آيَاتِهِ'), findsOneWidget);
    expect(find.text('إجابات واضحة'), findsOneWidget);
  });

  testWidgets('password recovery mode switches without a network request', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(home: AuthScreen()),
    );

    expect(find.text('تسجيل الدخول'), findsWidgets);
    expect(find.text('نسيت كلمة المرور؟'), findsOneWidget);

    await tester.ensureVisible(find.text('نسيت كلمة المرور؟'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('نسيت كلمة المرور؟'));
    await tester.pumpAndSettle();

    expect(find.text('استعادة كلمة المرور'), findsOneWidget);
    expect(find.text('إرسال رابط الاستعادة'), findsOneWidget);
    expect(find.byType(TextFormField), findsOneWidget);
  });
}
