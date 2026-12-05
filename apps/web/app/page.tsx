const principles = [
  {
    number: "01",
    title: "هوية واضحة",
    description:
      "نضع التحقق من الهوية والأهلية ضمن أساس المنصة، مع عزل البيانات الحساسة عن الملف الظاهر."
  },
  {
    number: "02",
    title: "خصوصية افتراضية",
    description:
      "لا تُعرض التفاصيل والصور الخاصة تلقائياً. صاحب الملف يحدد ما يشاركه ومع من."
  },
  {
    number: "03",
    title: "موافقة متبادلة",
    description:
      "لا تبدأ المحادثة الخاصة قبل قبول الطرفين لطلب الزواج، وتبقى أدوات الحظر والإبلاغ واضحة."
  }
];

const stages = [
  "إنشاء الحساب والتحقق من وسيلة الاتصال",
  "إثبات الأهلية العمرية والهوية",
  "إعداد الملف وتحديد الخصوصية",
  "استكشاف الملفات وإرسال طلب جاد",
  "التواصل بعد الموافقة المتبادلة"
];

export default function HomePage() {
  return (
    <main className="site-shell">
      <header className="site-header">
        <a className="brand" href="#home" aria-label="ميثاق للزواج - الرئيسية">
          <span className="brand-mark">م</span>
          <span className="brand-name">
            <strong>ميثاق للزواج</strong>
            <small>علاقة تبدأ بالوضوح</small>
          </span>
        </a>
        <nav className="main-nav" aria-label="التنقل الرئيسي">
          <a href="#principles">المبادئ</a>
          <a href="#journey">كيف تعمل</a>
          <a href="#safety">الأمان والخصوصية</a>
        </nav>
        <div className="header-auth-actions">
          <a className="header-login" href="/login">دخول</a>
          <a className="header-action" href="/register">
            ابدأ التسجيل <span aria-hidden="true">←</span>
          </a>
        </div>
      </header>

      <section className="hero" id="home">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" />مساحة عربية للزواج الجاد</p>
          <h1>قرارٌ مهم،<span> يستحق بدايةً موثوقة.</span></h1>
          <p className="hero-description">
            تجربة هادئة وواضحة تجمع الأشخاص الباحثين عن الزواج، وتضع الاحترام
            والخصوصية والصدق قبل أي خطوة.
          </p>
          <div className="hero-actions">
            <a className="primary-action" href="/register">
              إنشاء حساب <span aria-hidden="true">←</span>
            </a>
            <span className="action-note">لا محادثات خاصة قبل موافقة الطرفين</span>
          </div>
          <div className="hero-meta">
            <span>العربية أولاً</span><span className="meta-separator" />
            <span>خصوصية من البداية</span><span className="meta-separator" />
            <span>للبالغين المؤهلين فقط</span>
          </div>
        </div>

        <div className="hero-visual" aria-label="مبادئ المنصة الأساسية">
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="visual-content">
            <div className="visual-kicker">أساس العلاقة</div>
            <p className="visual-statement">وضوح<span>، احترام</span><span>، وقرار متبادل.</span></p>
            <div className="visual-divider" />
            <div className="visual-bottom">
              <span className="visual-index">01 / 03</span>
              <span>الثقة ليست شارة تُشترى</span>
            </div>
          </div>
          <div className="visual-caption">ميثاق للزواج</div>
        </div>
      </section>

      <section className="quran-section" aria-labelledby="quran-title">
        <p className="eyebrow">الأساس الذي نؤمن به</p>
        <div className="quran-panel">
          <h2 id="quran-title" className="quran-verse">﴿وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنْفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً ۚ إِنَّ فِي ذَٰلِكَ لَآيَاتٍ لِّقَوْمٍ يَتَفَكَّرُونَ﴾</h2>
          <p className="quran-reference">سورة الروم — الآية ٢١</p>
        </div>
        <p className="quran-caption">المودة والرحمة أساس الميثاق، والاحترام والوضوح أساس رحلتنا.</p>
      </section>

      <section className="principles-section" id="principles">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ما الذي يحكم التجربة؟</p>
            <h2>الثقة ليست ميزة إضافية.</h2>
          </div>
          <p>
            هي مجموعة قواعد تعمل في الخلفية والواجهة معاً، وتُطبّق على الموقع
            وتطبيق Android بالطريقة نفسها.
          </p>
        </div>
        <div className="principle-grid">
          {principles.map((item) => (
            <article className="principle-card" key={item.number}>
              <span className="card-number">{item.number}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="journey-section" id="journey">
        <div className="journey-intro">
          <p className="eyebrow">رحلة متدرجة</p>
          <h2>كل خطوة لها سبب وحدود واضحة.</h2>
          <p>لا نختصر التحقق، ولا نفتح التواصل الخاص قبل وجود قبول متبادل.</p>
        </div>
        <ol className="journey-list">
          {stages.map((stage, index) => (
            <li key={stage}>
              <span className="stage-number">{String(index + 1).padStart(2, "0")}</span>
              <span>{stage}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="safety-strip" id="safety">
        <div>
          <p className="eyebrow">الخصوصية والأمان</p>
          <h2>بياناتك ليست مادة للعرض.</h2>
          <p>
            بيانات الهوية منفصلة عن الملف الزوجي، والصور خاصة افتراضياً،
            والصلاحيات الإدارية محددة وقابلة للتدقيق.
          </p>
        </div>
        <div className="safety-mark" aria-hidden="true">
          <span>ميثاق</span><small>المودة والرحمة</small>
        </div>
      </section>

      <footer className="site-footer">
        <a className="footer-brand" href="#home">ميثاق للزواج</a>
        <span>نسخة تأسيسية — التسجيل والخدمات التفاعلية ستُفتح بعد اكتمال الخادم والتحقق.</span>
        <span>© 2026</span>
      </footer>
    </main>
  );
}
