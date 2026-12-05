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

  test('parses the owner private profile projection', () {
    final profile = CurrentProfile.fromJson({
      'data': {
        'profile': {
          'display_name': 'عضو تجريبي',
          'country_code': 'LY',
          'city_name': 'طرابلس',
          'profile_status': 'draft',
          'visibility': 'private',
          'updated_at': '2026-12-05T10:00:00Z',
        },
      },
    });

    expect(profile.displayName, 'عضو تجريبي');
    expect(profile.countryCode, 'LY');
    expect(profile.cityName, 'طرابلس');
    expect(profile.profileStatus, 'draft');
    expect(profile.visibility, 'private');
    expect(profile.updatedAt.isUtc, isTrue);
  });

  test('accepts nullable profile fields but rejects unsupported visibility', () {
    final profile = CurrentProfile.fromJson({
      'data': {
        'profile': {
          'display_name': null,
          'country_code': null,
          'city_name': null,
          'profile_status': 'draft',
          'visibility': 'private',
          'updated_at': '2026-12-05T10:00:00Z',
        },
      },
    });
    expect(profile.displayName, isNull);

    expect(
      () => CurrentProfile.fromJson({
        'data': {
          'profile': {
            'display_name': null,
            'country_code': null,
            'city_name': null,
            'profile_status': 'draft',
            'visibility': 'public',
            'updated_at': '2026-12-05T10:00:00Z',
          },
        },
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
