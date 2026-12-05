import 'dart:convert';
import 'dart:io';

import 'package:supabase_flutter/supabase_flutter.dart';

import '../config/app_config.dart';
import 'current_account.dart';

class AccountApi {
  const AccountApi();

  Future<CurrentAccount> getCurrentAccount() async {
    final json = await _requestJson(path: '/me', method: 'GET');
    return CurrentAccount.fromJson(json);
  }

  Future<CurrentProfile> getCurrentProfile() async {
    final json = await _requestJson(path: '/me/profile', method: 'GET');
    return CurrentProfile.fromJson(json);
  }

  Future<CurrentProfile> updateCurrentProfile({
    required String? displayName,
    required String? countryCode,
    required String? cityName,
    required String visibility,
  }) async {
    final json = await _requestJson(
      path: '/me/profile',
      method: 'PUT',
      body: {
        'display_name': displayName,
        'country_code': countryCode,
        'city_name': cityName,
        'visibility': visibility,
      },
    );
    return CurrentProfile.fromJson(json);
  }

  Future<Map<String, dynamic>> _requestJson({
    required String path,
    required String method,
    Map<String, Object?>? body,
  }) async {
    final session = Supabase.instance.client.auth.currentSession;
    if (session == null) {
      throw const AccountApiException('انتهت جلسة الدخول. سجّل الدخول مجدداً.');
    }

    final client = HttpClient();
    try {
      final baseUrl = AppConfig.supabaseUrl.replaceFirst(RegExp(r'/+, '');
      final uri = Uri.parse(baseUrl + '/functions/v1/api-v1' + path);
      final request = await client.openUrl(method, uri).timeout(
        const Duration(seconds: 15),
      );

      request.headers.set('apikey', AppConfig.supabasePublishableKey);
      request.headers.set(
        HttpHeaders.authorizationHeader,
        'Bearer ' + session.accessToken,
      );
      request.headers.set(HttpHeaders.acceptHeader, 'application/json');

      if (body != null) {
        request.headers.contentType = ContentType.json;
        request.write(jsonEncode(body));
      }

      final response = await request.close().timeout(
        const Duration(seconds: 20),
      );
      final responseBody = await response.transform(utf8.decoder).join();

      if (response.statusCode == 401) {
        throw const AccountApiException(
          'انتهت جلسة الدخول. سجّل الدخول مجدداً.',
        );
      }
      if (response.statusCode == 400) {
        throw const AccountApiException(
          'راجع الاسم ورمز الدولة والمدينة قبل الحفظ.',
        );
      }
      if (response.statusCode != 200) {
        throw const AccountApiException(
          'تعذر تحميل أو حفظ بيانات الحساب حالياً.',
        );
      }

      final decoded = jsonDecode(responseBody);
      if (decoded is! Map<String, dynamic>) {
        throw const FormatException('Invalid API response.');
      }
      return decoded;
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
), '');
      final uri = Uri.parse(baseUrl + '/functions/v1/api-v1' + path);
      final request = await client.openUrl(method, uri).timeout(
        const Duration(seconds: 15),
      );

      request.headers.set('apikey', AppConfig.supabasePublishableKey);
      request.headers.set(
        HttpHeaders.authorizationHeader,
        'Bearer ' + session.accessToken,
      );
      request.headers.set(HttpHeaders.acceptHeader, 'application/json');

      if (body != null) {
        request.headers.contentType = ContentType.json;
        request.write(jsonEncode(body));
      }

      final response = await request.close().timeout(
        const Duration(seconds: 20),
      );
      final responseBody = await response.transform(utf8.decoder).join();

      if (response.statusCode == 401) {
        throw const AccountApiException(
          'انتهت جلسة الدخول. سجّل الدخول مجدداً.',
        );
      }
      if (response.statusCode == 400) {
        throw const AccountApiException(
          'راجع الاسم ورمز الدولة والمدينة قبل الحفظ.',
        );
      }
      if (response.statusCode != 200) {
        throw const AccountApiException(
          'تعذر تحميل أو حفظ بيانات الحساب حالياً.',
        );
      }

      final decoded = jsonDecode(responseBody);
      if (decoded is! Map<String, dynamic>) {
        throw const FormatException('Invalid API response.');
      }
      return decoded;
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
