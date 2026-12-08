import Image from "next/image";

const principles = [
  {
    number: "01",
    title: "الوضوح من البداية",
    description: "ملف هادف ومعلومات مفهومة، مع فصل بيانات الهوية والتحقق عن التفاصيل التي يطّلع عليها الآخرون."
  },
  {
    number: "02",
    title: "خصوصية بقرارك",
    description: "تتحكم بما تشاركه ومع من. الصور والتفاصيل الخاصة لا تظهر تلقائياً، ويمكنك إدارة أذونات المشاركة."
  },
  {
    number: "03",
    title: "قبول متبادل",
    description: "لا تبدأ المحادثة الخاصة إلا بعد قبول الطرفين، وتبقى أدوات الحظر والإبلاغ جزءاً واضحاً من التجربة."
  }
];

const stages = [
  "إنشاء الحساب وتأكيد وسيلة الاتصال",
  "استكمال متطلبات الأهلية والتحقق",
  "إعداد الملف الزوجي واختيار الخصوصية",
  "استكشاف الملفات وإرسال طلب زواج جاد",
  "بدء التواصل بعد القبول المتبادل"
];

export default function HomePage() {
  return (
    <main className="mithaq-welcome" id="home">
      <header className="welcome-header">
        <a className="welcome-brand" href="#home" aria-label="ميثاق للزواج — الصفحة الرئيسية">
          <span className="welcome-brand-ar">ميثاق للزواج</span>

        </a>
        <nav className="welcome-nav" aria-label="روابط تعريفية">
          <a href="#principles">مبادئنا</a>
          <a href="#journey">كيف تبدأ الرحلة</a>
          <a href="#privacy">الخصوصية</a>
        </nav>
        <a className="welcome-login" href="/login">تسجيل الدخول</a>
      </header>

      <section className="welcome-hero" aria-labelledby="welcome-title">
        <div className="welcome-hero-copy">
          <p className="welcome-kicker"><span /> مساحة عربية للزواج الجاد</p>
          <h1 id="welcome-title">بدايةٌ تستحق<br /><em>الثقة والطمأنينة.</em></h1>
          <p className="welcome-lead">
            لأن اختيار شريك الحياة قرار يستحق الوضوح والاحترام؛ صممنا ميثاق
            ليكون مساحة جادة، تحفظ الخصوصية وتضع المودة والصدق في مقدمة كل خطوة.
          </p>
          <div className="welcome-proof">
            <span>خصوصية افتراضية</span>
            <i />
            <span>موافقة متبادلة</span>
            <i />
            <span>للبالغين فقط</span>
          </div>
        </div>
        <div className="welcome-art" aria-label="مشهد فني لزوجين ينظران إلى الأفق عند الغروب">
          <Image
            className="welcome-art-image"
            src="/images/mithaq-hero-couple.jpg"
            alt="مشهد فني لزوجين من الخلف يتأملان الغروب"
            fill
            priority
            sizes="(max-width: 900px) 100vw, 48vw"
          />
          <div className="welcome-art-overlay" aria-hidden="true" />
          <div className="welcome-art-center">
            <span className="art-overline">ميثاق للزواج</span>
            <strong>مودةٌ ورحمة</strong>
            <span className="art-rule" />
            <small>لأن المودة تستحق بداية تليق بها</small>
          </div>
          <span className="art-corner art-corner-top">الثقة أساس البداية</span>
          <span className="art-corner art-corner-bottom">بداية جديدة على ميثاق</span>
        </div>
      </section>

      <section className="welcome-verse" aria-labelledby="verse-title">
        <div className="verse-frame">
          <p className="verse-label">المعنى الذي يجمعنا</p>
          <h2 id="verse-title" lang="ar" className="verse-text">
            ﴿وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنْفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً ۚ إِنَّ فِي ذَٰلِكَ لَآيَاتٍ لِّقَوْمٍ يَتَفَكَّرُونَ﴾
          </h2>
          <p className="verse-reference">سورة الروم · الآية ٢١</p>
        </div>
      </section>

      <section className="welcome-invitation">
        <p className="welcome-kicker">خطوتك الأولى</p>
        <h2>ابدأ رحلتك نحو ميثاقٍ جاد.</h2>
        <p>الخصوصية والاحترام أساس كل خطوة، وقرارك يبقى بيدك.</p>
        <a className="welcome-primary" href="/register">إنشاء حساب جديد <span aria-hidden="true">←</span></a>
        <p className="welcome-existing">لديك حساب بالفعل؟ <a href="/login">تسجيل الدخول</a></p>
      </section>

      <section className="welcome-principles" id="principles">
        <div className="welcome-section-heading">
          <p className="welcome-kicker">ما الذي يميز ميثاق؟</p>
          <h2>الثقة ليست وعداً في صفحة؛<br />بل قواعد تحكم التجربة.</h2>
        </div>
        <div className="welcome-principle-grid">
          {principles.map((item) => (
            <article className="welcome-principle" key={item.number}>
              <span>{item.number}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="welcome-journey" id="journey">
        <div>
          <p className="welcome-kicker">رحلة واضحة</p>
          <h2>خطوةٌ بعد خطوة،<br />بلا استعجال.</h2>
          <p>لكل مرحلة غرض وصلاحيات محددة؛ ولا يُفتح التواصل الخاص قبل القبول المتبادل.</p>
        </div>
        <ol>
          {stages.map((stage, index) => (
            <li key={stage}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <p>{stage}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="welcome-privacy" id="privacy">
        <div>
          <p className="welcome-kicker">خصوصيتك أولوية</p>
          <h2>ما تشاركه،<br />تقرره أنت.</h2>
          <p>بيانات الهوية منفصلة عن الملف الزوجي، والحقول والصور الخاصة محكومة بأذونات واضحة، مع أدوات للحظر والإبلاغ وحماية الحساب.</p>
        </div>
        <div className="privacy-seal">
          <span>ميثاق</span>
          <small>الخصوصية · الاحترام · الثقة</small>
        </div>
      </section>

      <footer className="welcome-footer">
        <a className="welcome-brand footer-wordmark" href="#home">
          <span className="welcome-brand-ar">ميثاق للزواج</span>

        </a>
        <span>لأن المودة تستحق بداية تليق بها</span>
        <span>© 2026 ميثاق</span>
      </footer>
    </main>
  );
}
