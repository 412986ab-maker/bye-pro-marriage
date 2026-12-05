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
