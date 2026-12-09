import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:marriage_mobile/features/profile/presentation/profile_editor.dart';

void main() {
  testWidgets('profile preview displays the current name as private', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: ProfileNamePreview(displayName: 'عضو ميثاق'),
        ),
      ),
    );

    expect(find.text('عضو ميثاق'), findsOneWidget);
    expect(find.text('معاينة خاصة داخل حسابك'), findsOneWidget);
    expect(find.text('خاصة'), findsOneWidget);
    expect(
      find.text('هذه معاينة لك وحدك، ولا تنشئ صفحة عامة أو إذناً بمشاركة بياناتك.'),
      findsOneWidget,
    );
  });

  testWidgets('profile preview provides a clear empty-name state', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: ProfileNamePreview(displayName: ''),
        ),
      ),
    );

    expect(find.text('اسمك المعروض سيظهر هنا'), findsOneWidget);
  });
}
