import 'package:flutter_test/flutter_test.dart';
import 'package:marriage_mobile/core/catalogues/arab_countries.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('loads 22 unique Arab League nationality options with ISO alpha-2 codes', () async {
    final countries = await ArabCountry.load();
    final codes = countries.map((country) => country.code).toSet();

    expect(countries, hasLength(22));
    expect(codes, hasLength(22));
    expect(codes, contains('LY'));
    expect(codes, contains('PS'));
    expect(codes, contains('KM'));
  });
}
