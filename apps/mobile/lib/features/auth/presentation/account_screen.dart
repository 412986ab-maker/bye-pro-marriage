import 'dart:async';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/config/app_config.dart';
import '../../../core/catalogues/arab_countries.dart';
import '../../../core/network/account_api.dart';
import '../application/email_change_service.dart';
import '../../../core/network/current_account.dart';
import '../../../core/theme/app_colors.dart';
import '../../profile/presentation/profile_editor.dart';
import '../../profile/presentation/member_blocks_panel.dart';

const _statusLabels = <String, String>{
  'active': 'نشط',
  'restricted': 'مقيّد',
  'suspended': 'موقوف',
  'closed': 'مغلق',
};

class AccountScreen extends StatefulWidget {
  const AccountScreen({super.key});

  @override
  State<AccountScreen> createState() => _AccountScreenState();
}

class _AccountScreenState extends State<AccountScreen> {
  final _emailFormKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _reauthenticationNonceController = TextEditingController();

  late Future<CurrentAccount> _accountFuture;
  late Future<List<ArabCountry>> _nationalityCatalogueFuture;
  StreamSubscription<AuthState>? _authSubscription;
  String? _nationalityCode;
  String? _nationalitySelection;
  String? _nationalityMessage;
  bool _nationalitySaving = false;
  String? _currentEmail;
  String? _emailMessage;
  bool _emailChangePending = false;
  bool _reauthenticationPending = false;
  bool _reauthenticationNonceSent = false;

  @override
  void initState() {
    super.initState();
    final auth = Supabase.instance.client.auth;
    _currentEmail = auth.currentUser?.email;
    final existingMetadata = auth.currentUser?.userMetadata;
    final existingNationality = existingMetadata?['nationality_country_code'];
    _nationalityCode = existingNationality is String ? existingNationality : null;
    _nationalitySelection = _nationalityCode;
    _nationalityCatalogueFuture = ArabCountry.load();
    _authSubscription = auth.onAuthStateChange.listen(
      (state) {
        if (!mounted) return;
        final email = state.session?.user.email ?? auth.currentUser?.email;
        if (email != null) {
          setState(() => _currentEmail = email);
        }
      },
      onError: (Object error, StackTrace stackTrace) {
        if (!mounted) return;
        setState(() {
          _emailMessage = 'تعذر تحديث حالة البريد حالياً. أعد تحميل الحساب.';
        });
      },
    );
    _accountFuture = const AccountApi().getCurrentAccount();
  }

  @override
  void dispose() {
    _emailController.dispose();
    _reauthenticationNonceController.dispose();
    _authSubscription?.cancel();
    super.dispose();
  }

  Future<void> _saveNationality(List<ArabCountry> countries) async {
    final selected = _nationalitySelection;
    if (_nationalitySaving ||
        selected == null ||
        !countries.any((country) => country.code == selected)) {
      return;
    }
    if (selected == _nationalityCode) {
      setState(() => _nationalityMessage = 'الجنسية المحددة محفوظة بالفعل.');
      return;
    }

    setState(() {
      _nationalitySaving = true;
      _nationalityMessage = null;
    });
    try {
      final auth = Supabase.instance.client.auth;
      final user = auth.currentUser;
      if (user == null) {
        if (!mounted) return;
        setState(() => _nationalityMessage = 'انتهت جلسة الدخول. سجّل الدخول مجدداً.');
        return;
      }
      final metadata = Map<String, dynamic>.from(
        user.userMetadata ?? const <String, dynamic>{},
      );
      metadata['nationality_country_code'] = selected;
      final result = await auth.updateUser(UserAttributes(data: metadata));
      if (!mounted) return;
      if (result.user?.userMetadata?['nationality_country_code'] != selected) {
        setState(() => _nationalityMessage = 'تعذر تأكيد تحديث الجنسية. أعد المحاولة.');
        return;
      }
      setState(() {
        _nationalityCode = selected;
        _nationalitySelection = selected;
        _nationalityMessage = 'تم تحديث بيان الجنسية في حسابك.';
      });
    } on AuthException {
      if (!mounted) return;
      setState(() => _nationalityMessage = 'تعذر تحديث الجنسية. تحقق من جلسة حسابك وحاول مجدداً.');
    } catch (_) {
      if (!mounted) return;
      setState(() => _nationalityMessage = 'تعذر الاتصال بخدمة الحساب. حاول مجدداً.');
    } finally {
      if (mounted) setState(() => _nationalitySaving = false);
    }
  }

