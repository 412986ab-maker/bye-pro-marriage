import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/config/app_config.dart';
import '../../../core/network/account_api.dart';
import '../application/email_change_service.dart';
import '../../../core/network/current_account.dart';
import '../../../core/theme/app_colors.dart';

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

  late Future<CurrentAccount> _accountFuture;
  StreamSubscription<AuthState>? _authSubscription;
  String? _currentEmail;
  String? _emailMessage;
  bool _emailChangePending = false;

  @override
  void initState() {
    super.initState();
    final auth = Supabase.instance.client.auth;
    _currentEmail = auth.currentUser?.email;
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
    _authSubscription?.cancel();
    super.dispose();
  }

  Future<void> _requestEmailChange() async {
    if (_emailChangePending || !_emailFormKey.currentState!.validate()) return;

    setState(() {
      _emailChangePending = true;
      _emailMessage = null;
    });

    try {
      await const EmailChangeService().requestEmailChange(
        _emailController.text.trim(),
        redirectTo: AppConfig.authRedirectUrl,
      );
      if (!mounted) return;
      _emailController.clear();
      setState(() {
        _emailMessage =
            'أرسلنا طلب تأكيد تغيير البريد. اتبع رسائل التأكيد التي تصل إلى '
            'العناوين المطلوبة لإتمام التغيير. سيبقى حسابك ورمز عضويتك كما هما.';
      });
    } on AuthException {
      if (!mounted) return;
      setState(() {
        _emailMessage = 'تعذر بدء تغيير البريد. تحقق من العنوان وحاول مجدداً.';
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
            icon: const Icon(Icons.refresh_rounded),
          ),
          IconButton(
            tooltip: 'تسجيل الخروج',
            onPressed: _signOut,
            icon: const Icon(Icons.logout_rounded),
          ),
        ],
      ),
      body: SafeArea(
        child: FutureBuilder<CurrentAccount>(
          future: _accountFuture,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const Center(child: CircularProgressIndicator());
            }

            if (snapshot.hasError || !snapshot.hasData) {
              final message = snapshot.error is AccountApiException
                  ? (snapshot.error as AccountApiException).message
                  : 'تعذر تحميل بيانات الحساب.';
              return Center(
                child: Padding(
                  padding: const EdgeInsets.all(28),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.cloud_off_rounded,
                        size: 38,
                        color: AppColors.accent,
                      ),
                      const SizedBox(height: 16),
                      Text(
                        message,
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.bodyLarge,
                      ),
                      const SizedBox(height: 18),
                      FilledButton(
                        onPressed: _reload,
                        child: const Text('إعادة المحاولة'),
                      ),
                    ],
                  ),
                ),
              );
            }

            final account = snapshot.data!;
            return ListView(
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
                      SelectableText(
                        account.membershipCode,
                        textDirection: TextDirection.ltr,
                        style: const TextStyle(
                          color: AppColors.surface,
                          fontSize: 25,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.1,
                        ),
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
                const SizedBox(height: 22),
                _EmailSecurityPanel(
                  formKey: _emailFormKey,
                  controller: _emailController,
                  currentEmail: _currentEmail ?? '—',
                  message: _emailMessage,
                  pending: _emailChangePending,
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
            );
          },
        ),
      ),
    );
  }
}

class _EmailSecurityPanel extends StatelessWidget {
  const _EmailSecurityPanel({
    required this.formKey,
    required this.controller,
    required this.currentEmail,
    required this.message,
    required this.pending,
    required this.onSubmit,
  });

  final GlobalKey<FormState> formKey;
  final TextEditingController controller;
  final String currentEmail;
  final String? message;
  final bool pending;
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
            const SizedBox(height: 14),
            FilledButton(
              onPressed: pending ? null : onSubmit,
              child: Text(
                pending ? 'جارٍ إرسال طلب التأكيد...' : 'طلب تغيير البريد',
              ),
            ),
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
              'لا يتغير رمز العضوية أو صلاحيات الحساب عند تغيير البريد. '
              'لن يُعتمد العنوان الجديد قبل إكمال التأكيد المطلوب.',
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
