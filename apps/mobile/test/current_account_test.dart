import 'package:flutter_test/flutter_test.dart';

import 'package:marriage_mobile/core/network/current_account.dart';

void main() {
  test('parses an ordinary numeric member code and account status', () {
    final account = CurrentAccount.fromJson({
      'data': {
        'account': {
          'status': 'active',
          'created_at': '2026-12-05T10:00:00Z',
        },
        'membership_code': 'MRG-4827-1936',
      },
    });

    expect(account.status, 'active');
    expect(account.membershipCode, 'MRG-4827-1936');
    expect(account.createdAt.isUtc, isTrue);
  });

  test('accepts the reserved platform-owner code', () {
    final account = CurrentAccount.fromJson({
      'data': {
        'account': {
          'status': 'active',
          'created_at': '2026-12-05T10:00:00Z',
        },
        'membership_code': 'MRG-PRO-0000',
      },
    });

    expect(account.membershipCode, 'MRG-PRO-0000');
  });

  test('rejects malformed member codes', () {
    expect(
      () => CurrentAccount.fromJson({
        'data': {
          'account': {
            'status': 'active',
            'created_at': '2026-12-05T10:00:00Z',
          },
          'membership_code': 'MRG-ABCD-1234',
        },
      }),
      throwsFormatException,
    );
  });
}
