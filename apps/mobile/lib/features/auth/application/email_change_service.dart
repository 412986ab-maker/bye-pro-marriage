import 'package:supabase_flutter/supabase_flutter.dart';

class EmailChangeService {
  const EmailChangeService();

  static String? validateEmail(String? value) {
    final email = value?.trim() ?? '';
    if (email.isEmpty || email.length > 254) {
      return 'أدخل بريداً إلكترونياً صالحاً.';
    }
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) {
      return 'أدخل بريداً إلكترونياً صالحاً.';
    }
    return null;
  }

  Future<void> requestEmailChange(
    String email, {
    required String redirectTo,
  }) async {
    final validation = validateEmail(email);
    if (validation != null) {
      throw const FormatException('invalid_email_address');
    }

    await Supabase.instance.client.auth.updateUser(
      UserAttributes(email: email.trim()),
      emailRedirectTo: redirectTo,
    );
  }
}
