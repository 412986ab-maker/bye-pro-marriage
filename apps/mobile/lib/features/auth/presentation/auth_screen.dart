import 'package:material_ui/material_ui.dart';

import '../../../core/catalogues/arab_countries.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/config/app_config.dart';
import '../../../core/theme/app_colors.dart';
import 'password_visibility_field.dart';

enum AuthMode { login, register, recover }

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key, this.initialMode = AuthMode.login});

  final AuthMode initialMode;

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmationController = TextEditingController();

  late AuthMode _mode;
  late final Future<List<ArabCountry>> _arabCountriesFuture;
  String? _nationalityCode;
  bool _pending = false;
  String? _message;
  bool _messageIsError = false;

  bool get _isRegister => _mode == AuthMode.register;
  bool get _isRecover => _mode == AuthMode.recover;

  @override
  void initState() {
    super.initState();
    _mode = widget.initialMode;
    _arabCountriesFuture = ArabCountry.load();
  }

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    _confirmationController.dispose();
    super.dispose();
  }

  void _showMessage(String value, {bool isError = false}) {
    if (!mounted) return;
    setState(() {
      _message = value;
      _messageIsError = isError;
    });
  }

  void _returnToAuthGate() {
    if (!mounted) return;
    Navigator.of(context).popUntil((route) => route.isFirst);
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;
    if (_isRegister && (_nationalityCode == null || _nationalityCode!.isEmpty)) {
      _showMessage('اختر جنسيتك لإكمال التسجيل.', isError: true);
      return;
    }

    setState(() {
      _pending = true;
      _message = null;
    });

    try {
      final auth = Supabase.instance.client.auth;
      final email = _emailController.text.trim();
      final password = _passwordController.text;

      if (_isRecover) {
        await auth.resetPasswordForEmail(
          email,
          redirectTo: AppConfig.authRedirectUrl,
        );
        _showMessage(
          'إذا كان البريد مؤهلاً للاستعادة، ستصلك رسالة برابط آمن. '
          'افتح الرابط من هذا الهاتف لإعادة تعيين كلمة المرور.',
        );
      } else if (_isRegister) {
        final response = await auth.signUp(
          email: email,
          password: password,
          data: {'nationality_country_code': _nationalityCode},
          emailRedirectTo: AppConfig.authRedirectUrl,
        );
        if (response.session == null) {
          _showMessage(
            'إذا كان العنوان صالحاً للتسجيل، ستصلك رسالة تأكيد. '
            'أكد بريدك ثم ارجع لتسجيل الدخول.',
          );
        } else {
          _returnToAuthGate();
        }
      } else {
        await auth.signInWithPassword(email: email, password: password);
        _returnToAuthGate();
      }
    } on AuthException {
      _showMessage(
        _isRegister
            ? 'تعذر إتمام التسجيل. راجع البيانات وحاول مجدداً.'
            : _isRecover
                ? 'تعذر إرسال طلب الاستعادة حالياً. حاول مجدداً لاحقاً.'
                : 'تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور أو تأكيد البريد.',
        isError: true,
      );
    } catch (_) {
      _showMessage('تعذّر الاتصال بخدمة الحساب. حاول مجدداً لاحقاً.', isError: true);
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
                    padding: const EdgeInsets.all(23),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(25),
                      gradient: const LinearGradient(
                        begin: AlignmentDirectional.topStart,
                        end: AlignmentDirectional.bottomEnd,
                        colors: [AppColors.brand, AppColors.brandDeep],
                      ),
                      border: Border.all(color: AppColors.accent.withValues(alpha: 0.5)),
                      boxShadow: [
                        BoxShadow(
                          color: AppColors.brandDeep.withValues(alpha: 0.15),
                          blurRadius: 24,
                          offset: const Offset(0, 10),
                        ),
                      ],
                    ),
                    child: const Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'ميثاق للزواج',
                          style: TextStyle(color: AppColors.surface, fontSize: 20, fontWeight: FontWeight.w900),
                        ),
                        SizedBox(height: 7),
                        Text(
                          'لأن المودة تستحق بداية تليق بها',
                          style: TextStyle(color: AppColors.accentSoft, fontSize: 11, height: 1.8),
                        ),
                        SizedBox(height: 20),
                        Text(
                          'بدايةٌ تستحق الثقة والطمأنينة.',
                          style: TextStyle(color: AppColors.surface, fontSize: 17, height: 1.7, fontWeight: FontWeight.w800),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 30),
                  Text(
                    _isRegister
                        ? 'إنشاء حساب'
                        : _isRecover
                            ? 'استعادة كلمة المرور'
                            : 'تسجيل الدخول',
                    style: Theme.of(context).textTheme.headlineMedium,
                  ),
                  const SizedBox(height: 10),
                  Text(
                    _isRegister
                        ? 'ابدأ ببريد إلكتروني مؤكد. لن يُنشر ملف الزواج قبل استكمال متطلبات الهوية والأهلية.'
                        : _isRecover
                            ? 'أدخل بريدك الإلكتروني لنرسل رابطاً مؤقتاً لإعادة تعيين كلمة المرور.'
                            : 'سجّل الدخول للوصول إلى حسابك ورمز عضويتك الدائم.',
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                  const SizedBox(height: 28),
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
                            'البريد الإلكتروني',
                            style: TextStyle(
                              color: AppColors.ink,
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 8),
                          TextFormField(
                            controller: _emailController,
                            keyboardType: TextInputType.emailAddress,
                            textDirection: TextDirection.ltr,
                            textAlign: TextAlign.left,
                            autofillHints: const [AutofillHints.email],
                            decoration: const InputDecoration(
                              hintText: 'name@example.com',
                              border: OutlineInputBorder(),
                            ),
                            validator: (value) {
                              final email = value?.trim() ?? '';
                              if (!email.contains('@') || email.length < 5) {
                                return 'أدخل بريداً إلكترونياً صالحاً.';
                              }
                              return null;
                            },
                          ),
                          if (_isRegister) ...[
                            const SizedBox(height: 18),
                            const Text(
                              'الجنسية',
                              style: TextStyle(
                                color: AppColors.ink,
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 8),
                            FutureBuilder<List<ArabCountry>>(
                              future: _arabCountriesFuture,
                              builder: (context, snapshot) {
                                if (snapshot.connectionState != ConnectionState.done) {
                                  return const LinearProgressIndicator();
                                }
                                if (snapshot.hasError || !snapshot.hasData) {
                                  return const Text(
                                    'تعذر تحميل قائمة الجنسيات. أعد المحاولة.',
                                    style: TextStyle(color: AppColors.muted, fontSize: 12),
                                  );
                                }
                                return DropdownButtonFormField<String>(
                                  initialValue: _nationalityCode,
                                  isExpanded: true,
                                  decoration: const InputDecoration(
                                    border: OutlineInputBorder(),
                                    hintText: 'اختر جنسيتك',
                                  ),
                                  items: snapshot.data!.map((country) => DropdownMenuItem(
                                    value: country.code,
                                    child: Text(country.nameAr),
                                  )).toList(),
                                  onChanged: _pending ? null : (value) {
                                    setState(() => _nationalityCode = value);
                                  },
                                  validator: (value) => value == null || value.isEmpty
                                      ? 'اختر جنسيتك.'
                                      : null,
                                );
                              },
                            ),
                            const SizedBox(height: 6),
                            const Text(
                              'الجنسية بيان تختاره بنفسك، وهي منفصلة عن دولة الإقامة.',
                              style: TextStyle(color: AppColors.muted, fontSize: 11, height: 1.7),
                            ),
                          ],
                          if (!_isRecover) ...[
                            const SizedBox(height: 18),
                            const Text(
                              'كلمة المرور',
                              style: TextStyle(
                                color: AppColors.ink,
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 8),
                            PasswordVisibilityField(
                              controller: _passwordController,
                              autofillHints: _isRegister
                                  ? const [AutofillHints.newPassword]
                                  : const [AutofillHints.password],
                              hintText: '12 حرفاً على الأقل',
                              validator: _validatePassword,
                            ),
                            if (_isRegister) ...[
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
                            ],
                          ],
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
                              _pending
                                  ? 'جارٍ المعالجة...'
                                  : _isRegister
                                      ? 'إنشاء الحساب'
                                      : _isRecover
                                          ? 'إرسال رابط الاستعادة'
                                          : 'تسجيل الدخول',
                            ),
                          ),
                          const SizedBox(height: 10),
                          TextButton(
                            onPressed: _pending
                                ? null
                                : () {
                                    setState(() {
                                      _mode = _isRegister || _isRecover
                                          ? AuthMode.login
                                          : AuthMode.register;
                                      _message = null;
                                    });
                                  },
                            child: Text(
                              _isRegister
                                  ? 'لديك حساب؟ تسجيل الدخول'
                                  : _isRecover
                                      ? 'العودة إلى تسجيل الدخول'
                                      : 'مستخدم جديد؟ إنشاء حساب',
                            ),
                          ),
                          if (!_isRegister && !_isRecover)
                            TextButton(
                              onPressed: _pending
                                  ? null
                                  : () {
                                      setState(() {
                                        _mode = AuthMode.recover;
                                        _message = null;
                                      });
                                    },
                              child: const Text('نسيت كلمة المرور؟'),
                            ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 18),
                  const Text(
                    'رمز العضوية للتعريف بالحساب فقط، وليس كلمة مرور أو وسيلة دخول. '
                    'التحقق من الهوية والأهلية العمرية مطلوب قبل نشر الملف الزوجي.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: AppColors.muted,
                      fontSize: 11,
                      height: 1.8,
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
