import 'package:material_ui/material_ui.dart';

class PasswordVisibilityField extends StatefulWidget {
  const PasswordVisibilityField({
    super.key,
    required this.controller,
    required this.validator,
    required this.autofillHints,
    this.hintText,
  });

  final TextEditingController controller;
  final FormFieldValidator<String> validator;
  final Iterable<String>? autofillHints;
  final String? hintText;

  @override
  State<PasswordVisibilityField> createState() =>
      _PasswordVisibilityFieldState();
}

class _PasswordVisibilityFieldState extends State<PasswordVisibilityField> {
  bool _obscureText = true;

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      controller: widget.controller,
      textDirection: TextDirection.ltr,
      textAlign: TextAlign.left,
      obscureText: _obscureText,
      autofillHints: widget.autofillHints,
      validator: widget.validator,
      decoration: InputDecoration(
        hintText: widget.hintText,
        border: const OutlineInputBorder(),
        prefixIcon: IconButton(
          tooltip: _obscureText ? 'إظهار كلمة المرور' : 'إخفاء كلمة المرور',
          onPressed: () => setState(() => _obscureText = !_obscureText),
          icon: Icon(
            _obscureText ? Icons.visibility_outlined : Icons.visibility_off_outlined,
          ),
        ),
      ),
    );
  }
}
