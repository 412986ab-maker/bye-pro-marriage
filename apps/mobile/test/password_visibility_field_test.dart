import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:marriage_mobile/features/auth/presentation/password_visibility_field.dart';

void main() {
  testWidgets('password visibility can be toggled without changing the value', (
    tester,
  ) async {
    final controller = TextEditingController(text: 'correct-horse-battery');

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Directionality(
            textDirection: TextDirection.rtl,
            child: Padding(
            padding: const EdgeInsets.all(24),
            child: PasswordVisibilityField(
              controller: controller,
              autofillHints: const [AutofillHints.password],
              validator: (_) => null,
            ),
          ),
          ),
        ),
      ),
    );

    EditableText field() => tester.widget<EditableText>(
          find.byType(EditableText),
        );

    final passwordInput = tester.widget<TextFormField>(find.byType(TextFormField));
    expect(passwordInput.textDirection, TextDirection.ltr);
    expect(passwordInput.textAlign, TextAlign.left);
    expect(passwordInput.decoration.prefixIcon, isA<IconButton>());
    expect(passwordInput.decoration.suffixIcon, isNull);
    expect(field().obscureText, isTrue);
    expect(controller.text, 'correct-horse-battery');

    await tester.tap(find.byTooltip('إظهار كلمة المرور'));
    await tester.pumpAndSettle();

    expect(field().obscureText, isFalse);
    expect(controller.text, 'correct-horse-battery');

    await tester.tap(find.byTooltip('إخفاء كلمة المرور'));
    await tester.pumpAndSettle();

    expect(field().obscureText, isTrue);
  });
}
