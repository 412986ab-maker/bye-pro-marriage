import 'package:flutter_test/flutter_test.dart';

import 'package:marriage_mobile/features/profile/application/profile_input_policy.dart';

void main() {
  group('display name input policy', () {
    test('accepts a name within the API limit', () {
      expect(validateDisplayName('ميثاق'), isNull);
      expect(validateDisplayName('ا' * 100), isNull);
    });

    test('rejects a name longer than the API limit', () {
      expect(validateDisplayName('ا' * 101), 'الحد الأقصى 100 حرف.');
    });

    test('normalizes whitespace and maps an empty value to null', () {
      expect(normalizeDisplayName('  عضو ميثاق  '), 'عضو ميثاق');
      expect(normalizeDisplayName('   '), isNull);
      expect(normalizeDisplayName(null), isNull);
    });
  });
}
