import Link from "next/link";
import { redirect } from "next/navigation";

import { getSupabasePublicConfig } from "../../lib/supabase/config";
import { createClient } from "../../lib/supabase/server";
import { signOutAction } from "./actions";
import { ChangeEmailForm } from "../_components/change-email-form";
import { CopyMembershipCode } from "../_components/copy-membership-code";
import { ProfileEditor } from "./profile-editor";
import { NationalityEditor } from "./nationality-editor";
import { MemberBlocksManager } from "./member-blocks-manager";
import { MithaqBrand } from "../_components/mithaq-brand";

type BlockedMemberEntry = {
  target_membership_code: string;
  blocked_at: string;
};

type AccountResponse = {
  data?: {
    account?: {
      status?: string;
      created_at?: string;
    };
    membership_code?: string;
    profile?: {
      display_name: string | null;
      profile_status: string;
      updated_at: string;
    };
  };
};

const accountStatusLabels: Record<string, string> = {
  active: "نشط",
  restricted: "مقيّد",
  suspended: "موقوف",
  closed: "مغلق"
};

export default async function AccountPage() {
  const config = getSupabasePublicConfig();
  if (!config) redirect("/login");

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();

  if (claimsError || !claimsData?.claims) redirect("/login");

  const currentEmail = typeof claimsData.claims.email === "string"
    ? claimsData.claims.email
    : "";

  const { data: authUserData } = await supabase.auth.getUser();
  const savedNationality = authUserData.user?.user_metadata?.nationality_country_code;
  const initialNationalityCode = typeof savedNationality === "string"
    ? savedNationality
    : null;

  // getClaims validates the JWT before the access token is used for the RLS API call.
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) redirect("/login");

  const response = await fetch(
    `${config.url.replace(/\/+$/, "")}/functions/v1/api-v1/me`,
    {
      cache: "no-store",
      headers: {
        apikey: config.publishableKey,
        Authorization: `Bearer ${accessToken}`
      }
    }
  ).catch(() => null);

  if (response?.status === 401) redirect("/login");

  let accountData: AccountResponse | null = null;
  if (response?.ok) {
    accountData = (await response.json()) as AccountResponse;
  }

  const profileResponse = await fetch(
    `${config.url.replace(/\/+$/, "")}/functions/v1/api-v1/me/profile`,
    {
      cache: "no-store",
      headers: {
        apikey: config.publishableKey,
        Authorization: `Bearer ${accessToken}`,
      },
    },
  ).catch(() => null);

  let ownProfile: NonNullable<AccountResponse["data"]>["profile"] | undefined;
  if (profileResponse?.ok) {
    const profileBody = await profileResponse.json() as { data?: { profile?: NonNullable<AccountResponse["data"]>["profile"] } };
    ownProfile = profileBody.data?.profile;
  }

  const blocksResponse = await fetch(
    `${config.url.replace(/\/+$/, "")}/functions/v1/api-v1/me/blocks`,
    {
      cache: "no-store",
      headers: {
        apikey: config.publishableKey,
        Authorization: `Bearer ${accessToken}`,
      },
    },
  ).catch(() => null);

  let ownBlocks: BlockedMemberEntry[] | null = null;
  if (blocksResponse?.ok) {
    const blocksBody = await blocksResponse.json() as { data?: { blocks?: unknown } };
    if (Array.isArray(blocksBody.data?.blocks)) {
      ownBlocks = blocksBody.data.blocks.filter((entry): entry is BlockedMemberEntry =>
        typeof entry === "object" &&
        entry !== null &&
        typeof (entry as BlockedMemberEntry).target_membership_code === "string" &&
        typeof (entry as BlockedMemberEntry).blocked_at === "string"
      );
    }
  }

  const status = accountData?.data?.account?.status;
  const membershipCode = accountData?.data?.membership_code;
  const createdAt = accountData?.data?.account?.created_at;

  return (
    <main className="account-page site-shell">
      <header className="account-header">
        <MithaqBrand className="account-brand" />
        <div className="account-header-actions">
          <span className="account-header-email" dir="ltr">{currentEmail || "—"}</span>
          <form action={signOutAction}>
            <button className="secondary-action" type="submit">تسجيل الخروج</button>
          </form>
        </div>
      </header>
      <div className="account-dashboard">
        <aside className="account-sidebar" aria-label="قائمة الحساب">
          <div className="account-sidebar-intro">
            <p className="eyebrow">مساحتك الخاصة</p>
            <h2>حسابك في ميثاق.</h2>
            <p>إدارة بياناتك الأساسية وأمانك من مكان واحد.</p>
          </div>
          <nav className="account-sidebar-nav">
            <a href="#overview" className="is-current">نظرة عامة</a>
            <a href="#profile">بياناتي وملفي</a>
            <a href="#protection">الحماية والحظر</a>
            <a href="#security">أمان الحساب</a>
          </nav>
          <div className="account-sidebar-note">
            <strong>خصوصيتك بيدك</strong>
            <p>بياناتك تبقى خاصة، ولا يبدأ التواصل قبل استيفاء شروط الموافقة المتبادلة.</p>
          </div>
        </aside>
        <div className="account-main">
          <section className="account-panel account-overview" id="overview">
            <div className="account-main-heading">
              <div>
                <p className="eyebrow">نظرة عامة</p>
                <h1>أهلاً بك.</h1>
                <p>هذه لوحة حسابك الأساسية، وتعرض المعلومات التي أكدها الخادم.</p>
              </div>
              <span className="account-live-label">مساحة خاصة</span>
            </div>
            {!accountData?.data ? (
              <div className="auth-message" role="status">
                تعذر الوصول إلى خدمة الحساب حالياً. تأكد من تشغيل Edge Function
                وربط بيئة Supabase، ثم أعد تحميل الصفحة.
              </div>
            ) : (
              <>
                <div className="account-data-grid">
                  <div className="account-data-item">
                    <span>حالة الحساب</span>
                    <strong>{accountStatusLabels[status ?? ""] ?? "غير محددة"}</strong>
                  </div>
                  <div className="account-data-item">
                    <span>تاريخ إنشاء الحساب</span>
                    <strong>
                      {createdAt
                        ? new Intl.DateTimeFormat("ar", {
                            dateStyle: "medium",
                            timeZone: "UTC"
                          }).format(new Date(createdAt))
                        : "—"}
                    </strong>
                  </div>
                </div>
                <div className="membership-code-panel">
                  <span>رمز عضويتك الدائم</span>
                  <CopyMembershipCode code={membershipCode ?? ""} />
                  <small>للتعريف بحسابك والدعم فقط؛ لا تستخدمه لتسجيل الدخول.</small>
                </div>
              </>
            )}
            <div className="account-overview-footnote">
              <span>الخطوة التالية</span>
              <p>راجع اسمك وبيانات حسابك، ثم تأكد من إعدادات الأمان والحماية.</p>
              <a href="#profile">الانتقال إلى بياناتي</a>
            </div>
          </section>
          <section className="account-content-section" id="profile">
            <div className="account-section-heading">
              <p className="eyebrow">بياناتي وملفي</p>
              <h2>إدارة المعلومات المتاحة حالياً.</h2>
              <p>يمكنك تصحيح الجنسية والاسم المعروض. بقية حقول الملف الزوجي ستُضاف بعد اعتماد قاموسها وسياسات ظهورها.</p>
            </div>
            <NationalityEditor initialCode={initialNationalityCode} />
            {ownProfile ? (
              <ProfileEditor initialProfile={ownProfile} />
            ) : (
              <div className="auth-message" role="status">
                تعذر تحميل ملفك الشخصي حالياً. يمكنك إعادة تحميل الصفحة والمحاولة مجدداً.
              </div>
            )}
          </section>
          <section className="account-content-section" id="protection">
            <div className="account-section-heading">
              <p className="eyebrow">الحماية والخصوصية</p>
              <h2>أدوات التحكم بالتواصل.</h2>
              <p>قائمة الحظر خاصة بحسابك. فك الحظر لا يعيد تلقائياً أي طلب أو محادثة أو صلاحية صور سابقة.</p>
            </div>
            <MemberBlocksManager initialBlocks={ownBlocks} />
            <div className="account-notice">
              <strong>قبل استخدام ميزات الزواج</strong>
              <p>التحقق من الهوية والأهلية العمرية والاكتشاف وطلبات الزواج والمحادثات لا تزال مرتبطة ببوابات تنفيذ ومراجعة منفصلة.</p>
            </div>
          </section>
          <section className="account-content-section" id="security">
            <div className="account-section-heading">
              <p className="eyebrow">أمان الحساب</p>
              <h2>البريد الإلكتروني والوصول.</h2>
              <p>تغيير البريد لا ينشئ حساباً جديداً ولا يغيّر رمز العضوية أو هوية الحساب الثابتة.</p>
            </div>
            <div className="account-security-section">
              <div>
                <h3>البريد الإلكتروني الحالي</h3>
                <p className="current-email" dir="ltr">{currentEmail || "—"}</p>
              </div>
              <ChangeEmailForm currentEmail={currentEmail} />
              <p className="auth-footnote">يجب إثبات امتلاك البريد الحالي ثم تأكيد العنوان الجديد وفق إعدادات المصادقة.</p>
            </div>
          </section>
          <footer className="account-footer">
            <Link href="/" className="secondary-action">العودة إلى الصفحة الرئيسية</Link>
            <span>ميثاق للزواج · لأن المودة تستحق بداية تليق بها</span>
          </footer>
        </div>
      </div>
    </main>
  );
}
