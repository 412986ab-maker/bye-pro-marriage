import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:marriage_mobile/app/marriage_app.dart';

void main() {
  testWidgets('Arabic landing screen shows the trust-first introduction', (
    tester,
  ) async {
    await tester.pumpWidget(const ProviderScope(child: MarriageApp()));

    expect(find.text('منصة الزواج'), findsOneWidget);
    expect(find.text('هوية واضحة'), findsOneWidget);
    expect(find.text('خصوصية افتراضية'), findsOneWidget);
    expect(find.text('موافقة متبادلة'), findsOneWidget);
  });
}
