import 'package:flutter_test/flutter_test.dart';

import 'package:marriage_mobile/features/auth/application/email_change_service.dart';

void main() {
  group('EmailChangeService.validateEmail', () {
    test('accepts a normal email address', () {
      expect(EmailChangeService.validateEmail('member@example.com'), isNull);
    });

    test('trims surrounding whitespace before validation', () {
      expect(EmailChangeService.validateEmail('  member@example.com  '), isNull);
    });

    test('rejects an empty address', () {
      expect(
        EmailChangeService.validateEmail('   '),
        'أدخل بريداً إلكترونياً صالحاً.',
      );
    });

    test('rejects addresses without a domain suffix', () {
      expect(
        EmailChangeService.validateEmail('member@example'),
        'أدخل بريداً إلكترونياً صالحاً.',
      );
    });

    test('rejects whitespace and multiple at-signs', () {
      expect(
        EmailChangeService.validateEmail('member name@example.com'),
        'أدخل بريداً إلكترونياً صالحاً.',
      );
      expect(
        EmailChangeService.validateEmail('member@@example.com'),
        'أدخل بريداً إلكترونياً صالحاً.',
      );
    });

    test('rejects addresses longer than the email limit', () {
      final localPart = 'a' * 245;
      expect(
        EmailChangeService.validateEmail('$localPart@example.com'),
        'أدخل بريداً إلكترونياً صالحاً.',
      );
    });
  });
  group('EmailChangeService.validateNonce', () {
    test('accepts a non-empty reauthentication code', () {
      expect(EmailChangeService.validateNonce('123456'), isNull);
    });

    test('rejects an empty or whitespace-only code', () {
      expect(
        EmailChangeService.validateNonce('   '),
        'أدخل رمز التحقق المرسل إلى بريدك الحالي.',
      );
    });

    test('rejects an excessively long code', () {
      expect(
        EmailChangeService.validateNonce('1' * 129),
        'أدخل رمز التحقق المرسل إلى بريدك الحالي.',
      );
    });
  });
}
