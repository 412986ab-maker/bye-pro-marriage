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
    if (status is! String || createdAt is! String || membershipCode is! String) {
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
    required this.profileStatus,
    required this.updatedAt,
  });

  final String? displayName;
  final String profileStatus;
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
    final updatedAt = profile['updated_at'];
    final displayName = profile['display_name'];
    if (profileStatus is! String ||
        updatedAt is! String ||
        (displayName != null && displayName is! String)) {
      throw const FormatException('Profile fields are invalid.');
    }
    return CurrentProfile(
      displayName: displayName as String?,
      profileStatus: profileStatus,
      updatedAt: DateTime.parse(updatedAt).toUtc(),
    );
  }
}


class BlockedMember {
  const BlockedMember({
    required this.targetMembershipCode,
    required this.blockedAt,
  });

  final String targetMembershipCode;
  final DateTime blockedAt;

  factory BlockedMember.fromJson(Map<String, dynamic> json) {
    final targetMembershipCode = json['target_membership_code'];
    final blockedAt = json['blocked_at'];
    final memberCodePattern = RegExp(
      r'^MRG-(?:[0-9]{4}-[0-9]{4}|PRO-0000)
      throw const FormatException('Invalid member block entry.');
    }
    return BlockedMember(
      targetMembershipCode: targetMembershipCode.toUpperCase(),
      blockedAt: DateTime.parse(blockedAt).toUtc(),
    );
  }
}
,
      caseSensitive: false,
    );
    if (targetMembershipCode is! String ||
        !memberCodePattern.hasMatch(targetMembershipCode) ||
        blockedAt is! String) {
      throw const FormatException('Invalid member block entry.');
    }
    return BlockedMember(
      targetAccountId: targetAccountId,
      blockedAt: DateTime.parse(blockedAt).toUtc(),
    );
  }
}
