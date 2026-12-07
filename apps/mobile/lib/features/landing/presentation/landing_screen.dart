import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../auth/presentation/auth_screen.dart';

class LandingScreen extends StatelessWidget {
  const LandingScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final horizontalPadding = width > 700 ? 48.0 : 22.0;

    return Scaffold(
      backgroundColor: AppColors.page,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(
            horizontalPadding,
            20,
            horizontalPadding,
            34,
          ),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 720),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const _BrandHeader(),
                  const SizedBox(height: 54),
                  const Text(
                    'مساحة عربية للزواج الجاد',
                    textAlign: TextAlign.right,
                    style: TextStyle(
                      color: Color(0xFF9A7132),
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 17),
                  Text(
                    'بدايةٌ تستحق\nالثقة والطمأنينة.',
                    textAlign: TextAlign.right,
                    style: Theme.of(context).textTheme.headlineLarge?.copyWith(
                          color: AppColors.brandDeep,
                          fontSize: width > 500 ? 48 : 42,
                          height: 1.35,
                          fontWeight: FontWeight.w900,
                        ),
                  ),
                  const SizedBox(height: 17),
                  const Text(
                    'لأن اختيار شريك الحياة قرار يستحق الوضوح والاحترام؛ '
                    'صممنا ميثاق ليكون مساحة جادة، تحفظ الخصوصية وتضع '
                    'المودة والصدق في مقدمة كل خطوة.',
                    textAlign: TextAlign.right,
                    style: TextStyle(
                      color: AppColors.muted,
                      fontSize: 14,
                      height: 2,
                    ),
                  ),
                  const SizedBox(height: 28),
                  const _BrandArtwork(),
                  const SizedBox(height: 34),
                  const _VersePanel(),
                  const SizedBox(height: 34),
                  const _WelcomeInvitation(),
                  const SizedBox(height: 44),
                  Text(
                    'الثقة ليست وعداً في صفحة؛\nبل قواعد تحكم التجربة.',
                    textAlign: TextAlign.right,
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          color: AppColors.brandDeep,
                          fontWeight: FontWeight.w900,
                          height: 1.6,
                        ),
                  ),
                  const SizedBox(height: 18),
                  const _PrincipleTile(
                    number: '01',
                    title: 'الوضوح من البداية',
                    description:
                        'ملف هادف ومعلومات مفهومة، مع فصل بيانات الهوية والتحقق عن التفاصيل الظاهرة.',
                  ),
                  const _PrincipleTile(
                    number: '02',
                    title: 'خصوصية بقرارك',
                    description:
                        'تتحكم بما تشاركه ومع من. الصور والتفاصيل الخاصة لا تظهر تلقائياً.',
                  ),
                  const _PrincipleTile(
                    number: '03',
                    title: 'قبول متبادل',
                    description:
                        'لا تبدأ المحادثة الخاصة إلا بعد قبول الطرفين، مع أدوات واضحة للحظر والإبلاغ.',
                  ),
                  const SizedBox(height: 34),
                  const _JourneyPanel(),
                  const SizedBox(height: 34),
                  const _PrivacyPanel(),
                  const SizedBox(height: 28),
                  const Center(
                    child: Text(
                      'MITHAQ MARRIAGE  ·  © 2026',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: AppColors.muted,
                        fontSize: 9,
                        letterSpacing: 1.4,
                        fontWeight: FontWeight.w700,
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

class _BrandHeader extends StatelessWidget {
  const _BrandHeader();

  @override
  Widget build(BuildContext context) {
    return const Row(
      children: [
        const Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'ميثاق',
                style: TextStyle(
                  color: AppColors.brandDeep,
                  fontSize: 27,
                  height: 1.2,
                  fontWeight: FontWeight.w900,
                ),
              ),
              SizedBox(height: 3),
              Text(
                'MITHAQ MARRIAGE',
                textDirection: TextDirection.ltr,
                style: TextStyle(
                  color: AppColors.muted,
                  fontSize: 8,
                  letterSpacing: 2.2,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),
        ),
        const Text(
          'ميثاق للزواج',
          style: TextStyle(
            color: AppColors.brand,
            fontSize: 12,
            fontWeight: FontWeight.w800,
          ),
        ),
      ],
    );
  }
}

class _BrandArtwork extends StatelessWidget {
  const _BrandArtwork();

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minHeight: 250),
      width: double.infinity,
      padding: const EdgeInsets.all(28),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(30),
        gradient: const LinearGradient(
          begin: Alignment.topRight,
          end: Alignment.bottomLeft,
          colors: [AppColors.brand, AppColors.brandDeep],
        ),
        boxShadow: [
          BoxShadow(
            color: AppColors.brandDeep.withValues(alpha: 0.16),
            blurRadius: 32,
            offset: const Offset(0, 16),
          ),
        ],
      ),
      child: Stack(
        alignment: Alignment.center,
        children: [
          Positioned(
            top: 0,
            left: 0,
            child: Text(
              'MITHAQ · MARRIAGE',
              textDirection: TextDirection.ltr,
              style: TextStyle(
                color: AppColors.page.withValues(alpha: 0.55),
                fontSize: 8,
                letterSpacing: 2,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
          Positioned(
            right: 8,
            bottom: 0,
            child: Text(
              'A NEW BEGINNING',
              textDirection: TextDirection.ltr,
              style: TextStyle(
                color: AppColors.page.withValues(alpha: 0.45),
                fontSize: 7,
                letterSpacing: 2,
              ),
            ),
          ),
          const Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'ميثاق',
                style: TextStyle(
                  color: AppColors.page,
                  fontSize: 62,
                  fontWeight: FontWeight.w900,
                ),
              ),
              SizedBox(height: 9),
              SizedBox(
                width: 64,
                child: Divider(color: AppColors.accent, thickness: 1),
              ),
              SizedBox(height: 9),
              Text(
                'لأن المودة تستحق بداية تليق بها',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: AppColors.page,
                  fontSize: 11,
                  height: 1.8,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _VersePanel extends StatelessWidget {
  const _VersePanel();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 21, vertical: 30),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(25),
        border: Border.all(color: AppColors.accent.withValues(alpha: 0.75)),
      ),
      child: const Column(
        children: [
          Text(
            'المعنى الذي يجمعنا',
            style: TextStyle(
              color: Color(0xFF9A7132),
              fontSize: 10,
              fontWeight: FontWeight.w800,
            ),
          ),
          SizedBox(height: 17),
          Text(
            '﴿وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنْفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً ۚ إِنَّ فِي ذَٰلِكَ لَآيَاتٍ لِّقَوْمٍ يَتَفَكَّرُونَ﴾',
            textAlign: TextAlign.center,
            style: TextStyle(
              color: AppColors.brandDeep,
              fontSize: 21,
              height: 2.05,
              fontWeight: FontWeight.w600,
            ),
          ),
          SizedBox(height: 17),
          Text(
            'سورة الروم · الآية ٢١',
            style: TextStyle(
              color: Color(0xFF9A7132),
              fontSize: 11,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }
}

class _WelcomeInvitation extends StatelessWidget {
  const _WelcomeInvitation();

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text(
          'خطوتك الأولى',
          textAlign: TextAlign.center,
          style: TextStyle(
            color: Color(0xFF9A7132),
            fontSize: 11,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 10),
        Text(
          'ابدأ رحلتك نحو ميثاقٍ جاد.',
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                color: AppColors.brandDeep,
                fontWeight: FontWeight.w900,
              ),
        ),
        const SizedBox(height: 8),
        const Text(
          'الخصوصية والاحترام أساس كل خطوة، وقرارك يبقى بيدك.',
          textAlign: TextAlign.center,
          style: TextStyle(
            color: AppColors.muted,
            fontSize: 12,
            height: 1.8,
          ),
        ),
        const SizedBox(height: 20),
        FilledButton(
          onPressed: () => Navigator.of(context).push(
            MaterialPageRoute<void>(
              builder: (_) => const AuthScreen(initialMode: AuthMode.register),
            ),
          ),
          child: const Text('إنشاء حساب جديد'),
        ),
        const SizedBox(height: 8),
        TextButton(
          onPressed: () => Navigator.of(context).push(
            MaterialPageRoute<void>(
              builder: (_) => const AuthScreen(initialMode: AuthMode.login),
            ),
          ),
          child: const Text('لديك حساب بالفعل؟ تسجيل الدخول'),
        ),
      ],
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
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            number,
            textDirection: TextDirection.ltr,
            style: const TextStyle(
              color: Color(0xFF9A7132),
              fontSize: 10,
              fontWeight: FontWeight.w900,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: AppColors.brandDeep,
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  description,
                  style: const TextStyle(
                    color: AppColors.muted,
                    fontSize: 12,
                    height: 1.8,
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

class _JourneyPanel extends StatelessWidget {
  const _JourneyPanel();

  static const _stages = [
    'إنشاء الحساب وتأكيد وسيلة الاتصال',
    'استكمال متطلبات الأهلية والتحقق',
    'إعداد الملف الزوجي واختيار الخصوصية',
    'استكشاف الملفات وإرسال طلب زواج جاد',
    'بدء التواصل بعد القبول المتبادل',
  ];

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        color: AppColors.surfaceSoft,
        borderRadius: BorderRadius.circular(25),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'رحلة واضحة',
            style: TextStyle(
              color: Color(0xFF9A7132),
              fontSize: 10,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'خطوةٌ بعد خطوة، بلا استعجال.',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  color: AppColors.brandDeep,
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 15),
          for (var index = 0; index < _stages.length; index++)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 10),
              child: Row(
                children: [
                  Text(
                    (index + 1).toString().padLeft(2, '0'),
                    textDirection: TextDirection.ltr,
                    style: const TextStyle(
                      color: Color(0xFF9A7132),
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Text(
                      _stages[index],
                      style: const TextStyle(
                        color: AppColors.ink,
                        fontSize: 12,
                        height: 1.7,
                      ),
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

class _PrivacyPanel extends StatelessWidget {
  const _PrivacyPanel();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(23),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: AppColors.accent.withValues(alpha: 0.6)),
      ),
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'خصوصيتك أولوية',
            style: TextStyle(
              color: Color(0xFF9A7132),
              fontSize: 10,
              fontWeight: FontWeight.w800,
            ),
          ),
          SizedBox(height: 10),
          Text(
            'ما تشاركه، تقرره أنت.',
            style: TextStyle(
              color: AppColors.brandDeep,
              fontSize: 22,
              fontWeight: FontWeight.w900,
            ),
          ),
          SizedBox(height: 10),
          Text(
            'بيانات الهوية منفصلة عن الملف الزوجي، والحقول والصور الخاصة '
            'محكومة بأذونات واضحة، مع أدوات للحظر والإبلاغ وحماية الحساب.',
            style: TextStyle(
              color: AppColors.muted,
              fontSize: 12,
              height: 1.9,
            ),
          ),
        ],
      ),
    );
  }
}