  Future<void> _sendEmailChangeReauthentication() async {
    if (_reauthenticationPending || _emailChangePending) return;
    if (EmailChangeService.validateEmail(_emailController.text) != null) {
      _emailFormKey.currentState!.validate();
      return;
    }

    final newEmail = _emailController.text.trim();
    if (newEmail.toLowerCase() == (_currentEmail ?? '').trim().toLowerCase()) {
      setState(() {
        _emailMessage = 'هذا هو بريدك الحالي بالفعل. أدخل عنواناً مختلفاً.';
      });
      return;
    }

    setState(() {
      _reauthenticationPending = true;
      _emailMessage = null;
    });

    try {
      await const EmailChangeService().sendReauthenticationCode();
      if (!mounted) return;
      setState(() {
        _reauthenticationNonceSent = true;
        _reauthenticationNonceController.clear();
        _emailMessage =
            'أرسلنا رمز تحقق إلى بريدك الحالي. أدخل الرمز هنا لإثبات '
            'أنك تملك الحساب قبل بدء تغيير البريد.';
      });
    } on AuthException {
      if (!mounted) return;
      setState(() {
        _emailMessage = 'تعذر إرسال رمز التحقق. تحقق من جلسة حسابك وحاول مجدداً.';
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _emailMessage = 'تعذر الوصول إلى خدمة التحقق حالياً. حاول لاحقاً.';
      });
    } finally {
      if (mounted) setState(() => _reauthenticationPending = false);
    }
  }

  Future<void> _requestEmailChange() async {
    if (_emailChangePending || !_reauthenticationNonceSent) return;
    if (!_emailFormKey.currentState!.validate()) return;

    final nonce = _reauthenticationNonceController.text.trim();
    if (EmailChangeService.validateNonce(nonce) != null) {
      setState(() {
        _emailMessage = 'أدخل رمز التحقق الذي وصل إلى بريدك الحالي.';
      });
      return;
    }

    setState(() {
      _emailChangePending = true;
      _emailMessage = null;
    });

    try {
      await const EmailChangeService().requestEmailChange(
        _emailController.text.trim(),
        nonce: nonce,
        redirectTo: AppConfig.authRedirectUrl,
      );
      if (!mounted) return;
      _emailController.clear();
      _reauthenticationNonceController.clear();
      setState(() {
        _reauthenticationNonceSent = false;
        _emailMessage =
            'تم التحقق من حسابك وبدأ طلب تغيير البريد. اتبع رسائل التأكيد '
            'التي تصل إلى العناوين المطلوبة لإتمام التغيير. سيبقى حسابك ورمز '
            'عضويتك كما هما.';
      });
    } on AuthException {
      if (!mounted) return;
      setState(() {
        _emailMessage =
            'تعذر تأكيد تغيير البريد. قد يكون الرمز منتهياً أو غير صحيح؛ '
            'اطلب رمز تحقق جديداً وحاول مجدداً.';
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _emailMessage = 'تعذر الوصول إلى خدمة الحساب حالياً. حاول لاحقاً.';
      });
    } finally {
      if (mounted) setState(() => _emailChangePending = false);
    }
  }

  void _reload() {
    setState(() {
      _accountFuture = const AccountApi().getCurrentAccount();
    });
  }

