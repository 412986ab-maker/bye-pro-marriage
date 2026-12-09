import 'package:material_ui/material_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/theme/app_colors.dart';
import 'password_visibility_field.dart';

class ResetPasswordScreen extends StatefulWidget {
  const ResetPasswordScreen({super.key});

  @override
  State<ResetPasswordScreen> createState() => _ResetPasswordScreenState();
}

class _ResetPasswordScreenState extends State<ResetPasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  final _passwordController = TextEditingController();
  final _confirmationController = TextEditingController();

  bool _pending = false;
  String? _message;
  bool _messageIsError = false;

  @override
  void dispose() {
    _passwordController.dispose();
    _confirmationController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _pending = true;
      _message = null;
    });

    try {
      await Supabase.instance.client.auth.updateUser(
        UserAttributes(password: _passwordController.text),
      );

      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('تم تحديث كلمة المرور. سجّل الدخول بكلمتك الجديدة.'),
        ),
      );
      await Supabase.instance.client.auth.signOut();
    } on AuthException {
      if (!mounted) return;
      setState(() {
        _message = 'تعذر تغيير كلمة المرور. قد يكون رابط الاستعادة منتهياً أو مستخدماً.';
        _messageIsError = true;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _message = 'تعذر إتمام العملية حالياً. اطلب رابط استعادة جديداً.';
        _messageIsError = true;
      });
    } finally {
      if (mounted) setState(() => _pending = false);
    }
  }

  String? _validatePassword(String? value) {
    if ((value ?? '').length < 12) {
      return 'يجب ألا تقل كلمة المرور عن 12 حرفاً.';
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 520),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(23),
                    gradient: const LinearGradient(
                      begin: AlignmentDirectional.topStart,
                      end: AlignmentDirectional.bottomEnd,
                      colors: [AppColors.brand, AppColors.brandDeep],
                    ),
                    border: Border.all(color: AppColors.accent.withValues(alpha: 0.55)),
                  ),
                  child: const Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'ميثاق للزواج',
                        style: TextStyle(color: AppColors.surface, fontSize: 18, fontWeight: FontWeight.w900),
                      ),
                      SizedBox(height: 8),
                      Text(
                        'تأمين حسابك خطوة مهمة لحماية خصوصيتك.',
                        style: TextStyle(color: AppColors.surface, fontSize: 12, height: 1.8),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 28),
                Text(
                    'كلمة مرور جديدة',
                    style: Theme.of(context).textTheme.headlineMedium,
                  ),
                  const SizedBox(height: 10),
                  Text(
                    'اختر كلمة مرور قوية لا تقل عن 12 حرفاً. بعد الحفظ ستحتاج إلى تسجيل الدخول من جديد.',
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                  const SizedBox(height: 26),
                  Container(
                    padding: const EdgeInsets.all(22),
                    decoration: BoxDecoration(
                      color: AppColors.surface,
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(color: AppColors.border),
                    ),
                    child: Form(
                      key: _formKey,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text(
                            'كلمة المرور الجديدة',
                            style: TextStyle(
                              color: AppColors.ink,
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 8),
                          PasswordVisibilityField(
                            controller: _passwordController,
                            autofillHints: const [AutofillHints.newPassword],
                            validator: _validatePassword,
                          ),
                          const SizedBox(height: 18),
                          const Text(
                            'تأكيد كلمة المرور',
                            style: TextStyle(
                              color: AppColors.ink,
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 8),
                          PasswordVisibilityField(
                            controller: _confirmationController,
                            autofillHints: const [AutofillHints.newPassword],
                            validator: (value) {
                              if (value != _passwordController.text) {
                                return 'كلمتا المرور غير متطابقتين.';
                              }
                              return null;
                            },
                          ),
                          if (_message != null) ...[
                            const SizedBox(height: 16),
                            Container(
                              padding: const EdgeInsets.all(13),
                              decoration: BoxDecoration(
                                color: _messageIsError
                                    ? const Color(0x1AE15D5D)
                                    : AppColors.surfaceSoft,
                                borderRadius: BorderRadius.circular(14),
                              ),
                              child: Text(
                                _message!,
                                style: const TextStyle(
                                  color: AppColors.ink,
                                  fontSize: 12,
                                  height: 1.8,
                                ),
                              ),
                            ),
                          ],
                          const SizedBox(height: 22),
                          FilledButton(
                            onPressed: _pending ? null : _submit,
                            child: Text(
                              _pending ? 'جارٍ تحديث كلمة المرور...' : 'حفظ كلمة المرور',
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
