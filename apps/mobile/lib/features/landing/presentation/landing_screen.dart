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
                  const _FaqPanel(),
                  const SizedBox(height: 34),
                  const Center(
                    child: Text(
                      'ميثاق للزواج  ·  © 2026',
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
    return const Align(
      alignment: AlignmentDirectional.centerStart,
      child: Text(
        'ميثاق للزواج',
        style: const TextStyle(
          color: AppColors.brandDeep,
          fontSize: 27,
          height: 1.2,
          fontWeight: FontWeight.w900,
        ),
      ),
    );
  }
}

class _BrandArtwork extends StatelessWidget {
  const _BrandArtwork();

  @override
  Widget build(BuildContext context) {
    final compact = MediaQuery.sizeOf(context).width < 380;
    return Container(
      height: compact ? 245 : 285,
      width: double.infinity,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(30),
        border: Border.all(color: AppColors.accent.withValues(alpha: 0.72)),
        boxShadow: [
          BoxShadow(
            color: AppColors.brandDeep.withValues(alpha: 0.18),
            blurRadius: 30,
            offset: const Offset(0, 14),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(29),
        child: Stack(
          fit: StackFit.expand,
          children: [
            Image.asset(
              'assets/images/mithaq-hero-couple.jpg',
              fit: BoxFit.cover,
              semanticLabel: 'مشهد فني لزوجين من الخلف يتأملان الغروب',
              filterQuality: FilterQuality.high,
            ),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Color(0x080F0718),
                    Color(0x24200D2F),
                    Color(0xE61B0C2C),
                  ],
                  stops: [0, 0.48, 1],
                ),
              ),
            ),
            PositionedDirectional(
              start: 23,
              end: 23,
              bottom: 25,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text(
                    'مودةٌ ورحمة',
                    style: TextStyle(
                      color: AppColors.surface,
                      fontSize: 31,
                      height: 1.35,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Container(
                    width: 62,
                    height: 2,
                    decoration: BoxDecoration(
                      color: AppColors.accent,
                      borderRadius: BorderRadius.circular(9),
                    ),
                  ),
                  const SizedBox(height: 9),
                  const Text(
                    'لأن المودة تستحق بداية تليق بها',
                    style: TextStyle(
                      color: AppColors.surface,
                      fontSize: 11,
                      height: 1.8,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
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


class _FaqPanel extends StatelessWidget {
  const _FaqPanel();

  static const _items = [
    (
      'هل ميثاق مخصص لدولة عربية واحدة؟',
      'ميثاق موجه إلى المستخدمين في الدول العربية، ولا يقتصر على دولة إطلاق واحدة. وتبقى الميزات التي تتطلب مراجعة محلية مرتبطة بجاهزية الدولة المعنية.',
    ),
    (
      'هل الجنسية هي نفسها دولة الإقامة؟',
      'لا. الجنسية بيان ذاتي تختاره أثناء التسجيل، وهي منفصلة عن دولة الإقامة. لا نستنتج محل إقامتك من جنسيتك أو عنوان الشبكة أو إعدادات جهازك.',
    ),
    (
      'هل يمكن بدء محادثة خاصة مباشرة؟',
      'سياسة ميثاق تشترط القبول المتبادل قبل فتح المحادثة الخاصة. طلبات الزواج والمحادثات لم تُفعّل بعد، لذلك لا نعرضها كخدمة متاحة حالياً.',
    ),
    (
      'هل تظهر الصور للأعضاء تلقائياً؟',
      'لا. تخزين الصور الحالي خاص بصاحب الحساب، ومشاركة الصور بين الأعضاء غير مفعّلة قبل اكتمال نظام الأذونات والموافقة.',
    ),
    (
      'هل رمز العضوية وسيلة لتسجيل الدخول؟',
      'لا. رمز العضوية للتعريف بحسابك والتواصل مع الدعم فقط، وليس كلمة مرور أو بديلاً عن تسجيل الدخول.',
    ),
    (
      'هل اكتمل التحقق من الهوية والعمر؟',
      'التحقق لم يُفعّل بعد. لن نطلب منك وثائق هوية عبر نموذج تجريبي قبل اعتماد مزود موثوق وسياسات المعالجة والخصوصية.',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(25),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text(
            'إجابات واضحة',
            style: TextStyle(color: Color(0xFF9A7132), fontSize: 10, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 7),
          Text(
            'أسئلة تتكرر، وإجابات بلا مبالغة.',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
              color: AppColors.brandDeep,
              fontWeight: FontWeight.w900,
            ),
          ),
          const SizedBox(height: 13),
          for (var index = 0; index < _items.length; index++)
            Container(
              margin: const EdgeInsets.only(top: 8),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.surfaceSoft,
                borderRadius: BorderRadius.circular(15),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _items[index].$1,
                    style: const TextStyle(color: AppColors.brandDeep, fontSize: 12, fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 7),
                  Text(
                    _items[index].$2,
                    style: const TextStyle(color: AppColors.muted, fontSize: 11, height: 1.9),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}
