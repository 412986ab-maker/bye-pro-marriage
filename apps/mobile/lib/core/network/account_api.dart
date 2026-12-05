import 'dart:convert';
import 'dart:io';

import 'package:supabase_flutter/supabase_flutter.dart';

import '../config/app_config.dart';
import 'current_account.dart';

class AccountApi {
  const AccountApi();

  Future<CurrentAccount> getCurrentAccount() async {
    final session = Supabase.instance.client.auth.currentSession;
    if (session == null) {
      throw const AccountApiException('انتهت جلسة الدخول. سجّل الدخول مجدداً.');
    }

    final client = HttpClient();
    try {
      final baseUrl = AppConfig.supabaseUrl.replaceFirst(RegExp(r'/+$'), '');
      final uri = Uri.parse('$baseUrl/functions/v1/api-v1/me');
      final request = await client.getUrl(uri).timeout(
        const Duration(seconds: 15),
      );

      request.headers.set('apikey', AppConfig.supabasePublishableKey);
      request.headers.set(
        HttpHeaders.authorizationHeader,
        'Bearer ${session.accessToken}',
      );
      request.headers.set(HttpHeaders.acceptHeader, 'application/json');

      final response = await request.close().timeout(
        const Duration(seconds: 20),
      );
      final body = await response.transform(utf8.decoder).join();

      if (response.statusCode == 401) {
        throw const AccountApiException(
          'انتهت جلسة الدخول. سجّل الدخول مجدداً.',
        );
      }
      if (response.statusCode != 200) {
        throw const AccountApiException(
          'تعذر تحميل بيانات الحساب. حاول مجدداً لاحقاً.',
        );
      }

      final decoded = jsonDecode(body);
      if (decoded is! Map<String, dynamic>) {
        throw const FormatException('Invalid API response.');
      }

      return CurrentAccount.fromJson(decoded);
    } on AccountApiException {
      rethrow;
    } on FormatException {
      throw const AccountApiException('وصلت استجابة غير صالحة من الخادم.');
    } on SocketException {
      throw const AccountApiException('تعذر الاتصال بالإنترنت أو بالخادم.');
    } on HttpException {
      throw const AccountApiException('حدث خطأ أثناء الاتصال بالخادم.');
    } catch (_) {
      throw const AccountApiException(
        'الخدمة غير متاحة حالياً. حاول مجدداً لاحقاً.',
      );
    } finally {
      client.close(force: true);
    }
  }
}

class AccountApiException implements Exception {
  const AccountApiException(this.message);

  final String message;

  @override
  String toString() => message;
}
