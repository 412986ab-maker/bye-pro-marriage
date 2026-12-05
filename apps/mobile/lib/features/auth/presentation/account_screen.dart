import 'package:material_ui/material_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../../core/network/account_api.dart';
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
  late Future<CurrentAccount> _accountFuture;

  @override
  void initState() {
    super.initState();
    _accountFuture = const AccountApi().getCurrentAccount();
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
