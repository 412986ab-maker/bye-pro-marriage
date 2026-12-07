import 'package:material_ui/material_ui.dart';

import '../../../core/network/account_api.dart';
import '../../../core/network/current_account.dart';
import '../../../core/theme/app_colors.dart';

class MemberBlocksPanel extends StatefulWidget {
  const MemberBlocksPanel({super.key});

  @override
  State<MemberBlocksPanel> createState() => _MemberBlocksPanelState();
}

class _MemberBlocksPanelState extends State<MemberBlocksPanel> {
  late Future<List<BlockedMember>> _blocksFuture;
  String? _pendingTarget;

  @override
  void initState() {
    super.initState();
    _blocksFuture = const AccountApi().getMyBlocks();
  }

  void _reload() {
    setState(() {
      _blocksFuture = const AccountApi().getMyBlocks();
    });
  }

  Future<void> _unblock(BlockedMember block) async {
    if (_pendingTarget != null) return;
    final approved = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('فك الحظر؟'),
        content: const Text(
          'سيُسمح بالتفاعل مستقبلاً وفق شروط المنصة. فك الحظر لا يعيد '
          'طلبات أو محادثات أو أذونات صور سابقة تلقائياً.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('إلغاء'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('فك الحظر'),
          ),
        ],
      ),
    );
    if (approved != true || !mounted) return;

    setState(() => _pendingTarget = block.targetMembershipCode);
    try {
      await const AccountApi().unblockMember(
        targetMembershipCode: block.targetMembershipCode,
      );
      if (!mounted) return;
      _reload();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('تم فك الحظر.')),
      );
    } on AccountApiException catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error.message)),
      );
    } finally {
      if (mounted) setState(() => _pendingTarget = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('الأعضاء المحظورون', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 7),
          const Text(
            'تظهر هنا الحظرات التي أنشأتها أنت فقط. لا يمكنك الاطلاع على حظر بدأه عضو آخر.',
            style: TextStyle(color: AppColors.muted, fontSize: 11, height: 1.8),
          ),
          const SizedBox(height: 14),
          FutureBuilder<List<BlockedMember>>(
            future: _blocksFuture,
            builder: (context, snapshot) {
              if (snapshot.connectionState != ConnectionState.done) {
                return const Padding(
                  padding: EdgeInsets.all(16),
                  child: Center(child: CircularProgressIndicator()),
                );
              }
              if (snapshot.hasError || !snapshot.hasData) {
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'تعذر تحميل قائمة الحظر حالياً.',
                      style: TextStyle(color: AppColors.muted, fontSize: 12),
                    ),
                    TextButton(onPressed: _reload, child: const Text('إعادة المحاولة')),
                  ],
                );
              }
              final blocks = snapshot.data!;
              if (blocks.isEmpty) {
                return const Text(
                  'لا يوجد أعضاء في قائمة الحظر حالياً.',
                  style: TextStyle(color: AppColors.muted, fontSize: 12),
                );
              }
              return Column(
                children: [
                  for (final block in blocks)
                    Container(
                      margin: const EdgeInsets.only(bottom: 9),
                      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 12),
                      decoration: BoxDecoration(
                        color: AppColors.surfaceSoft,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Row(
                        children: [
                          ExcludeSemantics(child: Image.asset('assets/icons/block.png', width: 19, height: 19, filterQuality: FilterQuality.high)),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  block.targetMembershipCode,
                                  textDirection: TextDirection.ltr,
                                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  MaterialLocalizations.of(context).formatMediumDate(block.blockedAt.toLocal()),
                                  style: const TextStyle(color: AppColors.muted, fontSize: 10),
                                ),
                              ],
                            ),
                          ),
                          TextButton(
                            onPressed: _pendingTarget == null ? () => _unblock(block) : null,
                            child: Text(
                              _pendingTarget == block.targetMembershipCode ? 'جارٍ...' : 'فك الحظر',
                            ),
                          ),
                        ],
                      ),
                    ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}
