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

  test('parses the private own-profile projection', () {
    final profile = CurrentProfile.fromJson({
      'data': {
        'profile': {
          'display_name': 'عضو تجريبي',
          'profile_status': 'draft',
          'updated_at': '2026-12-05T10:00:00Z',
        },
      },
    });

    expect(profile.displayName, 'عضو تجريبي');
    expect(profile.profileStatus, 'draft');
    expect(profile.updatedAt.isUtc, isTrue);
  });

  test('accepts a nullable display name and ignores legacy response fields', () {
    final profile = CurrentProfile.fromJson({
      'data': {
        'profile': {
          'display_name': null,
          'profile_status': 'draft',
          'updated_at': '2026-12-05T10:00:00Z',
          'country_code': 'LY',
          'city_name': 'Tripoli',
          'visibility': 'members',
        },
      },
    });
    expect(profile.displayName, isNull);
    expect(profile.profileStatus, 'draft');
  });

  test('parses an owner-scoped member block entry', () {
    final block = BlockedMember.fromJson({
      'target_account_id': '10000000-0000-4000-8000-000000000001',
      'blocked_at': '2026-12-06T10:00:00Z',
    });

    expect(block.targetAccountId, '10000000-0000-4000-8000-000000000001');
    expect(block.blockedAt.isUtc, isTrue);
  });

  test('rejects malformed member block entries', () {
    expect(
      () => BlockedMember.fromJson({
        'target_account_id': 'not-an-account',
        'blocked_at': '2026-12-06T10:00:00Z',
      }),
      throwsFormatException,
    );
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
