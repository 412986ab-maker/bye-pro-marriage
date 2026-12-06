import 'dart:convert';

import 'package:flutter/services.dart';

class ArabCountry {
  const ArabCountry({
    required this.code,
    required this.nameAr,
    required this.nameEn,
  });

  final String code;
  final String nameAr;
  final String nameEn;

  factory ArabCountry.fromJson(Object? value) {
    if (value is! Map<String, dynamic>) {
      throw const FormatException('Invalid country catalogue entry.');
    }
    final code = value['code'];
    final nameAr = value['name_ar'];
    final nameEn = value['name_en'];
    if (code is! String ||
        !RegExp(r'^[A-Z]{2}$').hasMatch(code) ||
        nameAr is! String ||
        nameAr.isEmpty ||
        nameEn is! String ||
        nameEn.isEmpty) {
      throw const FormatException('Invalid country catalogue fields.');
    }
    return ArabCountry(code: code, nameAr: nameAr, nameEn: nameEn);
  }

  static Future<List<ArabCountry>> load() async {
    final source = await rootBundle.loadString('assets/catalogues/arab_countries.json');
    final decoded = jsonDecode(source);
    if (decoded is! List) {
      throw const FormatException('Invalid nationality catalogue.');
    }
    final countries = decoded.map(ArabCountry.fromJson).toList(growable: false);
    final codes = countries.map((country) => country.code).toSet();
    if (countries.length != 22 || codes.length != countries.length) {
      throw const FormatException('Nationality catalogue must contain 22 unique entries.');
    }
    return countries;
  }
}