  Future<void> _signOut() async {
    await Supabase.instance.client.auth.signOut();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('حسابي'),
        actions: [
          IconButton(
            tooltip: 'تحديث البيانات',
            onPressed: _reload,
            icon: ExcludeSemantics(child: Image.asset('assets/icons/refresh.png', width: 22, height: 22, filterQuality: FilterQuality.high)),
          ),
          IconButton(
            tooltip: 'تسجيل الخروج',
            onPressed: _signOut,
            icon: ExcludeSemantics(child: Image.asset('assets/icons/logout.png', width: 22, height: 22, filterQuality: FilterQuality.high)),
          ),
        ],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            Text(
              'أهلاً بك.',
              style: Theme.of(context).textTheme.headlineLarge,
            ),
            const SizedBox(height: 8),
            Text(
              'هذه مساحة حسابك الأساسية. بيانات العضوية تُقرأ من الخادم المشترك.',
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            const SizedBox(height: 26),
            FutureBuilder<CurrentAccount>(
              future: _accountFuture,
              builder: (context, snapshot) {
                if (snapshot.connectionState != ConnectionState.done) {
                  return const Padding(
                    padding: EdgeInsets.symmetric(vertical: 30),
                    child: Center(child: CircularProgressIndicator()),
                  );
                }

                if (snapshot.hasError || !snapshot.hasData) {
                  final message = snapshot.error is AccountApiException
                      ? (snapshot.error as AccountApiException).message
                      : 'تعذر تحميل بيانات العضوية حالياً.';
                  return Container(
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceSoft,
                      borderRadius: BorderRadius.circular(18),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        ExcludeSemantics(
                          child: Image.asset(
                            'assets/icons/cloud-off.png',
                            width: 34,
                            height: 34,
                            filterQuality: FilterQuality.high,
                          ),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          message,
                          textAlign: TextAlign.center,
                          style: Theme.of(context).textTheme.bodyMedium,
                        ),
                        const SizedBox(height: 14),
                        OutlinedButton(
                          onPressed: _reload,
                          child: const Text('إعادة تحميل بيانات العضوية'),
                        ),
                      ],
                    ),
                  );
                }

                final account = snapshot.data!;
                return Column(
                  children: [
                    _AccountInfoTile(
                      label: 'حالة الحساب',
                      value: _statusLabels[account.status] ?? 'غير محددة',
                    ),
                    const SizedBox(height: 10),
                    _AccountInfoTile(
                      label: 'تاريخ إنشاء الحساب',
                      value: MaterialLocalizations.of(context).formatMediumDate(
                        account.createdAt.toLocal(),
                      ),
                    ),
                    const SizedBox(height: 18),
                    Container(
                      padding: const EdgeInsets.all(22),
                      decoration: BoxDecoration(
                        color: AppColors.brandDeep,
                        borderRadius: BorderRadius.circular(23),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'رمز عضويتك الدائم',
                            style: TextStyle(
                              color: AppColors.accentSoft,
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 14),
                          Row(
                            children: [
                              Expanded(
                                child: SelectableText(
                                  account.membershipCode,
                                  textDirection: TextDirection.ltr,
                                  style: const TextStyle(
                                    color: AppColors.surface,
                                    fontSize: 25,
                                    fontWeight: FontWeight.w900,
                                    letterSpacing: 1.1,
                                  ),
                                ),
                              ),
                              IconButton(
                                tooltip: 'نسخ رمز العضوية',
                                color: AppColors.surface,
                                onPressed: () async {
                                  try {
                                    await Clipboard.setData(
                                      ClipboardData(text: account.membershipCode),
                                    );
                                    if (!context.mounted) return;
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      const SnackBar(
                                        content: Text('تم نسخ رمز العضوية.'),
                                      ),
                                    );
                                  } catch (_) {
                                    if (!context.mounted) return;
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      const SnackBar(
                                        content: Text('تعذر نسخ الرمز. حاول مجدداً.'),
                                      ),
                                    );
                                  }
                                },
                                icon: ExcludeSemantics(child: Image.asset('assets/icons/copy.png', width: 22, height: 22, filterQuality: FilterQuality.high)),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          const Text(
                            'احتفظ به للتعريف بحسابك والدعم. لا تستخدمه لتسجيل الدخول.',
                            style: TextStyle(
                              color: AppColors.accentSoft,
                              fontSize: 11,
                              height: 1.8,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                );
              },
            ),
            const SizedBox(height: 22),
            FutureBuilder<List<ArabCountry>>(
              future: _nationalityCatalogueFuture,
              builder: (context, snapshot) {
                if (snapshot.connectionState != ConnectionState.done) {
                  return const Padding(
                    padding: EdgeInsets.symmetric(vertical: 12),
                    child: Center(child: CircularProgressIndicator()),
                  );
                }
                if (snapshot.hasError || !snapshot.hasData) {
                  return Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceSoft,
                      borderRadius: BorderRadius.circular(18),
                    ),
                    child: const Text('تعذر تحميل قائمة الجنسيات. أعد المحاولة.'),
                  );
                }
                final countries = snapshot.data!;
                final currentIsValid = countries.any((country) => country.code == _nationalitySelection);
                return Container(
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceSoft,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text('بيانات الحساب', style: Theme.of(context).textTheme.labelMedium),
                      const SizedBox(height: 6),
                      Text('الجنسية', style: Theme.of(context).textTheme.titleMedium),
                      const SizedBox(height: 8),
                      const Text(
                        'بيان تختاره بنفسك، وليس إثباتاً قانونياً للمواطنة أو دولة الإقامة. لا يظهر في ملفك العام ولا يحدد أهليتك للميزات.',
                        style: TextStyle(color: AppColors.muted, fontSize: 12, height: 1.8),
                      ),
                      const SizedBox(height: 12),
                      DropdownButtonFormField<String>(
                        initialValue: currentIsValid ? _nationalitySelection : null,
                        isExpanded: true,
                        decoration: const InputDecoration(
                          border: OutlineInputBorder(),
                          hintText: 'اختر جنسيتك',
                        ),
                        items: countries.map((country) => DropdownMenuItem(
                          value: country.code,
                          child: Text(country.nameAr),
                        )).toList(),
                        onChanged: _nationalitySaving
                            ? null
                            : (value) => setState(() => _nationalitySelection = value),
                      ),
                      const SizedBox(height: 10),
                      OutlinedButton(
                        onPressed: _nationalitySaving || !currentIsValid ||
                                _nationalitySelection == _nationalityCode
                            ? null
                            : () => _saveNationality(countries),
                        child: Text(_nationalitySaving ? 'جارٍ الحفظ...' : 'حفظ الجنسية'),
                      ),
                      if (_nationalityMessage != null) ...[
                        const SizedBox(height: 8),
                        Text(
                          _nationalityMessage!,
                          style: const TextStyle(color: AppColors.muted, fontSize: 12),
                        ),
                      ],
                    ],
                  ),
                );
              },
            ),
            const SizedBox(height: 22),
            const ProfileEditor(),
            const SizedBox(height: 22),
            const MemberBlocksPanel(),
            const SizedBox(height: 22),
            _EmailSecurityPanel(
              formKey: _emailFormKey,
              controller: _emailController,
              nonceController: _reauthenticationNonceController,
              currentEmail: _currentEmail ?? '—',
              message: _emailMessage,
              pending: _emailChangePending,
              reauthenticationPending: _reauthenticationPending,
              nonceSent: _reauthenticationNonceSent,
              onSendNonce: _sendEmailChangeReauthentication,
              onSubmit: _requestEmailChange,
            ),
            const SizedBox(height: 22),
            Container(
              padding: const EdgeInsets.all(17),
              decoration: BoxDecoration(
                color: AppColors.surfaceSoft,
                borderRadius: BorderRadius.circular(18),
              ),
              child: const Text(
                'قبل نشر الملف الزوجي يجب استكمال التحقق من الهوية والأهلية العمرية '
                'وتحديد الخصوصية. البحث وطلبات الزواج والمحادثات غير مفعّلة بعد.',
                style: TextStyle(
                  color: AppColors.ink,
                  fontSize: 12,
                  height: 1.9,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _EmailSecurityPanel extends StatelessWidget {
  const _EmailSecurityPanel({
    required this.formKey,
    required this.controller,
    required this.nonceController,
    required this.currentEmail,
    required this.message,
    required this.pending,
    required this.reauthenticationPending,
    required this.nonceSent,
    required this.onSendNonce,
    required this.onSubmit,
  });

  final GlobalKey<FormState> formKey;
  final TextEditingController controller;
  final TextEditingController nonceController;
  final String currentEmail;
  final String? message;
  final bool pending;
  final bool reauthenticationPending;
  final bool nonceSent;
  final VoidCallback onSendNonce;
  final VoidCallback onSubmit;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.border),
      ),
      child: Form(
        key: formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'أمان الحساب',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            const Text(
              'البريد الإلكتروني الحالي',
              style: TextStyle(color: AppColors.muted, fontSize: 12),
            ),
            const SizedBox(height: 5),
            SelectableText(
              currentEmail,
              textDirection: TextDirection.ltr,
              style: const TextStyle(
                color: AppColors.ink,
                fontSize: 13,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 18),
            const Text(
              'البريد الإلكتروني الجديد',
              style: TextStyle(
                color: AppColors.ink,
                fontSize: 12,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 8),
            TextFormField(
              controller: controller,
              keyboardType: TextInputType.emailAddress,
              textDirection: TextDirection.ltr,
              textAlign: TextAlign.left,
              autofillHints: const [AutofillHints.email],
              maxLength: 254,
              decoration: const InputDecoration(
                hintText: 'new-address@example.com',
                counterText: '',
                border: OutlineInputBorder(),
              ),
              validator: EmailChangeService.validateEmail,
            ),
            if (nonceSent) ...[
              const SizedBox(height: 18),
              const Text(
                'رمز التحقق المرسل إلى بريدك الحالي',
                style: TextStyle(
                  color: AppColors.ink,
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 8),
              TextFormField(
                controller: nonceController,
                keyboardType: TextInputType.number,
                textDirection: TextDirection.ltr,
                textAlign: TextAlign.left,
                autofillHints: const [AutofillHints.oneTimeCode],
                maxLength: 32,
                decoration: const InputDecoration(
                  hintText: '123456',
                  counterText: '',
                  border: OutlineInputBorder(),
                ),
                validator: EmailChangeService.validateNonce,
              ),
              const SizedBox(height: 14),
              FilledButton(
                onPressed: pending ? null : onSubmit,
                child: Text(
                  pending ? 'جارٍ تأكيد تغيير البريد...' : 'تأكيد تغيير البريد',
                ),
              ),
              TextButton(
                onPressed: reauthenticationPending ? null : onSendNonce,
                child: Text(
                  reauthenticationPending
                      ? 'جارٍ إعادة إرسال الرمز...'
                      : 'إعادة إرسال رمز التحقق',
                ),
              ),
            ] else ...[
              const SizedBox(height: 14),
              FilledButton(
                onPressed: reauthenticationPending ? null : onSendNonce,
                child: Text(
                  reauthenticationPending
                      ? 'جارٍ إرسال رمز التحقق...'
                      : 'إرسال رمز التحقق إلى بريدي الحالي',
                ),
              ),
            ],
            if (message != null) ...[
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.all(13),
                decoration: BoxDecoration(
                  color: AppColors.surfaceSoft,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Text(
                  message!,
                  style: const TextStyle(
                    color: AppColors.ink,
                    fontSize: 12,
                    height: 1.8,
                  ),
                ),
              ),
            ],
            const SizedBox(height: 8),
            const Text(
              'أولاً نتحقق من امتلاكك للبريد الحالي، ثم يرسل Supabase طلب تأكيد '
              'إلى العناوين المطلوبة. لا يتغير رمز العضوية أو صلاحيات الحساب.',
              style: TextStyle(
                color: AppColors.muted,
                fontSize: 11,
                height: 1.8,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _AccountInfoTile extends StatelessWidget {
  const _AccountInfoTile({
    required this.label,
    required this.value,
  });

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(17),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(17),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(
              label,
              style: const TextStyle(
                color: AppColors.muted,
                fontSize: 12,
              ),
            ),
          ),
          Text(
            value,
            style: const TextStyle(
              color: AppColors.ink,
              fontSize: 13,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }
}
