class CurrentAccount {
  const CurrentAccount({
    required this.status,
    required this.createdAt,
    required this.membershipCode,
  });

  final String status;
  final DateTime createdAt;
  final String membershipCode;

  factory CurrentAccount.fromJson(Map<String, dynamic> json) {
    final data = json['data'];
    if (data is! Map<String, dynamic>) {
      throw const FormatException('Invalid account response.');
    }

    final account = data['account'];
    if (account is! Map<String, dynamic>) {
      throw const FormatException('Account data is missing.');
    }

    final status = account['status'];
    final createdAt = account['created_at'];
    final membershipCode = data['membership_code'];

    if (status is! String ||
        createdAt is! String ||
        membershipCode is! String) {
      throw const FormatException('Account fields are invalid.');
    }

    final codePattern = RegExp(r'^MRG-(?:[0-9]{4}-[0-9]{4}|PRO-0000)$');
    if (!codePattern.hasMatch(membershipCode)) {
      throw const FormatException('Membership code format is invalid.');
    }

    return CurrentAccount(
      status: status,
      createdAt: DateTime.parse(createdAt).toUtc(),
      membershipCode: membershipCode,
    );
  }
}


class CurrentProfile {
  const CurrentProfile({
    required this.displayName,
    required this.countryCode,
    required this.cityName,
    required this.profileStatus,
    required this.visibility,
    required this.updatedAt,
  });

  final String? displayName;
  final String? countryCode;
  final String? cityName;
  final String profileStatus;
  final String visibility;
  final DateTime updatedAt;

  factory CurrentProfile.fromJson(Map<String, dynamic> json) {
    final data = json['data'];
    if (data is! Map<String, dynamic>) {
      throw const FormatException('Invalid profile response.');
    }
    final profile = data['profile'];
    if (profile is! Map<String, dynamic>) {
      throw const FormatException('Profile data is missing.');
    }
    final profileStatus = profile['profile_status'];
    final visibility = profile['visibility'];
    final updatedAt = profile['updated_at'];
    final displayName = profile['display_name'];
    final countryCode = profile['country_code'];
    final cityName = profile['city_name'];
    if (profileStatus is! String ||
        visibility is! String ||
        updatedAt is! String ||
        (displayName != null && displayName is! String) ||
        (countryCode != null && countryCode is! String) ||
        (cityName != null && cityName is! String) ||
        !const ['private', 'members', 'approved_connections'].contains(visibility)) {
      throw const FormatException('Profile fields are invalid.');
    }
    return CurrentProfile(
      displayName: displayName as String?,
      countryCode: countryCode as String?,
      cityName: cityName as String?,
      profileStatus: profileStatus,
      visibility: visibility,
      updatedAt: DateTime.parse(updatedAt).toUtc(),
    );
  }
}
