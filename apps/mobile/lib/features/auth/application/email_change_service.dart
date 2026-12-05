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

  static String? validateNonce(String? value) {
    final nonce = value?.trim() ?? '';
    if (nonce.isEmpty || nonce.length > 128) {
      return 'أدخل رمز التحقق المرسل إلى بريدك الحالي.';
    }
    return null;
  }

  Future<void> sendReauthenticationCode() async {
    await Supabase.instance.client.auth.reauthenticate();
  }

  Future<void> requestEmailChange(
    String email, {
    required String nonce,
    required String redirectTo,
  }) async {
    final emailValidation = validateEmail(email);
    if (emailValidation != null) {
      throw const FormatException('invalid_email_address');
    }
    final nonceValidation = validateNonce(nonce);
    if (nonceValidation != null) {
      throw const FormatException('invalid_reauthentication_nonce');
    }

    await Supabase.instance.client.auth.updateUser(
      UserAttributes(
        email: email.trim(),
        nonce: nonce.trim(),
      ),
      emailRedirectTo: redirectTo,
    );
  }
}
