import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';

class LandingScreen extends StatelessWidget {
  const LandingScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final horizontalPadding =
                constraints.maxWidth > 600 ? 56.0 : 24.0;

            return SingleChildScrollView(
              padding: EdgeInsets.fromLTRB(
                horizontalPadding,
                24,
                horizontalPadding,
                36,
              ),
              child: Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 620),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          Container(
                            width: 46,
                            height: 46,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: AppColors.brandDeep,
                              borderRadius: BorderRadius.circular(15),
                            ),
                            child: const Text(
                              'م',
                              style: TextStyle(
                                color: AppColors.surface,
                                fontSize: 12,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 1.2,
                              ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          const Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'ميثاق للزواج',
                                style: TextStyle(
                                  color: AppColors.ink,
                                  fontSize: 15,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              SizedBox(height: 3),
                              Text(
                                'علاقة تبدأ بالوضوح',
                                style: TextStyle(
                                  color: AppColors.muted,
                                  fontSize: 11,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                      const SizedBox(height: 52),
                      const Text(
                        'مساحة عربية للزواج الجاد',
                        style: TextStyle(
                          color: AppColors.accent,
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 18),
                      Text(
                        'قرارٌ مهم،\nيستحق بدايةً موثوقة.',
                        style: Theme.of(context).textTheme.headlineLarge,
                      ),
                      const SizedBox(height: 18),
                      Text(
                        'تجربة هادئة وواضحة تجمع الأشخاص الباحثين عن الزواج، '
                        'وتضع الاحترام والخصوصية والصدق قبل أي خطوة.',
                        style: Theme.of(context).textTheme.bodyLarge,
                      ),
                      const SizedBox(height: 32),
                      Container(
                        padding: const EdgeInsets.all(24),
                        decoration: BoxDecoration(
                          color: AppColors.brandDeep,
                          borderRadius: BorderRadius.circular(28),
                          gradient: const LinearGradient(
                            begin: Alignment.topRight,
                            end: Alignment.bottomLeft,
                            colors: [AppColors.brand, AppColors.brandDeep],
                          ),
                        ),
                        child: const Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'أساس العلاقة',
                              style: TextStyle(
                                color: AppColors.accentSoft,
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            SizedBox(height: 18),
                            Text(
                              'وضوح، احترام،\nوقرار متبادل.',
                              style: TextStyle(
                                color: AppColors.surface,
                                fontSize: 30,
                                height: 1.5,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            SizedBox(height: 22),
                            Divider(color: Color(0x55FFFFFF)),
                            SizedBox(height: 12),
                            Text(
                              'الثقة ليست شارة تُشترى',
                              style: TextStyle(
                                color: AppColors.accentSoft,
                                fontSize: 11,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 28),
                      Container(
                        padding: const EdgeInsets.all(22),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF2EAF4),
                          borderRadius: BorderRadius.circular(24),
                          border: Border.all(color: const Color(0x66C49B59)),
                        ),
                        child: const Column(
                          children: [
                            Text(
                              '﴿وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنْفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً ۚ إِنَّ فِي ذَٰلِكَ لَآيَاتٍ لِّقَوْمٍ يَتَفَكَّرُونَ﴾',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                color: Color(0xFF342044),
                                fontSize: 21,
                                height: 2.0,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            SizedBox(height: 12),
                            Text(
                              'سورة الروم — الآية ٢١',
                              style: TextStyle(
                                color: Color(0xFF916D36),
                                fontSize: 12,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 28),
                      Text(
                        'المبادئ التي تحكم التجربة',
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                      const SizedBox(height: 14),
                      const _PrincipleTile(
                        number: '01',
                        title: 'هوية واضحة',
                        description:
                            'التحقق من الهوية والأهلية مع عزل البيانات الحساسة.',
                      ),
                      const _PrincipleTile(
                        number: '02',
                        title: 'خصوصية افتراضية',
                        description:
                            'الملف والصور لا تُعرض تلقائياً دون صلاحية واضحة.',
                      ),
                      const _PrincipleTile(
                        number: '03',
                        title: 'موافقة متبادلة',
                        description:
                            'لا محادثة خاصة قبل قبول الطرفين لطلب الزواج.',
                      ),
                      const SizedBox(height: 24),
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: AppColors.accentSoft.withValues(alpha: 0.35),
                          borderRadius: BorderRadius.circular(18),
                        ),
                        child: const Text(
                          'نسخة تأسيسية: التسجيل والبحث وطلبات الزواج '
                          'ستُفعّل بعد اكتمال الخادم وسياسات الأمان.',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            color: AppColors.ink,
                            fontSize: 12,
                            height: 1.8,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

class _PrincipleTile extends StatelessWidget {
  const _PrincipleTile({
    required this.number,
    required this.title,
    required this.description,
  });

  final String number;
  final String title;
  final String description;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(17),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(19),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            number,
            style: const TextStyle(
              color: AppColors.accent,
              fontSize: 11,
              fontWeight: FontWeight.w900,
            ),
          ),
          const SizedBox(width: 15),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: AppColors.ink,
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  description,
                  style: const TextStyle(
                    color: AppColors.muted,
                    fontSize: 12,
                    height: 1.7,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
